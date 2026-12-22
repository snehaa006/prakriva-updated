// What an appointment is, and how to say when it happens.
//
// Dates are kept as the calendar date the doctor picked ("YYYY-MM-DD") plus a
// 24-hour "HH:mm", never as a timestamp: a visit at 10:30 is at 10:30 on the
// clinic's clock, whatever timezone the browser is in.

import { addDays, todayIso } from "@/lib/lifestyleLog";

export type AppointmentType = "consultation" | "follow-up" | "emergency";
export type AppointmentMode = "in-person" | "video-call" | "phone";
export type AppointmentStatus = "scheduled" | "completed" | "cancelled" | "no-show";

export interface Appointment {
  id: string;
  doctorId: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  type: AppointmentType;
  mode: AppointmentMode;
  duration: number;
  notes: string;
  status: AppointmentStatus;
}

export const TYPE_LABELS: Record<AppointmentType, string> = {
  consultation: "First consultation",
  "follow-up": "Follow-up",
  emergency: "Urgent visit",
};

export const MODE_LABELS: Record<AppointmentMode, string> = {
  "in-person": "In person",
  "video-call": "Video call",
  phone: "Phone call",
};

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
  "no-show": "Did not attend",
};

/** Consultation requests say "video" where appointments say "video-call". */
export const toMode = (raw: unknown): AppointmentMode =>
  raw === "phone" ? "phone" : raw === "video" || raw === "video-call" ? "video-call" : "in-person";

/** A calendar date as a local `Date`, without `new Date("2026-01-05")`'s UTC shift. */
export const parseDate = (iso: string): Date => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** "10:30" as "10:30 AM". Anything unexpected is shown as it was stored. */
export const formatTime = (time: string): string => {
  const match = /^(\d{1,2}):(\d{2})/.exec(time ?? "");
  if (!match || /[ap]m/i.test(time)) return time ?? "";
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
};

/** "Today", "Tomorrow", or "Wed, 24 Dec". */
export const describeDay = (iso: string, today: string = todayIso()): string => {
  if (iso === today) return "Today";
  if (iso === addDays(today, 1)) return "Tomorrow";
  if (iso === addDays(today, -1)) return "Yesterday";
  return parseDate(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

/** The same, for the middle of a sentence: "today", "on Wed 24 Dec". */
export const dayInSentence = (iso: string, today: string = todayIso()): string => {
  const day = describeDay(iso, today);
  return /^T|^Y/.test(day) && !/\d/.test(day) ? day.toLowerCase() : `on ${day}`;
};

export const byWhen = (a: Appointment, b: Appointment): number =>
  a.date.localeCompare(b.date) || a.time.localeCompare(b.time);

/** Still to happen, soonest first. Today's count all day. */
export const upcoming = (list: Appointment[], today: string = todayIso()): Appointment[] =>
  list.filter((a) => a.status === "scheduled" && a.date >= today).sort(byWhen);

/** The visit to get ready for: the first one that hasn't finished yet. */
export const nextVisit = (list: Appointment[], now: Date = new Date()): Appointment | undefined =>
  upcoming(list, todayIso()).find((a) => {
    const [h, m] = a.time.split(":").map(Number);
    const end = parseDate(a.date);
    end.setHours(h, (m || 0) + a.duration);
    return end > now;
  });

/** The booking a new slot would overlap, if any. */
export const clashesWith = (
  list: Appointment[],
  slot: Pick<Appointment, "date" | "time" | "duration">,
): Appointment | undefined => {
  const minutes = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  };
  const start = minutes(slot.time);
  return list.find((a) => {
    if (a.status !== "scheduled" || a.date !== slot.date) return false;
    const other = minutes(a.time);
    return start < other + a.duration && other < start + slot.duration;
  });
};
