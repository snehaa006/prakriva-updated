import { useState } from "react";
import { Activity, Bell, GlassWater, Pill } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EVERY_DAY, WEEK, type Reminder, type ReminderKind } from "@/lib/reminders";
import { cn } from "@/lib/utils";

const KINDS: { value: ReminderKind; label: string; icon: typeof Pill }[] = [
  { value: "medicine", label: "Medicine", icon: Pill },
  { value: "movement", label: "Movement", icon: Activity },
  { value: "water", label: "Water", icon: GlassWater },
  { value: "other", label: "Something else", icon: Bell },
];

const BLANK: Reminder = { id: "", title: "", kind: "medicine", time: "08:00", days: EVERY_DAY, note: "", on: true };

/** Add or change one reminder. */
export function ReminderForm({
  reminder,
  onClose,
  onSave,
}: {
  /** The one to change. Leave it out to add a new one. */
  reminder?: Reminder;
  onClose: () => void;
  onSave: (reminder: Reminder) => void;
}) {
  const [draft, setDraft] = useState<Reminder>(reminder ?? BLANK);
  const set = (patch: Partial<Reminder>) => setDraft((current) => ({ ...current, ...patch }));
  const ready = draft.title.trim() !== "" && draft.time !== "" && draft.days.length > 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="mb-5 text-left">
          <DialogTitle className="text-title1">{reminder ? "Change reminder" : "New reminder"}</DialogTitle>
          <DialogDescription>Pick what, when and on which days.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) onSave({ ...draft, id: draft.id || crypto.randomUUID(), title: draft.title.trim(), note: draft.note.trim() });
          }}
        >
          <fieldset>
            <legend className="sr-only">Kind</legend>
            <div className="flex flex-wrap gap-1.5">
              {KINDS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={draft.kind === value}
                  onClick={() => set({ kind: value })}
                  className={cn(
                    "press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-footnote font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    draft.kind === value ? "bg-night text-night-foreground" : "bg-secondary",
                  )}
                >
                  <Icon aria-hidden className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
            <div className="space-y-2">
              <Label htmlFor="reminder-title">What to remember</Label>
              <Input id="reminder-title" autoFocus maxLength={80} value={draft.title} placeholder="Iron tablet" onChange={(event) => set({ title: event.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reminder-time">Time</Label>
              <Input id="reminder-time" type="time" value={draft.time} onChange={(event) => set({ time: event.target.value })} />
            </div>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Days</legend>
            <div className="mt-2 grid grid-cols-7 gap-1.5 sm:max-w-sm">
              {WEEK.map(({ day, short, name }) => {
                const on = draft.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    aria-label={name}
                    onClick={() => set({ days: on ? draft.days.filter((d) => d !== day) : [...draft.days, day] })}
                    className={cn(
                      "press aspect-square min-h-10 rounded-full text-footnote font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      on ? "bg-primary text-primary-foreground" : "bg-secondary",
                    )}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="reminder-note">Note (optional)</Label>
            <Input id="reminder-note" maxLength={120} value={draft.note} placeholder="With warm water, after food" onChange={(event) => set({ note: event.target.value })} />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready}>
              {reminder ? "Save changes" : "Add reminder"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
