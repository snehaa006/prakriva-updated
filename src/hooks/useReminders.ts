// The patient's reminders, and the rest of today alongside them.
//
// They are saved with the account's settings (`user_settings`), so they follow
// the person to another device and need no table of their own.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useApp } from "@/context/AppContext";
import { useDietPlan } from "@/context/DietPlanContext";
import { todayIso } from "@/lib/lifestyleLog";
import { itemsToday, type Reminder } from "@/lib/reminders";
import { fetchNextVisit } from "@/services/appointmentService";
import {
  loadSettings,
  PATIENT_DEFAULTS,
  readCachedSettings,
  saveSettings,
  type UserSettings,
} from "@/services/userSettingsService";

/** The current minute, so "in 5 minutes" stays true while the page is open. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function useReminders() {
  const { user } = useApp();
  const { todaysMeals } = useDietPlan();
  const queryClient = useQueryClient();
  const now = useNow();
  const userId = user?.id ?? null;
  const key = useMemo(() => ["reminder-settings", userId], [userId]);

  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => loadSettings(userId as string, PATIENT_DEFAULTS),
    enabled: !!userId,
    staleTime: 60_000,
  });
  const { data: nextVisit } = useQuery({
    queryKey: ["next-visit", userId],
    queryFn: () => fetchNextVisit(userId as string),
    enabled: !!userId,
    staleTime: 5 * 60_000,
  });

  const settings = data?.settings ?? PATIENT_DEFAULTS;
  const reminders = useMemo(() => settings.reminders ?? [], [settings.reminders]);

  /** Shows the change at once, then saves it. False when it only reached this device. */
  const change = useCallback(
    async (patch: (current: UserSettings) => UserSettings): Promise<boolean> => {
      if (!userId) return false;
      // Read the copy on this device, so a toggle made in Settings isn't undone.
      const next = patch(readCachedSettings(userId, PATIENT_DEFAULTS));
      queryClient.setQueryData(key, { settings: next, synced: true });
      const synced = await saveSettings(userId, next);
      queryClient.setQueryData(key, { settings: next, synced });
      return synced;
    },
    [key, queryClient, userId],
  );

  const saveReminder = (reminder: Reminder) =>
    change((current) => {
      const list = current.reminders ?? [];
      const exists = list.some((r) => r.id === reminder.id);
      return { ...current, reminders: exists ? list.map((r) => (r.id === reminder.id ? reminder : r)) : [...list, reminder] };
    });
  const removeReminder = (id: string) =>
    change((current) => ({ ...current, reminders: (current.reminders ?? []).filter((r) => r.id !== id) }));
  const setNudge = (name: string, on: boolean) =>
    change((current) => ({ ...current, notifications: { ...current.notifications, [name]: on } }));

  const visitToday = nextVisit?.date === todayIso() ? nextVisit : null;
  const today = useMemo(
    () => itemsToday({ reminders, meals: todaysMeals, visit: visitToday, now }),
    [reminders, todaysMeals, visitToday, now],
  );

  return {
    isLoading: !!userId && isLoading,
    synced: data?.synced ?? true,
    reminders,
    nudges: settings.notifications,
    today,
    nextVisit: nextVisit ?? null,
    now,
    saveReminder,
    removeReminder,
    setNudge,
  };
}
