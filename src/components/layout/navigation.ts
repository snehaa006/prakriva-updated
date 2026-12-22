// Where everything lives, for both roles.
//
// One list drives the desktop sidebar, the tablet rail, the phone tab bar and
// the phone's "More" sheet, so a destination can't exist in one and be missing
// from another (the doctor's Appointments page was routed but linked from no
// menu at all).
//
// Items are grouped by what someone came to do, in plain words, and a name is
// the same in the menu, the tab bar and the page title.

import {
  Activity,
  Apple,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  ChefHat,
  HeartPulse,
  Home,
  Inbox,
  LineChart,
  ShoppingBag,
  Stethoscope,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { HealthTrack, HealthTracks } from "@/lib/healthTrack";

export interface NavEntry {
  title: string;
  url: string;
  icon: LucideIcon;
  /** Under the title in the phone's "More" sheet, where there is room to say it. */
  hint: string;
  /** Shown only to patients on one of these care tracks. Absent means everyone. */
  tracks?: HealthTrack[];
  /** Key into the counts a layout passes down, e.g. pending requests. */
  count?: "requests";
}

export interface NavGroup {
  label: string;
  items: NavEntry[];
}

export interface RoleNavigation {
  home: string;
  profile: string;
  settings: string;
  groups: NavGroup[];
  /** The phone tab bar: two, then the assistant, then one more and "More". */
  tabs: { title: string; url: string; icon: LucideIcon }[];
}

/**
 * Health check is the maternal screening, so it is pregnancy-only: the models
 * behind it are trained on pregnancy conditions. A PCOS patient gets the cycle
 * and skin trackers instead, and someone who is both gets both.
 */
export const PATIENT_NAVIGATION: RoleNavigation = {
  home: "/patient/today",
  profile: "/patient/profile",
  settings: "/patient/settings",
  groups: [
    {
      label: "Every day",
      items: [
        { title: "Today", url: "/patient/today", icon: Home, hint: "Today's meals" },
        { title: "My plan", url: "/patient/plans", icon: ChefHat, hint: "Plans, progress, kitchen" },
        { title: "Lifestyle", url: "/patient/lifestyle-tracker", icon: Activity, hint: "Sleep, water, movement" },
        { title: "Reminders", url: "/patient/reminders", icon: Bell, hint: "Medicine and meals" },
      ],
    },
    {
      label: "Your health",
      items: [
        { title: "Health check", url: "/patient/health-check", icon: HeartPulse, hint: "Pregnancy screening", tracks: ["pregnancy"] },
        { title: "Cycle and skin", url: "/patient/tracker", icon: CalendarHeart, hint: "Periods, weight, skin", tracks: ["pcos"] },
        { title: "Consult a doctor", url: "/patient/consult-doctor", icon: Stethoscope, hint: "Find and message" },
        { title: "Food pairing", url: "/patient/food-compatibility", icon: UtensilsCrossed, hint: "What goes together" },
      ],
    },
    {
      label: "Around you",
      items: [
        { title: "Community", url: "/patient/community", icon: Users, hint: "Circles like yours" },
        { title: "Shop", url: "/patient/shop", icon: ShoppingBag, hint: "Compare prices" },
      ],
    },
  ],
  tabs: [
    { title: "Today", url: "/patient/today", icon: Home },
    { title: "Plan", url: "/patient/plans", icon: ChefHat },
    { title: "Lifestyle", url: "/patient/lifestyle-tracker", icon: Activity },
  ],
};

export const DOCTOR_NAVIGATION: RoleNavigation = {
  home: "/doctor/dashboard",
  profile: "/doctor/profile",
  settings: "/doctor/settings",
  groups: [
    {
      label: "Your practice",
      items: [
        { title: "Dashboard", url: "/doctor/dashboard", icon: Home, hint: "Your day" },
        { title: "Requests", url: "/doctor/add-patient", icon: Inbox, hint: "New patients asking", count: "requests" },
        { title: "Patients", url: "/doctor/patients", icon: Users, hint: "Everyone in your care" },
        { title: "Appointments", url: "/doctor/appointments", icon: CalendarDays, hint: "Calendar and bookings" },
      ],
    },
    {
      label: "Plan a diet",
      items: [
        { title: "Patient analysis", url: "/doctor/patient-analysis", icon: LineChart, hint: "Screening trends" },
        { title: "Plan builder", url: "/doctor/recipes", icon: ChefHat, hint: "Plan someone's week" },
        { title: "Diet charts", url: "/doctor/diet-charts", icon: BookOpen, hint: "Saved plans" },
        { title: "Food explorer", url: "/doctor/food-explorer", icon: Apple, hint: "Search 118,000 dishes" },
      ],
    },
  ],
  tabs: [
    { title: "Home", url: "/doctor/dashboard", icon: Home },
    { title: "Patients", url: "/doctor/patients", icon: Users },
    { title: "Calendar", url: "/doctor/appointments", icon: CalendarDays },
  ],
};

/**
 * Drop what a patient's care tracks don't include. While the tracks are still
 * loading, only the items that apply to everyone show: better a menu that
 * fills in than one that offers a maternal check and then takes it away.
 */
export const visibleGroups = (groups: NavGroup[], tracks: HealthTracks | null): NavGroup[] =>
  groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.tracks || (tracks !== null && item.tracks.some((t) => tracks.includes(t))),
      ),
    }))
    .filter((group) => group.items.length > 0);
