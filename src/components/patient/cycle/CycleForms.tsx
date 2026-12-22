import { useState } from "react";

import { Chip, ChipGroup } from "@/components/ui/chip";
import { FormDialog } from "@/components/ui/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PeriodDraft } from "@/hooks/useCycleTracker";
import { CYCLE_SYMPTOMS, FLOW_INTENSITIES, FLOW_LABELS, monthOf, type MissedMonth } from "@/lib/cycleTracking";
import type { WeightEntry } from "@/lib/weightLog";

interface FormProps<T> {
  today: string;
  onSave: (value: T) => Promise<void>;
  onClose: () => void;
}

export function PeriodForm({ today, period, onSave, onClose }: FormProps<PeriodDraft> & { period?: PeriodDraft }) {
  const [draft, setDraft] = useState<PeriodDraft>(
    period ?? { startDate: today, endDate: null, flow: null, symptoms: [], notes: "" },
  );
  const set = (patch: Partial<PeriodDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const backwards = Boolean(draft.endDate && draft.endDate < draft.startDate);

  return (
    <FormDialog
      title={period ? "Change period" : "Log a period"}
      description={period ? undefined : "Still going? Leave the end date empty and add it later."}
      submitLabel={period ? "Save changes" : "Save period"}
      ready={draft.startDate !== "" && !backwards}
      onSubmit={() => onSave({ ...draft, notes: draft.notes.trim() })}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="period-start">First day</Label>
          <Input
            id="period-start"
            type="date"
            max={today}
            value={draft.startDate}
            // The start date is what identifies an entry, so it stays put when changing one.
            disabled={Boolean(period)}
            onChange={(e) => set({ startDate: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="period-end">Last day</Label>
          <Input
            id="period-end"
            type="date"
            min={draft.startDate}
            max={today}
            value={draft.endDate ?? ""}
            aria-invalid={backwards || undefined}
            onChange={(e) => set({ endDate: e.target.value || null })}
          />
        </div>
      </div>
      {backwards && <p className="text-footnote text-destructive">The last day can't come before the first.</p>}
      <ChipGroup label="Flow">
        {FLOW_INTENSITIES.map((flow) => (
          <Chip key={flow} on={draft.flow === flow} onClick={() => set({ flow: draft.flow === flow ? null : flow })}>
            {FLOW_LABELS[flow]}
          </Chip>
        ))}
      </ChipGroup>
      <ChipGroup label="How it felt">
        {CYCLE_SYMPTOMS.map(({ value, label }) => {
          const on = draft.symptoms.includes(value);
          return (
            <Chip key={value} on={on} onClick={() => set({ symptoms: on ? draft.symptoms.filter((s) => s !== value) : [...draft.symptoms, value] })}>
              {label}
            </Chip>
          );
        })}
      </ChipGroup>
      <div className="space-y-2">
        <Label htmlFor="period-notes">Notes (optional)</Label>
        <Textarea id="period-notes" rows={2} value={draft.notes} placeholder="Anything to remember about this one" onChange={(e) => set({ notes: e.target.value })} />
      </div>
    </FormDialog>
  );
}

export function MissedMonthForm({ today, onSave, onClose }: FormProps<MissedMonth>) {
  const [month, setMonth] = useState(monthOf(today));
  const [notes, setNotes] = useState("");
  return (
    <FormDialog
      title="A month with no period"
      description="We only count a missed period when you tell us. An empty month could just be one you forgot to log."
      submitLabel="Save month"
      ready={/^\d{4}-\d{2}$/.test(month)}
      onSubmit={() => onSave({ month, notes: notes.trim() })}
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label htmlFor="missed-month">Month</Label>
        <Input id="missed-month" type="month" max={monthOf(today)} value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="missed-notes">Notes (optional)</Label>
        <Input id="missed-notes" value={notes} placeholder="Started a new medicine" onChange={(e) => setNotes(e.target.value)} />
      </div>
    </FormDialog>
  );
}

export function WeightForm({ today, onSave, onClose }: FormProps<WeightEntry>) {
  const [date, setDate] = useState(today);
  const [kg, setKg] = useState("");
  const value = Number(kg);
  const outOfRange = kg !== "" && (value < 25 || value > 250);
  return (
    <FormDialog
      title="Log your weight"
      description="Once a week is plenty. Same time of day, and don't read much into a single kilo."
      submitLabel="Save weight"
      ready={date !== "" && kg !== "" && !outOfRange}
      onSubmit={() => onSave({ date, weightKg: value, notes: "" })}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="weight-kg">Weight in kg</Label>
          <Input id="weight-kg" type="number" inputMode="decimal" step="0.1" min={25} max={250} value={kg} placeholder="58.5" autoFocus aria-invalid={outOfRange || undefined} onChange={(e) => setKg(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weight-date">Date</Label>
          <Input id="weight-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      {outOfRange && <p className="text-footnote text-destructive">Enter a weight between 25 and 250 kg.</p>}
    </FormDialog>
  );
}
