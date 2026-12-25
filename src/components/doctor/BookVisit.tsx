import { useMemo, useState } from "react";
import { Loader2 } from "@/components/ui/icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  clashesWith,
  dayInSentence,
  formatTime,
  MODE_LABELS,
  toMode,
  TYPE_LABELS,
  type Appointment,
  type AppointmentMode,
  type AppointmentType,
} from "@/lib/appointments";
import { addDays, todayIso } from "@/lib/lifestyleLog";
import { cn } from "@/lib/utils";
import { createAppointment } from "@/services/appointmentService";
import type { PracticeRequest } from "@/services/practiceService";

const SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
];
const DURATIONS = [15, 30, 45, 60];

const isPast = (date: string, time: string): boolean => {
  if (date !== todayIso()) return date < todayIso();
  const now = new Date();
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
};

function Choice({ active, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "min-h-11 rounded-full px-3 text-footnote font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-foreground-secondary/60 disabled:line-through",
        active ? "bg-night text-night-foreground" : "bg-secondary hover:bg-tile-rose",
      )}
      {...props}
    />
  );
}

export interface BookVisitProps {
  open: boolean;
  onClose: () => void;
  onBooked: (visit: Appointment) => void;
  doctorId: string;
  patients: PracticeRequest[];
  appointments: Appointment[];
  initialPatientId?: string;
  initialDate: string;
}

/** Mount it fresh for each booking (give it a `key`), so nothing carries over. */
export function BookVisit({
  open,
  onClose,
  onBooked,
  doctorId,
  patients,
  appointments,
  initialPatientId,
  initialDate,
}: BookVisitProps) {
  const [patientId, setPatientId] = useState(initialPatientId ?? "");
  const patient = patients.find((p) => p.patientId === patientId);
  const [date, setDate] = useState(() =>
    // Once today's last slot has gone, start from tomorrow.
    SLOTS.some((slot) => !isPast(initialDate, slot)) ? initialDate : addDays(todayIso(), 1),
  );
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(30);
  const [type, setType] = useState<AppointmentType>("consultation");
  const [chosenMode, setMode] = useState<AppointmentMode | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // What the patient asked for, until the doctor says otherwise.
  const mode = chosenMode ?? toMode(patient?.preferredMode);

  const slots = useMemo(
    () =>
      SLOTS.filter((slot) => !isPast(date, slot)).map((slot) => ({
        slot,
        taken: !!clashesWith(appointments, { date, time: slot, duration }),
      })),
    [appointments, date, duration],
  );

  const book = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!patient) return setProblem("Choose who the visit is for.");
    if (!time) return setProblem("Choose a time.");
    if (isPast(date, time)) return setProblem("That time has already passed. Choose a later one.");
    const clash = clashesWith(appointments, { date, time, duration });
    if (clash) return setProblem(`That overlaps ${clash.patientName} at ${formatTime(clash.time)}.`);

    setSaving(true);
    setProblem(null);
    try {
      const visit = await createAppointment({
        doctorId,
        patientId: patient.patientId,
        patientName: patient.patientName,
        date,
        time,
        type,
        mode,
        duration,
        notes: notes.trim(),
      });
      toast.success(`Booked ${patient.patientName} for ${dayInSentence(date)} at ${formatTime(time)}.`);
      onBooked(visit);
    } catch {
      setProblem("The visit didn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="mb-5 text-left">
          <DialogTitle className="text-title1">Book a visit</DialogTitle>
          <DialogDescription>It shows up on the patient's Today page as soon as you book it.</DialogDescription>
        </DialogHeader>

        <form onSubmit={book} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="visit-patient">Patient</Label>
              <Select value={patientId} onValueChange={setPatientId}>
                <SelectTrigger id="visit-patient">
                  <SelectValue placeholder={patients.length ? "Choose a patient" : "No patients yet"} />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.patientId} value={p.patientId}>
                      {p.patientName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="visit-date">Day</Label>
              <Input
                id="visit-date"
                type="date"
                min={todayIso()}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value || todayIso());
                  setTime("");
                }}
              />
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">How long</legend>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {DURATIONS.map((minutes) => (
                <Choice key={minutes} active={duration === minutes} onClick={() => setDuration(minutes)}>
                  {minutes} min
                </Choice>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Time</legend>
            {slots.length === 0 && (
              <p className="mt-2 text-footnote text-foreground-secondary">No times left today. Choose another day.</p>
            )}
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {slots.map(({ slot, taken }) => (
                <Choice key={slot} active={time === slot} disabled={taken} onClick={() => setTime(slot)}>
                  {formatTime(slot)}
                </Choice>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="visit-type">Kind of visit</Label>
              <Select value={type} onValueChange={(value) => setType(value as AppointmentType)}>
                <SelectTrigger id="visit-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="visit-mode">Where</Label>
              <Select value={mode} onValueChange={(value) => setMode(value as AppointmentMode)}>
                <SelectTrigger id="visit-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MODE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="visit-notes">Notes (optional)</Label>
            <Textarea
              id="visit-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Bring the last blood report"
            />
          </div>

          {problem && (
            <p role="alert" className="rounded-2xl bg-tile-marigold px-4 py-3 text-footnote font-semibold text-foreground">
              {problem}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />} Book the visit
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
