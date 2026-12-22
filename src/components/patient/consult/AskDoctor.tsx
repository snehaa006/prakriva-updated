import { useState } from "react";

import { Chip, ChipGroup } from "@/components/ui/chip";
import { FormDialog } from "@/components/ui/form-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MODE_LABELS, toMode } from "@/lib/appointments";
import { withDoctorTitle, type CreateConsultationRequest, type Doctor } from "@/services/doctorService";

const TYPES: { value: CreateConsultationRequest["requestType"]; label: string }[] = [
  { value: "consultation", label: "First consultation" },
  { value: "follow-up", label: "Follow-up" },
  { value: "second-opinion", label: "Second opinion" },
];

const WHEN: { value: CreateConsultationRequest["urgency"]; label: string }[] = [
  { value: "low", label: "Whenever suits" },
  { value: "medium", label: "In the next week or two" },
  { value: "high", label: "As soon as possible" },
];

/** Asking one doctor to take you on. */
export function AskDoctor({
  doctor,
  onAsk,
  onClose,
}: {
  doctor: Doctor;
  onAsk: (request: CreateConsultationRequest, doctorName: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const modes = doctor.consultationModes?.length ? doctor.consultationModes : ["in-person"];
  const [request, setRequest] = useState<CreateConsultationRequest>({
    doctorId: doctor.id,
    requestType: "consultation",
    urgency: "medium",
    preferredConsultationMode: modes[0],
    message: "",
  });
  const set = (patch: Partial<CreateConsultationRequest>) => setRequest((current) => ({ ...current, ...patch }));

  return (
    <FormDialog
      title={`Ask ${withDoctorTitle(doctor.name)}`}
      description="They'll read your request with your health profile, then accept it and book a time."
      submitLabel="Send request"
      onSubmit={() => onAsk(request, doctor.name)}
      onClose={onClose}
    >
      <ChipGroup label="What for?">
        {TYPES.map(({ value, label }) => (
          <Chip key={value} on={request.requestType === value} onClick={() => set({ requestType: value })}>
            {label}
          </Chip>
        ))}
      </ChipGroup>
      <ChipGroup label="How would you like to meet?">
        {modes.map((mode) => (
          <Chip key={mode} on={request.preferredConsultationMode === mode} onClick={() => set({ preferredConsultationMode: mode })}>
            {MODE_LABELS[toMode(mode)]}
          </Chip>
        ))}
      </ChipGroup>
      <ChipGroup label="How soon?">
        {WHEN.map(({ value, label }) => (
          <Chip key={value} on={request.urgency === value} onClick={() => set({ urgency: value })}>
            {label}
          </Chip>
        ))}
      </ChipGroup>
      {request.urgency === "high" && (
        <p className="rounded-2xl bg-tile-marigold p-4 text-footnote">
          Bleeding, severe pain, a bad headache or blurred vision can't wait for a reply. Go to the nearest hospital.
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="ask-message">What's going on? (optional)</Label>
        <Textarea
          id="ask-message"
          rows={4}
          maxLength={1000}
          value={request.message}
          placeholder="Symptoms, questions, anything you'd like them to know first"
          onChange={(e) => set({ message: e.target.value })}
        />
      </div>
    </FormDialog>
  );
}
