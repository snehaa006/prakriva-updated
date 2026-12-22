// Rings reminders while Prakriva is open, on whichever page that is.
//
// A toast in the app, and a system notification too if the browser has been
// allowed to show them. Nothing rings once the tab is closed: that would need
// a push service, and the Reminders page says so.

import { useEffect } from "react";
import { toast } from "sonner";

import { useReminders } from "@/hooks/useReminders";
import { readCache, writeCache } from "@/lib/localCache";
import { todayIso } from "@/lib/lifestyleLog";
import { clock, dueNow, type DayItem } from "@/lib/reminders";

/** Which switch in Settings governs each kind. */
const NUDGE: Record<DayItem["kind"], string | null> = {
  meal: "mealReminders",
  medicine: "medicineReminders",
  visit: "appointmentReminders",
  movement: null,
  water: null,
  other: null,
};

export function ReminderAlerts() {
  const { today, nudges, now } = useReminders();

  useEffect(() => {
    const key = `reminders-rung:${todayIso()}`;
    const rung = new Set(readCache<string[]>(key) ?? []);
    const due = dueNow(today, rung, now).filter((item) => {
      const nudge = NUDGE[item.kind];
      return !nudge || nudges[nudge] !== false;
    });
    if (due.length === 0) return;
    writeCache(key, [...rung, ...due.map((item) => item.id)]);
    for (const item of due) {
      const detail = [clock(item.at), item.note].filter(Boolean).join(", ");
      toast(item.title, { id: `reminder-${item.id}`, description: detail, duration: 20_000 });
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification(item.title, { body: detail, tag: item.id });
        } catch {
          // Some phones only allow these from a service worker. The toast is enough.
        }
      }
    }
  }, [today, nudges, now]);

  return null;
}
