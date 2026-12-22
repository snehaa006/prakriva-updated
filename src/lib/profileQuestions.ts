// Every question the health profile asks, in one place.
//
// The questionnaire walks through these sections and the profile page shows and
// edits the same ones, so an answer can always be changed where it is read.
// Only things that stay true belong here: sleep, energy, weight and symptoms
// change week to week and live in the trackers.

export interface Option {
  value: string;
  label: string;
}

interface Base {
  key: string;
  label: string;
  note?: string;
  placeholder?: string;
  required?: boolean;
}
export type ProfileQuestion =
  | (Base & { kind: "text" | "longtext" })
  | (Base & { kind: "date"; when: "past" | "future" })
  | (Base & { kind: "number"; min: number; max: number; unit: string })
  | (Base & { kind: "one"; options: Option[] })
  | (Base & {
      kind: "many";
      options: Option[];
      /** Key of the free-text field that sits beside the choices. */
      otherKey?: string;
      otherPlaceholder?: string;
    });

/** `assessment_data`, as loosely as the column stores it. */
export type Answers = Record<string, unknown>;

export interface ProfileSection {
  id: "about" | "food" | "family" | "body" | "nature" | "notes";
  title: string;
  /** One line under the title while answering. */
  intro: string;
  questions: ProfileQuestion[];
}

const NONE: Option = { value: "none", label: "None" };

export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    id: "about",
    title: "About you",
    intro: "Your age and height set your daily targets.",
    questions: [
      { key: "name", label: "Full name", kind: "text", required: true },
      { key: "dob", label: "Date of birth", kind: "date", when: "past", required: true },
      {
        key: "gender",
        label: "Gender",
        kind: "one",
        required: true,
        options: [
          { value: "female", label: "Female" },
          { value: "male", label: "Male" },
          { value: "non-binary", label: "Non-binary" },
          { value: "prefer-not-say", label: "Prefer not to say" },
        ],
      },
      { key: "location", label: "Where you live", kind: "text", placeholder: "City, state" },
      { key: "heightCm", label: "Height", kind: "number", min: 100, max: 220, unit: "cm" },
    ],
  },
  {
    id: "food",
    title: "Food",
    intro: "Nothing you can't or don't eat will be put in your plan.",
    questions: [
      {
        key: "dietaryPreferences",
        label: "How do you eat?",
        kind: "one",
        options: [
          { value: "vegetarian", label: "Vegetarian" },
          { value: "vegan", label: "Vegan" },
          { value: "non-vegetarian", label: "Non-vegetarian" },
          { value: "other", label: "Something else" },
        ],
      },
      {
        key: "allergies",
        label: "Allergies",
        kind: "many",
        otherKey: "allergiesOther",
        otherPlaceholder: "Any others, such as sesame or mustard",
        options: [
          { value: "dairy", label: "Dairy" },
          { value: "gluten", label: "Gluten" },
          { value: "nuts", label: "Tree nuts" },
          { value: "peanuts", label: "Peanuts" },
          { value: "soy", label: "Soy" },
          { value: "eggs", label: "Eggs" },
          { value: "shellfish", label: "Shellfish" },
          { value: "fish", label: "Fish" },
          NONE,
        ],
      },
      { key: "foodAvoidances", label: "Foods you avoid", note: "For religious, personal or medical reasons.", kind: "longtext", placeholder: "Beef, alcohol, caffeine" },
    ],
  },
  {
    id: "family",
    title: "Family history",
    intro: "Some conditions run in families, so this makes your health check more accurate.",
    questions: [
      {
        key: "familyHistory",
        label: "What runs in your family?",
        kind: "many",
        otherKey: "familyHistoryOther",
        otherPlaceholder: "Anything else",
        options: [
          { value: "diabetes", label: "Diabetes" },
          { value: "heart-disease", label: "Heart disease" },
          { value: "thyroid", label: "Thyroid" },
          NONE,
        ],
      },
    ],
  },
  {
    id: "body",
    title: "Your body",
    intro: "Pick what has been true for most of your life. Ayurveda reads your constitution from this.",
    questions: [
      {
        key: "bodyFrame",
        label: "Build",
        kind: "one",
        options: [
          { value: "thin", label: "Thin or small" },
          { value: "medium", label: "Medium" },
          { value: "large", label: "Large or heavy" },
        ],
      },
      {
        key: "skinType",
        label: "Skin",
        kind: "one",
        options: [
          { value: "dry", label: "Dry, rough" },
          { value: "oily", label: "Oily, warm" },
          { value: "normal", label: "Smooth, cool" },
        ],
      },
      {
        key: "hairType",
        label: "Hair",
        kind: "one",
        options: [
          { value: "dry", label: "Dry, brittle" },
          { value: "fine", label: "Fine, greys early" },
          { value: "thick", label: "Thick, glossy" },
        ],
      },
    ],
  },
  {
    id: "nature",
    title: "Your nature",
    intro: "There's no right answer. Go with your first thought.",
    questions: [
      {
        key: "appetitePattern",
        label: "Appetite",
        kind: "one",
        options: [
          { value: "variable", label: "Comes and goes" },
          { value: "strong", label: "Strong and sharp" },
          { value: "slow", label: "Slow and steady" },
        ],
      },
      {
        key: "weatherPreference",
        label: "Weather you like",
        kind: "one",
        options: [
          { value: "warm", label: "Warm" },
          { value: "cool", label: "Cool" },
          { value: "moderate", label: "In between" },
        ],
      },
      {
        key: "personalityTraits",
        label: "Words that fit you",
        kind: "many",
        options: [
          { value: "creative", label: "Creative" },
          { value: "quick-thinking", label: "Quick thinking" },
          { value: "anxious", label: "Anxious" },
          { value: "ambitious", label: "Ambitious" },
          { value: "focused", label: "Focused" },
          { value: "irritable", label: "Irritable" },
          { value: "calm", label: "Calm" },
          { value: "steady", label: "Steady" },
          { value: "slow-to-change", label: "Slow to change" },
        ],
      },
    ],
  },
  {
    id: "notes",
    title: "Anything else",
    intro: "Something your doctor should always know.",
    questions: [
      {
        key: "additionalNotes",
        label: "Notes for your doctor",
        kind: "longtext",
        placeholder: "Long-standing intolerances, family food customs, past operations",
      },
    ],
  },
];

const PREGNANT: ProfileQuestion = {
  key: "lifeStage",
  label: "Are you pregnant?",
  kind: "one",
  options: [
    { value: "pregnancy", label: "Yes" },
    { value: "none", label: "No" },
  ],
};
const DUE_DATE: ProfileQuestion = { key: "dueDate", label: "Due date", note: "So we know which week you're in.", kind: "date", when: "future" };

/**
 * The sections for one person. Pregnancy is only asked about when signup
 * didn't already settle it, and the due date only when there is one.
 */
export const sectionsFor = ({ askPregnant, pregnant }: { askPregnant: boolean; pregnant: boolean }): ProfileSection[] =>
  PROFILE_SECTIONS.map((section) =>
    section.id === "about"
      ? { ...section, questions: [...section.questions, ...(askPregnant ? [PREGNANT] : []), ...(pregnant ? [DUE_DATE] : [])] }
      : section,
  );

const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");
export const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v !== "") : []);

/**
 * Older records store "Peanuts" where the option is "peanuts". Matching on case
 * keeps the choice ticked instead of quietly showing it as unanswered.
 */
const canonical = (question: ProfileQuestion, value: string): string =>
  "options" in question ? question.options.find((o) => o.value.toLowerCase() === value.toLowerCase())?.value ?? value : value;

/** Just the answers a section asks for, ready to edit. */
export const answersFor = (questions: ProfileQuestion[], stored: Answers): Answers => {
  const answers: Answers = {};
  for (const question of questions) {
    if (question.kind === "many") {
      answers[question.key] = list(stored[question.key]).map((v) => canonical(question, v));
      if (question.otherKey) answers[question.otherKey] = text(stored[question.otherKey]);
    } else answers[question.key] = canonical(question, text(stored[question.key]));
  }
  return answers;
};

/** Ticks or unticks a choice. "None" and anything else can't both be true. */
export const toggle = (chosen: string[], value: string): string[] => {
  if (chosen.includes(value)) return chosen.filter((v) => v !== value);
  return value === "none" ? ["none"] : [...chosen.filter((v) => v !== "none"), value];
};

/** The answer in words, or null when there isn't one. */
export const inWords = (question: ProfileQuestion, stored: Answers): string | null => {
  const label = (value: string) =>
    ("options" in question && question.options.find((o) => o.value === canonical(question, value))?.label) || value;
  if (question.kind === "many") {
    const said = [...list(stored[question.key]).map(label), question.otherKey ? text(stored[question.otherKey]) : ""].filter(Boolean);
    return said.length > 0 ? said.map((word, i) => (i === 0 ? word : word.toLowerCase())).join(", ") : null;
  }
  const value = text(stored[question.key]);
  if (!value) return null;
  if (question.kind === "date") {
    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  }
  return question.kind === "number" ? `${value} ${question.unit}` : label(value);
};

export const isAnswered = (question: ProfileQuestion, stored: Answers): boolean => inWords(question, stored) !== null;

/** What still has to be filled in before this section can be saved, or null. */
export const problemWith = (questions: ProfileQuestion[], answers: Answers, today: string): string | null => {
  for (const question of questions) {
    const value = text(answers[question.key]);
    if (question.required && !isAnswered(question, answers)) return `${question.label} is needed.`;
    if (question.kind === "date" && question.when === "past" && value > today) return `${question.label} can't be in the future.`;
    if (question.kind === "number" && value && (Number(value) < question.min || Number(value) > question.max || Number.isNaN(Number(value))))
      return `${question.label} should be between ${question.min} and ${question.max} ${question.unit}.`;
  }
  return null;
};

/** Whole years since a date of birth. */
export const ageFrom = (dob: unknown, today: Date = new Date()): number | null => {
  const born = new Date(`${text(dob).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  const hadBirthday = today.getMonth() > born.getMonth() || (today.getMonth() === born.getMonth() && today.getDate() >= born.getDate());
  const age = today.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1);
  return age >= 0 && age < 130 ? age : null;
};
