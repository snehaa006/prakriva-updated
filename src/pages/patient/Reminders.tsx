// Reminders: the whole day in order, and the nudges the patient set up.
//
// Meals come from the plan and visits from the doctor's diary, so nobody has
// to type in what Prakriva already knows.

import { useState } from "react";
import { Activity, Bell, BellRing, GlassWater, Pencil, Pill, Plus, Stethoscope, Trash2, Utensils } from "@/components/ui/icons";
import { toast } from "sonner";

import { DayPath } from "@/components/patient/DayPath";
import { ReminderForm } from "@/components/patient/ReminderForm";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Switch } from "@/components/ui/switch";
import { Quiet, Statement } from "@/components/ui/statement";
import { Tile } from "@/components/ui/tile";
import { useReminders } from "@/hooks/useReminders";
import { dayInSentence, formatTime } from "@/lib/appointments";
import { clock, describeDays, minutesOf, nowInMinutes, untilText, type DayItem, type Reminder } from "@/lib/reminders";
import { cn } from "@/lib/utils";

const ICONS: Record<DayItem["kind"], typeof Pill> = {
  medicine: Pill,
  movement: Activity,
  water: GlassWater,
  other: Bell,
  meal: Utensils,
  visit: Stethoscope,
};

const FILL: Record<DayItem["kind"], string> = {
  medicine: "bg-tile-marigold",
  movement: "bg-tile-leaf",
  water: "bg-tile-lilac",
  other: "bg-secondary",
  meal: "bg-tile-rose",
  visit: "bg-tile-leaf",
};

const permission = () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission);

export default function Reminders() {
  const r = useReminders();
  const [editing, setEditing] = useState<Reminder | "new" | null>(null);
  const [allowed, setAllowed] = useState(permission);

  if (r.isLoading) return <LoadingState label="Getting your reminders" />;

  // The next thing to come. Once the day has none left, whatever was missed.
  const minute = nowInMinutes(r.now);
  const next = r.today.find((item) => !item.done && item.at >= minute) ?? r.today.find((item) => !item.done);
  const nextId = next?.id;

  const save = async (reminder: Reminder) => {
    const isNew = editing === "new";
    setEditing(null);
    const synced = await r.saveReminder(reminder);
    const what = isNew ? "Reminder added" : "Reminder saved";
    toast.success(synced ? `${what}.` : `${what} on this device. It will sync when you're back online.`);
  };
  const remove = async (reminder: Reminder) => {
    await r.removeReminder(reminder.id);
    toast(`Removed ${reminder.title}.`, { action: { label: "Undo", onClick: () => void r.saveReminder(reminder) } });
  };

  return (
    <div className="page">
      <PageHeader
        title="Reminders"
        oneAction
        description="Your meals, medicines and visits, in the order they come."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add a reminder
          </Button>
        }
      />

      {r.today.length === 0 ? (
        <Tile>
          <EmptyState
            title="Nothing set for today"
            description="Add a medicine or a walk, or follow a plan to see your meals here."
            action={<Button onClick={() => setEditing("new")}>Add a reminder</Button>}
          />
        </Tile>
      ) : (
        <Tile className="gap-8 overflow-hidden">
          {next ? (
            <Statement>
              <Quiet>{next.at < minute ? "Still to do:" : "Up next,"}</Quiet> {next.title}{" "}
              <Quiet>{next.at < minute ? `from ${clock(next.at)}.` : `${untilText(next.at, r.now)}.`}</Quiet>
            </Statement>
          ) : (
            <Statement>That's everything for today.</Statement>
          )}
          <DayPath items={r.today} now={minute} nextId={nextId} icons={ICONS} fills={FILL} />
        </Tile>
      )}

      {allowed === "default" && (
        <Tile tone="marigold" className="flex-row flex-wrap items-center justify-between gap-x-8">
          <div className="min-w-0">
            <h2 className="text-headline">Let reminders ring</h2>
            <p className="mt-0.5 text-subhead">Allow notifications and Prakriva can nudge you while it's open in another tab.</p>
          </div>
          <Button onClick={() => void Notification.requestPermission().then(setAllowed)}>
            <BellRing /> Allow notifications
          </Button>
        </Tile>
      )}

      <div className="bento">
        <Tile title="Yours" note="They ring while Prakriva is open on your phone or computer." className="col-span-full xl:col-span-7">
          {r.reminders.length === 0 ? (
            <div className="my-auto flex flex-col items-start gap-6 py-2">
              <Statement className="max-w-[22em]">
                No reminders of your own yet. <Quiet>Medicines, a walk after dinner, a glass of water: add what's easy to forget.</Quiet>
              </Statement>
              <Button onClick={() => setEditing("new")}>Add a reminder</Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {r.reminders.map((reminder) => {
                const Icon = ICONS[reminder.kind];
                return (
                  <li key={reminder.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 first:pt-1 last:pb-0">
                    <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-full", reminder.on ? FILL[reminder.kind] : "bg-secondary")}>
                      <Icon aria-hidden className="h-5 w-5" />
                    </span>
                    <div className={cn("min-w-0 flex-1 basis-48", !reminder.on && "text-foreground-secondary")}>
                      <h3 className="text-headline">{reminder.title}</h3>
                      <p className="text-footnote tabular-nums text-foreground-secondary">
                        {clock(minutesOf(reminder.time) ?? 0)},{" "}
                        {describeDays(reminder.days).replace(/^E/, "e").replace(/^Week/, "week")}
                        {reminder.note && `. ${reminder.note}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" aria-label={`Change ${reminder.title}`} onClick={() => setEditing(reminder)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={`Remove ${reminder.title}`} onClick={() => void remove(reminder)}>
                        <Trash2 />
                      </Button>
                      <Switch
                        className="ml-2"
                        aria-label={`${reminder.title}, ${reminder.on ? "on" : "off"}`}
                        checked={reminder.on}
                        onCheckedChange={(on) => void r.saveReminder({ ...reminder, on })}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Tile>

        <Tile
          title="From your plan and diary"
          note="These keep themselves up to date"
          className="col-span-full xl:col-span-5"
        >
          <ul className="space-y-4">
            {[
              { name: "mealReminders", label: "Meals", text: "At each meal time in your plan" },
              {
                name: "appointmentReminders",
                label: "Doctor's visits",
                text: r.nextVisit
                  ? `Next is ${dayInSentence(r.nextVisit.date)} at ${formatTime(r.nextVisit.time)}`
                  : "None booked yet",
              },
              { name: "medicineReminders", label: "Medicines", text: "The ones you add yourself" },
            ].map((nudge) => (
              <li key={nudge.name} className="flex items-center justify-between gap-4">
                <span id={nudge.name} className="min-w-0">
                  <span className="block text-subhead font-semibold">{nudge.label}</span>
                  <span className="block text-footnote">{nudge.text}</span>
                </span>
                <Switch
                  aria-labelledby={nudge.name}
                  checked={r.nudges[nudge.name] !== false}
                  onCheckedChange={(on) => void r.setNudge(nudge.name, on)}
                />
              </li>
            ))}
          </ul>
        </Tile>
      </div>

      {editing && (
        <ReminderForm
          reminder={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(reminder) => void save(reminder)}
        />
      )}
    </div>
  );
}
