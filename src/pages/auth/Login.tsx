import { useState, useRef } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2 } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import AccountFields, { type AccountFormData } from "./AccountFields";
import { AuthShell } from "./AuthShell";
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
  requestPasswordReset,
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
    photo: "meadow",
    line: "Your meals and your health, in one place",
    detail: "Pick up today where you left it.",
  },
  doctor: {
    photo: "lavender",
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
const LoginForm = ({ startAt }: { startAt: string | null }) => {
  const { role } = useParams<{ role: AuthRole }>();
  const navigate = useNavigate();
  // Guards against a double submit landing two signup requests.
  const isSubmitting = useRef(false);

  const [isSignup, setIsSignup] = useState(startAt === "signup");
  const [isForgot, setIsForgot] = useState(startAt === "forgot");
  /** Where a reset link was sent, once it has been. */
  const [sentTo, setSentTo] = useState("");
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

  const sendResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting.current) return;
    isSubmitting.current = true;
    setIsLoading(true);
    try {
      await requestPasswordReset(formData.email);
      setSentTo(formData.email);
    } catch (error) {
      toast.error(describeAuthError(error));
    } finally {
      setIsLoading(false);
      isSubmitting.current = false;
    }
  };

  // The kolam follows the form: a share for each field done, and for each step
  // of a wizard. Only whether a field is filled, never how long a password is.
  const fields = isForgot
    ? [Boolean(sentTo)]
    : [formData.email.includes("@"), formData.password.length >= 6, ...(isSignup ? [formData.name !== "", formData.confirmPassword !== "" && formData.confirmPassword === formData.password] : [])];
  const filled = fields.filter(Boolean).length / fields.length;
  const progress = 0.08 + 0.92 * (isWizard ? (currentStep - 1 + (currentStep === 1 ? filled : 0.5)) / totalSteps : filled);

  if (isForgot) {
    return (
      <AuthShell photo={side.photo} progress={progress} line={side.line} detail={side.detail}>
        <div>
          <h1 className="font-display text-page">{sentTo ? "Check your email" : "Reset your password"}</h1>
          <p role="status" className="mt-2 text-body text-foreground-secondary">
            {sentTo
              ? `If ${sentTo} has an account, a link to choose a new password is on its way. It can take a few minutes.`
              : "Enter the email you signed up with, and we'll send a link to choose a new one."}
          </p>
          {!sentTo && (
            <form onSubmit={sendResetLink} className="mt-7">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleInputChange} placeholder="Enter your email" disabled={isLoading} className="mt-1.5" />
              <Button type="submit" size="lg" className="mt-5 w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="animate-spin" />} Send the link
              </Button>
            </form>
          )}
          <Button type="button" variant={sentTo ? "outline" : "ghost"} className="mt-3 w-full" onClick={() => { setIsForgot(false); setSentTo(""); }}>
            Back to sign in
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell photo={side.photo} progress={progress} line={side.line} detail={side.detail} wide={isWizard}>
      <div>
        <nav aria-label="Account type" className="mb-8 inline-flex rounded-full bg-secondary p-1">
          {(["patient", "doctor"] as const).map((r) => (
            <Link
              key={r}
              to={`/auth/${r}${isSignup ? "?mode=signup" : ""}`}
              aria-current={r === role ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full px-5 text-subhead font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                r === role ? "bg-night text-night-foreground" : "text-foreground-secondary hover:text-foreground",
              )}
            >
              {r === "patient" ? "For you" : "Practitioner"}
            </Link>
          ))}
        </nav>
        <h1 className="font-display text-page text-foreground">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1.5 text-subhead text-foreground-secondary">
          {isSignup ? "You're joining as a " : "Sign in to your account as a "}
          <span>{role}</span>.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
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
                          reached ? "bg-primary" : "bg-secondary",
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

              <div className="!mt-2 text-right">
                <button type="button" onClick={() => setIsForgot(true)} className="min-h-control rounded-lg text-subhead font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Forgot password?
                </button>
              </div>

              <Button type="submit" size="lg" className="!mt-3 w-full" disabled={isLoading}>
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
    </AuthShell>
  );
};

/** A fresh form for each role and way in, so one role's wizard step never carries into the other's. */
const Login = () => {
  const { role } = useParams<{ role: AuthRole }>();
  const [params] = useSearchParams();
  return <LoginForm key={`${role} ${params.get("mode")}`} startAt={params.get("mode")} />;
};

export default Login;
