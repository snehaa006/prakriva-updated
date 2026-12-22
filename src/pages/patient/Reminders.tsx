// Reminders: the whole day in order, and the nudges the patient set up.
//
// Meals come from the plan and visits from the doctor's diary, so nobody has
// to type in what Prakriva already knows.

import { useState } from "react";
import { Activity, Bell, BellRing, Check, GlassWater, Pencil, Pill, Plus, Stethoscope, Trash2, Utensils } from "lucide-react";
import { toast } from "sonner";

import { ReminderForm } from "@/components/patient/ReminderForm";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Switch } from "@/components/ui/switch";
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
        description="Your meals, medicines and visits, in the order they come."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add a reminder
          </Button>
        }
      />

      <div className="bento">
        <Tile title="Today" className="col-span-full xl:col-span-7 xl:row-span-3">
          {r.today.length === 0 ? (
            <EmptyState
              title="Nothing set for today"
              description="Add a medicine or a walk, or follow a plan to see your meals here."
              action={<Button onClick={() => setEditing("new")}>Add a reminder</Button>}
            />
          ) : (
            <ol>
              {r.today.map((item, i) => {
                const Icon = ICONS[item.kind];
                return (
                  <li
                    key={item.id}
                    className="grid grid-cols-[4.25rem_2.75rem_1fr] gap-x-3 sm:grid-cols-[5rem_2.75rem_1fr] sm:gap-x-4"
                  >
                    <span
                      className={cn(
                        "pt-3 text-right text-footnote tabular-nums",
                        item.id === nextId ? "font-bold" : "text-foreground-secondary"
                      )}
                    >
                      {clock(item.at)}
                    </span>
                    <span className="relative flex justify-center pb-4">
                      {i < r.today.length - 1 && <span aria-hidden className="absolute bottom-0 top-11 w-0.5 bg-border" />}
                      <span
                        className={cn(
                          "relative flex h-11 w-11 items-center justify-center rounded-full",
                          item.done ? "bg-secondary text-foreground-secondary" : FILL[item.kind]
                        )}
                      >
                        {item.done && item.kind === "meal" ? (
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        ) : (
                          <Icon aria-hidden className="h-5 w-5" />
                        )}
                      </span>
                    </span>
                    <div className={cn("min-w-0 pb-5 pt-2.5", item.done && "text-foreground-secondary")}>
                      <p className="text-subhead font-semibold">{item.title}</p>
                      {item.note && <p className="text-footnote text-foreground-secondary">{item.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Tile>

        <Tile tone="night" title="Up next" className="order-first col-span-full min-h-52 xl:order-none xl:col-span-5">
          {next ? (
            <div className="mt-auto">
              <p className="text-figure tabular-nums">
                {clock(next.at).replace(/ .*/, "")}
                <span className="ml-1.5 text-title3 tracking-normal">{clock(next.at).slice(-2)}</span>
              </p>
              <p className="mt-3 text-title3">{next.title}</p>
              <p className="mt-0.5 text-footnote text-night-muted">
                {next.at < minute ? "Still to do" : `Starts ${untilText(next.at, r.now)}`}
              </p>
            </div>
          ) : (
            <p className="mt-auto text-title2">{r.today.length > 0 ? "That's everything for today." : "A clear day."}</p>
          )}
        </Tile>

        {allowed === "default" && (
          <Tile tone="marigold" title="Let reminders ring" className="col-span-full xl:col-span-5">
            <p className="text-subhead">Allow notifications and Prakriva can nudge you while it's open in another tab.</p>
            <Button className="self-start" onClick={() => void Notification.requestPermission().then(setAllowed)}>
              <BellRing /> Allow notifications
            </Button>
          </Tile>
        )}

        <Tile
          tone="rose"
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

      <div className="px-1 pt-2">
        <h2 className="text-title2">Yours</h2>
        <p className="text-footnote text-foreground-secondary">They ring while Prakriva is open on your phone or computer.</p>
      </div>
      <div className="bento">
        {r.reminders.length === 0 ? (
          <Tile className="col-span-full">
            <EmptyState
              title="No reminders of your own yet"
              description="Medicines, a walk after dinner, a glass of water. Add the things that are easy to forget."
              action={<Button onClick={() => setEditing("new")}>Add a reminder</Button>}
            />
          </Tile>
        ) : (
          r.reminders.map((reminder) => {
            const Icon = ICONS[reminder.kind];
            return (
              <Tile
                key={reminder.id}
                as="article"
                className={cn("col-span-full md:col-span-3 xl:col-span-4", !reminder.on && "bg-card/60")}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-full",
                      reminder.on ? FILL[reminder.kind] : "bg-secondary"
                    )}
                  >
                    <Icon aria-hidden className="h-5 w-5" />
                  </span>
                  <Switch
                    aria-label={`${reminder.title}, ${reminder.on ? "on" : "off"}`}
                    checked={reminder.on}
                    onCheckedChange={(on) => void r.saveReminder({ ...reminder, on })}
                  />
                </div>
                <div className={cn("min-w-0", !reminder.on && "text-foreground-secondary")}>
                  <h3 className="text-title3">{reminder.title}</h3>
                  <p className="mt-1 text-subhead tabular-nums">
                    {clock(minutesOf(reminder.time) ?? 0)},{" "}
                    {describeDays(reminder.days).replace(/^E/, "e").replace(/^Week/, "week")}
                  </p>
                  {reminder.note && <p className="mt-1 text-footnote text-foreground-secondary">{reminder.note}</p>}
                </div>
                <div className="-mx-3 -mb-2 mt-auto flex">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(reminder)}>
                    <Pencil /> Change
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void remove(reminder)}>
                    <Trash2 /> Remove
                  </Button>
                </div>
              </Tile>
            );
          })
        )}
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
