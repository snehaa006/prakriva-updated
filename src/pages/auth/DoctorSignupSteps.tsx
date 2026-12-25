import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Shield,
  Star,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "@/components/ui/icons";
import AccountFields, { type AccountFormData } from "./AccountFields";
import {
  CONDITION_OPTIONS,
  CONSULTATION_MODE_OPTIONS,
  LANGUAGE_OPTIONS,
  SPECIALIZATION_OPTIONS,
} from "./doctorProfileOptions";
import {
  MEDICAL_COUNCILS,
  MEDICAL_DEGREES,
  MOCK_LICENSE_REGISTRY,
  calculateVerificationScore,
  getLicenseFormatHint,
  getVerificationBadge,
  type DoctorVerificationData,
  type VerificationBadgeTone,
  type VerificationResult,
} from "@/lib/licenseVerification";

const BADGE_ICONS: Record<VerificationBadgeTone, typeof Shield> = {
  expert: Shield,
  verified: Star,
  license: CheckCircle,
  pending: AlertTriangle,
  required: XCircle,
};

interface CheckboxGridProps {
  options: string[];
  selected: string[];
  columns: 1 | 2;
  onToggle: (value: string, checked: boolean) => void;
}

/** A labelled multi-select rendered as a grid of checkboxes. */
const CheckboxGrid = ({ options, selected, columns, onToggle }: CheckboxGridProps) => (
  <div className={`grid gap-x-4 ${columns === 1 ? "" : "sm:grid-cols-2"}`}>
    {options.map((option) => (
      <div key={option} className="flex min-h-10 items-center gap-2.5">
        <Checkbox
          id={option}
          checked={selected.includes(option)}
          onCheckedChange={(checked) => onToggle(option, checked as boolean)}
        />
        <Label htmlFor={option} className="flex-1 cursor-pointer py-2 text-subhead font-normal">
          {option}
        </Label>
      </div>
    ))}
  </div>
);

/**
 * The mocked registry has no public directory, so the numbers that resolve are
 * listed inline. Drop this once verification talks to a real council API.
 *
 * Clearing this check does not make an account verified — it only records the
 * claim. A human still has to approve the doctor server-side.
 */
const TestDoctorIds = () => (
  <Alert className="border-transparent bg-lilac-soft">
    <AlertTriangle className="w-4 h-4" />
    <AlertDescription>
      <div className="text-sm">
        <p className="font-medium text-foreground mb-2">Test Doctor License Numbers:</p>
        <div className="grid grid-cols-1 gap-1 text-foreground-secondary text-caption1">
          {Object.entries(MOCK_LICENSE_REGISTRY).map(([number, entry]) => (
            <div key={number}>
              <code>{number}</code> - {entry.doctorName}
              {!entry.isValid && (
                <span className="text-foreground-secondary"> (rejected: {entry.status})</span>
              )}
            </div>
          ))}
        </div>
        <p className="text-foreground-secondary text-caption1 mt-2">
          Passing this check records your claim only. Your account stays pending
          until it is verified.
        </p>
      </div>
    </AlertDescription>
  </Alert>
);

interface DoctorSignupStepsProps {
  step: number;
  formData: AccountFormData;
  onFormChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  verificationData: DoctorVerificationData;
  onVerificationChange: (field: keyof DoctorVerificationData, value: unknown) => void;
  onArrayFieldChange: (
    field: keyof DoctorVerificationData,
    value: string,
    checked: boolean
  ) => void;
  onVerifyLicense: () => void;
  isVerifyingLicense: boolean;
  verificationResult: VerificationResult | null;
  isLoading: boolean;
}

/** Steps of the doctor signup wizard: account, license, expertise, practice. */
const DoctorSignupSteps = ({
  step,
  formData,
  onFormChange,
  verificationData,
  onVerificationChange,
  onArrayFieldChange,
  onVerifyLicense,
  isVerifyingLicense,
  verificationResult,
  isLoading,
}: DoctorSignupStepsProps) => {
  switch (step) {
    case 1:
      return (
        <div className="space-y-5">
          <div>
            <h3 className="text-title3">Basic Information</h3>
            <p className="text-subhead text-muted-foreground">Let's start with your basic details</p>
          </div>
          <AccountFields
            values={formData}
            onChange={onFormChange}
            isSignup
            disabled={isLoading}
            namePlaceholder="Dr. John Doe"
            markRequired
          />
        </div>
      );

    case 2:
      return (
        <div className="space-y-5">
          <div>
            <h3 className="text-title3">
              License Verification
            </h3>
            <p className="text-subhead text-muted-foreground">Verify your medical credentials</p>
          </div>

          <TestDoctorIds />

          <div className="space-y-1.5">
            <Label htmlFor="medicalCouncil">Medical Council *</Label>
            <Select
              value={verificationData.medicalCouncil}
              onValueChange={(value) => onVerificationChange("medicalCouncil", value)}
            >
              <SelectTrigger id="medicalCouncil">
                <SelectValue placeholder="Select your medical council" />
              </SelectTrigger>
              <SelectContent>
                {MEDICAL_COUNCILS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="licenseNumber">Medical License Number *</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="licenseNumber"
                value={verificationData.licenseNumber}
                onChange={(e) =>
                  onVerificationChange("licenseNumber", e.target.value.toUpperCase())
                }
                placeholder="e.g., MH12345678"
                required
                disabled={isVerifyingLicense}
              />
              <Button
                type="button"
                onClick={onVerifyLicense}
                disabled={
                  !verificationData.licenseNumber ||
                  !verificationData.medicalCouncil ||
                  isVerifyingLicense
                }
                className="whitespace-nowrap"
              >
                {isVerifyingLicense ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <Shield />
                    Verify
                  </>
                )}
              </Button>
            </div>
            <p className="text-caption1 text-muted-foreground mt-1">
              {getLicenseFormatHint(verificationData.medicalCouncil)}
            </p>
          </div>

          {verificationResult && (
            <Alert
              className={
                verificationResult.isValid
                  ? "border-transparent bg-leaf-soft"
                  : "border-destructive/30 bg-destructive/5"
              }
            >
              <div className="flex items-start gap-2">
                {verificationResult.isValid ? (
                  <CheckCircle className="w-4 h-4 text-success" />
                ) : (
                  <XCircle className="w-4 h-4 text-destructive" />
                )}
                <div className="flex-1">
                  <AlertDescription>
                    {verificationResult.isValid ? (
                      <div>
                        <p className="font-medium text-foreground">
                          License Verified Successfully
                        </p>
                        <div className="mt-2 text-sm text-foreground-secondary">
                          <p>
                            <strong>Doctor:</strong> {verificationResult.doctorName}
                          </p>
                          <p>
                            <strong>Registration:</strong> {verificationResult.registrationDate}
                          </p>
                          <p>
                            <strong>Status:</strong> {verificationResult.status?.toUpperCase()}
                          </p>
                          <p>
                            <strong>Council:</strong> {verificationResult.council}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-destructive">License Verification Failed</p>
                        <p className="text-sm text-destructive/80 mt-1">{verificationResult.error}</p>
                      </div>
                    )}
                  </AlertDescription>
                </div>
              </div>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="medicalDegree">Medical Degree *</Label>
            <Select
              value={verificationData.medicalDegree}
              onValueChange={(value) => onVerificationChange("medicalDegree", value)}
            >
              <SelectTrigger id="medicalDegree">
                <SelectValue placeholder="Select your degree" />
              </SelectTrigger>
              <SelectContent>
                {MEDICAL_DEGREES.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="graduationYear">Graduation Year *</Label>
            <Input
              id="graduationYear"
              type="number"
              min="1980"
              max={new Date().getFullYear()}
              value={verificationData.graduationYear}
              onChange={(e) => onVerificationChange("graduationYear", e.target.value)}
              placeholder="2020"
              required
            />
          </div>
        </div>
      );

    case 3:
      return (
        <div className="space-y-5">
          <div>
            <h3 className="text-title3">
              Ayurvedic Expertise
            </h3>
            <p className="text-subhead text-muted-foreground">
              Tell us about your Ayurvedic specialization
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ayurvedicCertification">Ayurvedic Certification</Label>
            <Input
              id="ayurvedicCertification"
              value={verificationData.ayurvedicCertification}
              onChange={(e) => onVerificationChange("ayurvedicCertification", e.target.value)}
              placeholder="Certificate in Ayurvedic Nutrition"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Specialization Areas</Label>
            <CheckboxGrid
              options={SPECIALIZATION_OPTIONS}
              selected={verificationData.ayurvedicSpecialization}
              columns={2}
              onToggle={(value, checked) =>
                onArrayFieldChange("ayurvedicSpecialization", value, checked)
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="traditionalTraining">Traditional Training Background</Label>
            <Textarea
              id="traditionalTraining"
              value={verificationData.traditionalTraining}
              onChange={(e) => onVerificationChange("traditionalTraining", e.target.value)}
              placeholder="Describe your traditional Ayurvedic training, mentors, institutions..."
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="yearsOfExperience">Years of Experience *</Label>
            <Input
              id="yearsOfExperience"
              type="number"
              min="0"
              max="50"
              value={verificationData.yearsOfExperience}
              onChange={(e) => onVerificationChange("yearsOfExperience", e.target.value)}
              placeholder="5"
              required
            />
          </div>
        </div>
      );

    case 4: {
      const score = calculateVerificationScore(verificationData);
      const badge = getVerificationBadge(score, verificationData.licenseVerified);
      const BadgeIcon = BADGE_ICONS[badge.tone];

      return (
        <div className="space-y-5">
          <div>
            <h3 className="text-title3">Practice Details</h3>
            <p className="text-subhead text-muted-foreground">Complete your professional profile</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clinicName">Clinic/Practice Name *</Label>
            <Input
              id="clinicName"
              value={verificationData.clinicName}
              onChange={(e) => onVerificationChange("clinicName", e.target.value)}
              placeholder="Ayurvedic Wellness Center"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clinicAddress">Clinic Address</Label>
            <Textarea
              id="clinicAddress"
              value={verificationData.clinicAddress}
              onChange={(e) => onVerificationChange("clinicAddress", e.target.value)}
              placeholder="Complete address of your practice"
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="consultationFee">Consultation Fee (₹)</Label>
            <Input
              id="consultationFee"
              type="number"
              min="0"
              value={verificationData.consultationFee}
              onChange={(e) => onVerificationChange("consultationFee", e.target.value)}
              placeholder="500"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Languages Spoken</Label>
            <CheckboxGrid
              options={LANGUAGE_OPTIONS}
              selected={verificationData.languages}
              columns={2}
              onToggle={(value, checked) => onArrayFieldChange("languages", value, checked)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Special Conditions Treated</Label>
            <CheckboxGrid
              options={CONDITION_OPTIONS}
              selected={verificationData.specialConditions}
              columns={1}
              onToggle={(value, checked) =>
                onArrayFieldChange("specialConditions", value, checked)
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label>Consultation Modes Available</Label>
            <CheckboxGrid
              options={CONSULTATION_MODE_OPTIONS}
              selected={verificationData.consultationModes}
              columns={2}
              onToggle={(value, checked) =>
                onArrayFieldChange("consultationModes", value, checked)
              }
            />
          </div>

          <div className="rounded-2xl bg-muted p-5">
            <h4 className="font-medium mb-3">Profile Verification Status</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Verification Score:</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-card rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-[width] duration-sweep ease-ios-smooth"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{score}%</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge className={`${badge.color} text-white`}>
                  <BadgeIcon className="w-3 h-3 mr-1" />
                  {badge.text}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      );
    }

    default:
      return null;
  }
};

export default DoctorSignupSteps;
