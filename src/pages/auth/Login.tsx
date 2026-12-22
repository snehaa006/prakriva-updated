import { useState, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import AccountFields, { type AccountFormData } from "./AccountFields";
import DoctorSignupSteps from "./DoctorSignupSteps";
import PatientSignupSteps from "./PatientSignupSteps";
import {
  PATIENT_SIGNUP_STEPS,
  PATIENT_STEP_LABELS,
  emptyTrackDetails,
} from "./patientTrackOptions";
import type { HealthTracks } from "@/lib/healthTrack";
import type { TrackSignupDetails } from "@/services/healthTrackService";
import {
  emptyVerificationData,
  verifyLicense,
  type DoctorVerificationData,
  type VerificationResult,
} from "@/lib/licenseVerification";
import {
  EmailAlreadyRegisteredError,
  describeAuthError,
  getUserRole,
  resolveDashboardPath,
  signInUser,
  signOutUser,
  signUpUser,
  type AuthRole,
} from "@/services/authService";

const TOTAL_DOCTOR_STEPS = 4;
const STEP_LABELS = ["Basic Info", "License", "Expertise", "Practice"];

/** What the photograph's side says to each role. */
const SIDES = {
  patient: {
    photo: "/photos/meadow.webp",
    line: "Food that knows where you are in life",
    detail: "Your plan, your logs and your doctor, together in one place.",
  },
  doctor: {
    photo: "/photos/lavender.webp",
    line: "See how every patient is really eating",
    detail: "Diet charts, adherence, screening history and appointments in one record.",
  },
} as const;

const emptyFormData = (): AccountFormData => ({
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
});

/**
 * Combined sign-in / sign-up screen for both roles, mounted at `/auth/:role`.
 *
 * Patients get a two-step form. Doctors get a four-step wizard that collects
 * credentials, license verification, Ayurvedic expertise and practice details.
 * The auth calls themselves live in `@/services/authService`, and the license
 * rules in `@/lib/licenseVerification`.
 */
const Login = () => {
  const { role } = useParams<{ role: AuthRole }>();
  const navigate = useNavigate();
  // Guards against a double submit landing two signup requests.
  const isSubmitting = useRef(false);

  const [isSignup, setIsSignup] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const [isVerifyingLicense, setIsVerifyingLicense] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);

  const [formData, setFormData] = useState<AccountFormData>(emptyFormData);
  const [verificationData, setVerificationData] =
    useState<DoctorVerificationData>(emptyVerificationData);

  // Which care pathways a patient is signing up for, and the answers those
  // pathways ask for. A set rather than one value — pregnancy and PCOS
  // routinely coexist. Null means she has not answered yet; an empty array is
  // an answer (general wellness). Doctors never see these.
  const [healthTracks, setHealthTracks] = useState<HealthTracks | null>(null);
  const [trackDetails, setTrackDetails] = useState<TrackSignupDetails>(emptyTrackDetails);

  const isDoctorSignup = isSignup && role === "doctor";
  const isPatientSignup = isSignup && role === "patient";
  const isWizard = isDoctorSignup || isPatientSignup;
  const totalSteps = isDoctorSignup ? TOTAL_DOCTOR_STEPS : PATIENT_SIGNUP_STEPS;
  const stepLabels = isDoctorSignup ? STEP_LABELS : PATIENT_STEP_LABELS;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleTrackDetailChange = (
    field: keyof TrackSignupDetails,
    value: string | string[]
  ) => setTrackDetails((prev) => ({ ...prev, [field]: value }));

  const handleVerificationChange = (field: keyof DoctorVerificationData, value: unknown) => {
    setVerificationData((prev) => {
      const next = { ...prev, [field]: value };
      // Editing either half of the license identity invalidates the last check.
      if (field === "licenseNumber" || field === "medicalCouncil") {
        next.licenseVerified = false;
        next.verificationDetails = undefined;
      }
      return next;
    });

    if (field === "licenseNumber" || field === "medicalCouncil") {
      setVerificationResult(null);
    }
  };

  const handleArrayFieldChange = (
    field: keyof DoctorVerificationData,
    value: string,
    checked: boolean
  ) => {
    setVerificationData((prev) => {
      const current = prev[field] as string[];
      return {
        ...prev,
        [field]: checked ? [...current, value] : current.filter((item) => item !== value),
      };
    });
  };

  const handleVerifyLicense = async () => {
    if (!verificationData.licenseNumber || !verificationData.medicalCouncil) {
      toast.error("Please enter license number and select medical council");
      return;
    }

    setIsVerifyingLicense(true);
    setVerificationResult(null);

    try {
      const result = await verifyLicense(
        verificationData.licenseNumber,
        verificationData.medicalCouncil
      );

      setVerificationResult(result);
      setVerificationData((prev) => ({
        ...prev,
        licenseVerified: result.isValid,
        verificationDetails: result,
      }));

      if (result.isValid) {
        toast.success("License verified successfully!");
        // Prefill the name from the registry only if the doctor left it blank.
        if (result.doctorName && !formData.name) {
          setFormData((prev) => ({ ...prev, name: result.doctorName || "" }));
        }
      } else {
        toast.error(result.error || "License verification failed");
      }
    } catch {
      setVerificationResult({
        isValid: false,
        error: "Verification service temporarily unavailable. Please try again.",
      });
      toast.error("Verification failed. Please try again.");
    } finally {
      setIsVerifyingLicense(false);
    }
  };

  /** Validate the current wizard step, reporting the first missing field. */
  const validateStep = (step: number): boolean => {
    if (isPatientSignup && step === 2) {
      if (healthTracks === null) {
        toast.error("Please choose what you're here for");
        return false;
      }
      if (healthTracks.includes("pcos") && !trackDetails.diagnosisStatus) {
        toast.error("Please tell us whether PCOD/PCOS has been diagnosed");
        return false;
      }
      return true;
    }

    if (step === 1) {
      if (!formData.name || !formData.email || !formData.password) {
        toast.error("Please fill in all required fields");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error("Passwords don't match");
        return false;
      }
      return true;
    }

    const requiredByStep: Record<number, (keyof DoctorVerificationData)[]> = {
      2: ["licenseNumber", "medicalCouncil", "graduationYear", "medicalDegree"],
      3: ["yearsOfExperience"],
      4: ["clinicName"],
    };

    for (const field of requiredByStep[step] ?? []) {
      if (!verificationData[field]) {
        toast.error(`Please fill in ${field.replace(/([A-Z])/g, " $1").toLowerCase()}`);
        return false;
      }
    }

    if (step === 2 && !verificationData.licenseVerified) {
      toast.error("Please verify your medical license before proceeding");
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((step) => Math.min(step + 1, totalSteps));
    }
  };

  const handleBack = () => setCurrentStep((step) => Math.max(step - 1, 1));

  const resetForm = () => {
    setCurrentStep(1);
    setFormData(emptyFormData());
    setVerificationData(emptyVerificationData());
    setVerificationResult(null);
    setHealthTracks(null);
    setTrackDetails(emptyTrackDetails());
  };

  const handleSignup = async () => {
    const result = await signUpUser({
      role: role!,
      name: formData.name,
      email: formData.email,
      password: formData.password,
      verification: role === "doctor" ? verificationData : undefined,
      healthTracks: role === "patient" ? healthTracks ?? undefined : undefined,
      trackDetails: role === "patient" ? trackDetails : undefined,
    });

    if (!result.hasSession) {
      // Email confirmation is on, so there is no session to route with.
      toast.success("Account created! Check your email to confirm your address, then sign in.");
      setIsSignup(false);
      resetForm();
      return;
    }

    if (role === "doctor") {
      // Signing up never grants verified status — the licence claim still has
      // to be approved server-side before the account can take patients.
      toast.success(
        verificationData.licenseVerified
          ? "Account created! Your licence is pending review — you can accept patients once it is approved."
          : "Account created! Please complete license verification to accept patients."
      );
    } else {
      toast.success(
        result.patientCode
          ? `Patient account created successfully! Your Patient ID: ${result.patientCode}`
          : "Patient account created successfully!"
      );
    }

    // The tracks she just picked, so a PCOD/PCOS signup lands on her dashboard
    // rather than the questionnaire she has effectively just answered.
    navigate(
      resolveDashboardPath(
        role!,
        undefined,
        true,
        role === "patient" ? healthTracks : null
      ),
      { replace: true }
    );
  };

  const handleSignin = async () => {
    const userId = await signInUser(formData.email, formData.password);

    const {
      role: userRole,
      hasCompletedQuestionnaire,
      healthTracks: tracks,
    } = await getUserRole(userId!);

    if (!userRole) {
      await signOutUser();
      toast.error("Could not determine account type. Please contact support.");
      navigate("/", { replace: true });
      return;
    }

    // Reject a role mismatch: a doctor signing in on the patient page (or
    // vice versa) should not silently land on the other dashboard.
    if (role && userRole !== role) {
      await signOutUser();
      toast.error(
        userRole === "doctor"
          ? "This is a doctor account. Please sign in on the practitioner page."
          : "This is a patient account. Please sign in on the patient page.",
      );
      return;
    }

    toast.success("Welcome back!");
    navigate(resolveDashboardPath(userRole, hasCompletedQuestionnaire, false, tracks), {
      replace: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting.current) return;
    isSubmitting.current = true;

    if (isWizard && !validateStep(totalSteps)) {
      isSubmitting.current = false;
      return;
    }

    if (isSignup && formData.password !== formData.confirmPassword) {
      toast.error("Passwords don't match");
      isSubmitting.current = false;
      return;
    }

    setIsLoading(true);

    try {
      if (isSignup) {
        await handleSignup();
      } else {
        await handleSignin();
      }
    } catch (error) {
      if (error instanceof EmailAlreadyRegisteredError) {
        // Drop her on the sign-in form with her email already filled in, and
        // clear the password she picked for an account that was never created
        // — leaving it there invites her to submit it as her existing one.
        setIsSignup(false);
        setCurrentStep(1);
        setFormData((prev) => ({ ...prev, password: "", confirmPassword: "" }));
      }
      toast.error(describeAuthError(error));
    } finally {
      setIsLoading(false);
      isSubmitting.current = false;
    }
  };

  const toggleMode = () => {
    setIsSignup((prev) => !prev);
    resetForm();
  };

  const isDoctor = role === "doctor";
  const side = SIDES[isDoctor ? "doctor" : "patient"];

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* The photograph: a short band on a phone, a full column beside the form
          on a desktop, where it stays put while a long signup step scrolls. */}
      <aside className="relative isolate flex flex-col justify-between overflow-hidden bg-night p-page-x py-5 text-white lg:sticky lg:top-0 lg:h-screen lg:p-10">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-cover bg-center"
          style={{ backgroundImage: `url('${side.photo}')` }}
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-night/70 via-night/35 to-night/85"
        />
        <Link
          to="/"
          aria-label="Prakriva home"
          className="inline-flex items-center gap-2.5 self-start rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Logo alt="" className="h-8" />
          <Logo variant="wordmark" alt="" className="h-[1.45rem]" />
        </Link>
        <div className="mt-12 lg:mt-0">
          <p className="max-w-[16ch] font-display text-display-sm lg:text-display-md">{side.line}</p>
          <p className="mt-3 hidden max-w-[44ch] text-subhead text-white/90 sm:block lg:mt-5">{side.detail}</p>
        </div>
      </aside>

      <main className="flex flex-col px-page-x py-8 sm:py-12 lg:min-h-screen">
        <div className={cn("m-auto w-full", isWizard ? "max-w-[34rem]" : "max-w-[25rem]")}>
          <h1 className="font-display text-page text-foreground">
            {isSignup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-subhead text-foreground-secondary">
            {isSignup ? "You're joining as a " : "Sign in to your account as a "}
            <span>{role}</span>.{" "}
            <Link
              to={isDoctor ? "/auth/patient" : "/auth/doctor"}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {isDoctor ? "I'm a patient" : "I'm a practitioner"}
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isWizard && (
              <div>
                <p className="text-footnote text-foreground-secondary">
                  Step {currentStep} of {totalSteps}
                </p>
                <ol className="mt-2 flex gap-2">
                  {stepLabels.map((label, index) => {
                    const reached = index < currentStep;
                    return (
                      <li
                        key={label}
                        aria-current={index + 1 === currentStep ? "step" : undefined}
                        className="min-w-0 flex-1"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "block h-1.5 rounded-full transition-colors duration-sweep",
                            reached ? "bg-primary" : "bg-muted",
                          )}
                        />
                        <span
                          className={cn(
                            "mt-1.5 block truncate text-caption1",
                            index + 1 === currentStep
                              ? "font-semibold text-foreground"
                              : "text-foreground-secondary",
                          )}
                        >
                          {label}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {isWizard ? (
              <>
                {isDoctorSignup ? (
                  <DoctorSignupSteps
                    step={currentStep}
                    formData={formData}
                    onFormChange={handleInputChange}
                    verificationData={verificationData}
                    onVerificationChange={handleVerificationChange}
                    onArrayFieldChange={handleArrayFieldChange}
                    onVerifyLicense={handleVerifyLicense}
                    isVerifyingLicense={isVerifyingLicense}
                    verificationResult={verificationResult}
                    isLoading={isLoading}
                  />
                ) : (
                  <PatientSignupSteps
                    step={currentStep}
                    formData={formData}
                    onFormChange={handleInputChange}
                    tracks={healthTracks}
                    onTracksChange={setHealthTracks}
                    details={trackDetails}
                    onDetailChange={handleTrackDetailChange}
                    isLoading={isLoading}
                  />
                )}

                <div className="flex justify-between gap-3 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    disabled={currentStep === 1 || isLoading}
                  >
                    Back
                  </Button>

                  {currentStep < totalSteps ? (
                    <Button type="button" onClick={handleNext} disabled={isLoading}>
                      Next
                    </Button>
                  ) : (
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        "Create Account"
                      )}
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <AccountFields
                  values={formData}
                  onChange={handleInputChange}
                  isSignup={isSignup}
                  disabled={isLoading}
                />

                <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="animate-spin" />
                      {isSignup ? "Creating Account..." : "Signing In..."}
                    </>
                  ) : isSignup ? (
                    "Create Account"
                  ) : (
                    "Sign In"
                  )}
                </Button>
              </>
            )}

            <div className="border-t border-border pt-5 text-center">
              <button
                type="button"
                onClick={toggleMode}
                className="min-h-control rounded-lg px-3 text-subhead font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                disabled={isLoading}
              >
                {isSignup
                  ? "Already have an account? Sign In"
                  : "Don't have an account? Sign Up"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Login;
