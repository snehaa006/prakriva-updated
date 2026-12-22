// What the assistant can offer before and after a question.
//
// It reads the same `PatientChatContext` the assistant answers from and works
// out what is worth raising now (a new health check, meals logged with nothing
// said about them, water behind its goal) and which questions follow on from
// the last one. All of it waits on the opening screen; nothing here interrupts.
//
// Free of React, timers and Supabase: everything is a function of (context,
// clock), so it can be tested without rendering anything.

import type { PatientChatContext } from "@/services/chatAssistantService";

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

/** A question to tap. */
export interface CueSuggestion {
  label: string;
  /** What is actually asked. */
  value: string;
}

export interface AssistantCue {
  /** Stable per cue and per day: answered this morning, it can return tomorrow. */
  id: string;
  title: string;
  message: string;
  questions: CueSuggestion[];
}

// ──────────────────────────────────────────────
// Small helpers
// ──────────────────────────────────────────────

const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

const daysBetween = (isoA: string, isoB: string): number =>
  Math.round((Date.parse(isoB) - Date.parse(isoA)) / 86_400_000);

/** "today" / "yesterday" / "on 3 Feb" — how a person would say the date. */
export const relativeDay = (iso: string, now: Date): string => {
  const diff = daysBetween(iso, isoDate(now));
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff < 7) return `${diff} days ago`;
  return `on ${new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  })}`;
};

const partOfDay = (now: Date): "morning" | "afternoon" | "evening" => {
  const h = now.getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
};

// ──────────────────────────────────────────────
// Opening lead-ups
// ──────────────────────────────────────────────

const GENERIC_LEAD_UPS: CueSuggestion[] = [
  { label: "Suggest a recipe", value: "Can you suggest a recipe I can make right now?" },
  { label: "How's my week going?", value: "How have I been doing over the last 7 days? Am I improving?" },
  { label: "Ayurvedic tips for me", value: "What Ayurvedic tips would help me right now?" },
  { label: "Something sweet, but healthy", value: "I'm craving something sweet. What can I make?" },
];

/** Questions to open with, drawn from what this person actually has. */
export const buildLeadUps = (ctx: PatientChatContext | null): CueSuggestion[] => {
  if (!ctx) return GENERIC_LEAD_UPS.slice(0, 4);

  const out: CueSuggestion[] = [];

  if (ctx.activePlan) {
    out.push({ label: "What's on my plan today?", value: "What does my diet plan say I should eat today?" });
  }
  if (ctx.pantry.atHome.length > 0) {
    out.push({
      label: "Cook from my pantry",
      value: "What can I cook right now with what I already have at home?",
    });
  }
  if (ctx.screenings.length > 0) {
    out.push({
      label: "Explain my last health check",
      value: "Can you explain my most recent health check in plain language?",
    });
  }
  if (ctx.profile.primaryDosha) {
    out.push({
      label: `Eating for ${ctx.profile.primaryDosha}`,
      value: `How should I eat this week for my ${ctx.profile.primaryDosha} constitution?`,
    });
  }

  for (const generic of GENERIC_LEAD_UPS) {
    if (out.length >= 4) break;
    if (!out.some((s) => s.label === generic.label)) out.push(generic);
  }

  return out.slice(0, 4);
};

// ──────────────────────────────────────────────
// Follow-ups
// ──────────────────────────────────────────────

const FOLLOW_UPS_BY_TOPIC: { test: RegExp; suggestions: CueSuggestion[] }[] = [
  {
    test: /\b(recipe|cook|dish|meal|eat|snack|craving|hungry|breakfast|lunch|dinner)\b/i,
    suggestions: [
      { label: "Something lighter?", value: "Could you suggest a lighter version of that?" },
      { label: "What about dinner?", value: "And what should I have for dinner today?" },
      { label: "Is this right for my dosha?", value: "Is that a good choice for my constitution?" },
      { label: "How do I make it?", value: "Walk me through making that step by step." },
    ],
  },
  {
    test: /\b(report|screening|health check|risk|result|analysis)\b/i,
    suggestions: [
      { label: "What should I change?", value: "What should I change in my diet because of that?" },
      { label: "Is this getting better?", value: "Is that improving compared with my earlier checks?" },
      { label: "Should I see my doctor?", value: "Is that something I should raise with my doctor?" },
    ],
  },
  {
    test: /\b(sleep|tired|energy|fatigue|rest)\b/i,
    suggestions: [
      { label: "An evening routine", value: "What evening routine would help me sleep better?" },
      { label: "Foods that help", value: "Which foods would help my sleep and energy?" },
      { label: "Why am I so tired?", value: "Why might I be feeling this tired lately?" },
    ],
  },
  {
    test: /\b(water|hydrat|drink)\b/i,
    suggestions: [
      { label: "Warm or cold water?", value: "Should I be drinking warm or cold water for my constitution?" },
      { label: "Herbal options", value: "Which herbal drinks suit me?" },
      { label: "Remind me daily", value: "How do I set a daily water reminder?" },
    ],
  },
  {
    test: /\b(dosha|vata|pitta|kapha|ayurved|constitution)\b/i,
    suggestions: [
      { label: "Foods to favour", value: "Which foods should I favour for my constitution?" },
      { label: "Foods to avoid", value: "Which foods should I avoid right now?" },
      { label: "A daily routine", value: "What daily routine (dinacharya) would suit me?" },
    ],
  },
  {
    test: /\b(digest|bloat|acid|gut|stomach|heavy)\b/i,
    suggestions: [
      { label: "Why does this happen?", value: "Why does my digestion feel like that?" },
      { label: "Something soothing", value: "What could I eat that's soothing for my digestion?" },
      { label: "Spices that help", value: "Which spices would help my digestion?" },
    ],
  },
];

const DEFAULT_FOLLOW_UPS: CueSuggestion[] = [
  { label: "Tell me more", value: "Can you tell me a bit more about that?" },
  { label: "How does this apply to me?", value: "How does that apply to my own plan and history?" },
  { label: "What should I do today?", value: "What's one thing I should do differently today?" },
];

/**
 * Three or four things worth asking next, chosen from what the person just
 * asked: after an answer about sleep, the questions are about sleep.
 */
export const buildFollowUps = (userText: string, ctx?: PatientChatContext | null): CueSuggestion[] => {
  const topical = FOLLOW_UPS_BY_TOPIC.find((entry) => entry.test.test(userText));
  const base = topical ? [...topical.suggestions] : [...DEFAULT_FOLLOW_UPS];

  if (!topical && ctx?.activePlan) {
    base.push({ label: "Check it against my plan", value: "Does that fit the diet plan I'm following?" });
  }

  return base.slice(0, 4);
};

// ──────────────────────────────────────────────
// Worth raising
// ──────────────────────────────────────────────

/**
 * Everything worth raising right now, most useful first. The caller remembers
 * which ids have been taken up; this only decides what is true.
 */
export const buildProactiveCues = (
  ctx: PatientChatContext | null,
  { now = new Date() }: { now?: Date } = {},
): AssistantCue[] => {
  const today = isoDate(now);
  const cues: AssistantCue[] = [];
  if (!ctx) return cues;

  // A health check from the last week: the most useful thing to raise, and the
  // one people are least likely to go back to.
  const latest = ctx.screenings[ctx.screenings.length - 1];
  if (latest && daysBetween(latest.date, today) <= 7) {
    const flagged = latest.conditions
      .slice(0, 2)
      .map((c) => `${c.label} at ${c.riskLevel.toLowerCase()}`)
      .join(" and ");
    cues.push({
      id: `report-${latest.date}`,
      title: `Your health check from ${relativeDay(latest.date, now)}`,
      message: `Overall ${latest.overallRisk.toLowerCase()} risk${flagged ? `, with ${flagged}` : ""}.`,
      questions: [
        { label: "Explain it", value: "Walk me through my latest health check in plain language." },
        { label: "What should I eat?", value: "Given my latest health check, what should I be eating this week?" },
        { label: "Is anything worrying?", value: "Is there anything in my latest health check I should be worried about?" },
        { label: "Am I improving?", value: "How does my latest health check compare with my earlier ones?" },
      ],
    });
  }

  // Meals eaten today that nothing has been said about. How a meal sat is
  // easiest to say in the hour after it.
  const eaten = ctx.mealAdherence.days.find((d) => d.date === today);
  if (eaten && eaten.eatenCount > 0 && !ctx.mealFeedback.some((f) => f.date === today)) {
    const meal = partOfDay(now) === "morning" ? "Breakfast" : "My last meal";
    cues.push({
      id: `meal-feedback-${today}`,
      title: "How did your last meal sit?",
      message: `You've logged ${eaten.eatenCount} of ${eaten.totalMeals} meals today.`,
      questions: [
        { label: "Well", value: `${meal} sat really well with me. What does that tell you?` },
        { label: "It was okay", value: `${meal} was just okay. Any small changes you'd make?` },
        { label: "It felt heavy", value: `${meal} felt heavy and slow to digest. What should I do differently?` },
        { label: "I skipped it", value: `${meal} got skipped today. What's the best way to make up for it?` },
      ],
    });
  }

  // Water, once the day is far enough along for being behind to mean something.
  const log = ctx.lifestyle.days.find((d) => d.date === today);
  if (log && now.getHours() >= 15 && log.waterGoal > 0 && log.waterGlasses < log.waterGoal * 0.6) {
    cues.push({
      id: `water-${today}`,
      title: `${log.waterGoal - log.waterGlasses} glasses of water to go`,
      message: `You've had ${log.waterGlasses} of ${log.waterGoal} today.`,
      questions: [
        { label: "Does warm water help?", value: "Is warm water better for me than cold?" },
        { label: "What else counts?", value: "Which herbal drinks would suit me in the evening?" },
      ],
    });
  }

  // A short night, raised the morning after.
  const yesterday = isoDate(new Date(now.getTime() - 86_400_000));
  const night = ctx.lifestyle.days.find((d) => d.date === yesterday);
  if (night?.sleepHours != null && night.sleepHours < 6 && partOfDay(now) === "morning") {
    cues.push({
      id: `sleep-${yesterday}`,
      title: "A short night",
      message: `You logged ${night.sleepHours} hours of sleep. Warm, cooked food is easier on a tired day.`,
      questions: [
        { label: "What should I eat today?", value: "What should I eat today after a short night's sleep?" },
        { label: "Help me sleep tonight", value: "What evening routine would help me sleep better tonight?" },
        { label: "Is this a pattern?", value: "Has my sleep been getting worse over the last two weeks?" },
      ],
    });
  }

  if (ctx.pantry.toBuy.length >= 3) {
    cues.push({
      id: `pantry-${today}`,
      title: `${ctx.pantry.toBuy.length} things left to buy`,
      message: `Including ${ctx.pantry.toBuy.slice(0, 3).join(", ")}.`,
      questions: [
        { label: "Cook without them", value: "What can I cook with only what I already have at home?" },
        { label: "What to buy first", value: "Of my to-buy list, what should I prioritise buying?" },
      ],
    });
  }

  return cues;
};

/** The first cue that hasn't been taken up yet. */
export const nextUnseenCue = (cues: AssistantCue[], seenIds: string[]): AssistantCue | null =>
  cues.find((cue) => !seenIds.includes(cue.id)) ?? null;
