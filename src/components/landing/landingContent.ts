// Everything the landing page says, in one place. Each claim is something the
// app does today (check README.md before adding one), and each number from
// outside the app names its source.

import { LIFE_STAGES, type LifeStageArt } from "@/lib/lifeStage";
import type { ConditionRisk, ScreeningInput } from "@/types/diseaseDetection";

/** The four tips of the hero's kolam, with the visitor at its centre. Coloured as the app colours them. */
export const LOOKS_AFTER: { id: string; label: string; tone: "rose" | "marigold" | "leaf" | "lilac"; title: string; text: string }[] = [
  { id: "meals", label: "Meals", tone: "rose", title: "Meals made for you", text: "Five a day, drafted around your body, your stage of life and what's in your kitchen, then finished by your doctor." },
  { id: "checks", label: "Checks", tone: "marigold", title: "Risks spotted early", text: "In pregnancy, a health check scores five risks, from anaemia to gestational diabetes, and gives the reasons. With PCOS, your logs show the pattern." },
  { id: "doctor", label: "Doctor", tone: "lilac", title: "A doctor who sees it all", text: "Ask one to take you on. They see your plan, your logs and your checks in one place, and change what isn't working." },
  { id: "moving", label: "Moving", tone: "leaf", title: "Movement that suits you", text: "Exercise matched to what your health check found, and adjusted when you're pregnant." },
];

/** How it works, in order. Each step is also a working sample in `HowItWorks.tsx`. */
export const STEPS: { title: string; text: string }[] = [
  { title: "You answer some questions", text: "Six short steps about your body, your stage of life, how you eat and what you can't." },
  { title: "Your week of meals is planned", text: "Five meals a day, drafted from your answers and finished by your doctor." },
  { title: "You tick off the day", text: "Mark meals as you eat them. Water, sleep and movement take a tap each." },
  { title: "Your doctor keeps it right", text: "They see your plan, logs and checks, and change what isn't working." },
];

export const MEAL_TIMES = ["8:00 am", "10:30 am", "12:30 pm", "4:00 pm", "7:30 pm"];

export type AvoidId = "none" | "milk" | "nuts";
export const AVOIDS: { id: AvoidId; label: string; note: string }[] = [
  { id: "none", label: "Nothing", note: "" },
  { id: "milk", label: "Milk", note: "No milk" },
  { id: "nuts", label: "Nuts", note: "No nuts" },
];

/** What appetite says about constitution, as `dietChartService.ts` scores it. It is one answer of several. */
export type AppetiteId = "variable" | "strong" | "slow";
export const APPETITES: { id: AppetiteId; label: string; why: string }[] = [
  { id: "variable", label: "Comes and goes", why: "That leans vata, so meals are warm, moist and at regular times." },
  { id: "strong", label: "Always hungry", why: "That leans pitta, so cooking is cooling and light on chilli." },
  { id: "slow", label: "Slow to arrive", why: "That leans kapha, so meals are light, warm and well spiced." },
];

export type DemoStageId = "pregnancy" | "postpartum" | "pcos" | "menopause";
/** One sample day for each stage. A meal with milk or nuts in it names its stand-in. */
export const DEMO_PLANS: {
  id: DemoStageId;
  label: string;
  why: string;
  meals: { name: string; without?: Partial<Record<AvoidId, string>> }[];
  /** The doctor's dinner has neither milk nor nuts, so it suits every answer. */
  doctor: { before: string; after: string; dinner: string };
}[] = [
  {
    id: "pregnancy",
    label: "Pregnant",
    why: "Iron and folate come first, from greens and dal.",
    meals: [
      { name: "Spinach and moong cheela" },
      { name: "Banana and almonds", without: { nuts: "Banana and roasted chana" } },
      { name: "Rajma, rice and beetroot" },
      { name: "Warm milk and dates", without: { milk: "Dates and roasted chana" } },
      { name: "Palak paneer and roti", without: { milk: "Aloo palak and roti" } },
    ],
    doctor: {
      before: "Your last check is in. I'll take a look at your week.",
      after: "Your iron reads a little low, so I've put dal, greens and lemon in tonight's dinner.",
      dinner: "Methi dal, roti and lemon",
    },
  },
  {
    id: "postpartum",
    label: "Just had a baby",
    why: "Soft, warm food with iron in it, while you recover.",
    meals: [
      { name: "Ragi porridge with milk", without: { milk: "Ragi porridge with jaggery" } },
      { name: "Dates and walnuts", without: { nuts: "Dates and a banana" } },
      { name: "Soft khichdi with pumpkin" },
      { name: "Roasted makhana" },
      { name: "Lauki dal and rice" },
    ],
    doctor: {
      before: "How are the first weeks going? I'll look through your logs.",
      after: "You've missed dinner three times this week. Here's one you can eat from a bowl with one hand.",
      dinner: "Moong dal and vegetable khichdi",
    },
  },
  {
    id: "pcos",
    label: "Living with PCOS",
    why: "Fibre and protein at every meal, for a slower rise in blood sugar.",
    meals: [
      { name: "Besan cheela with methi" },
      { name: "Apple and almonds", without: { nuts: "Apple and roasted chana" } },
      { name: "Millet roti, chana and salad" },
      { name: "Buttermilk with cumin", without: { milk: "Sprouts chaat" } },
      { name: "Vegetable and dal soup" },
    ],
    doctor: {
      before: "Thanks for logging your cycle. I'll go through it with your meals.",
      after: "You've skipped your 4 o'clock most days, so I've made dinner a fuller plate.",
      dinner: "Rajma, millet and vegetables",
    },
  },
  {
    id: "menopause",
    label: "In menopause",
    why: "Calcium for your bones, and a lighter hand with salt.",
    meals: [
      { name: "Ragi dosa and sambar" },
      { name: "Orange and almonds", without: { nuts: "Orange and roasted chana" } },
      { name: "Curd rice and drumstick leaves", without: { milk: "Lemon rice and drumstick leaves" } },
      { name: "Sprouts chaat" },
      { name: "Tofu curry and roti" },
    ],
    doctor: {
      before: "I'm going through this week's log. Give me a moment with your plan.",
      after: "You've logged some short nights, so tonight's dinner is lighter and easy on salt.",
      dinner: "Lauki dal and roti, low in salt",
    },
  },
];

/** The rest of what is inside. Water, food pairing and languages have tiles of their own. */
export const FEATURES: { title: string; text: string }[] = [
  { title: "Your kitchen", text: "List the food you have at home, and plans are built around what you can cook." },
  { title: "Health check", text: "Five pregnancy risks scored early, with the reasons, what helps and when to call your doctor." },
  { title: "Exercise", text: "Gentle movement matched to what your health check found, with a video for each." },
  { title: "Cycle and skin", text: "For PCOD and PCOS: periods, weight and skin in one place, and every log feeds the plan." },
  { title: "Consult a doctor", text: "Ask a practitioner to take you on and book a video visit. A person checks every licence first." },
  { title: "Circles", text: "Talk with people going through the same thing: pregnancy, anaemia, PCOS, thyroid, mind and mood." },
  { title: "Price comparison", text: "Everyday things your stage calls for, with sellers' prices side by side." },
  { title: "Reminders", text: "Meals, medicines and visits, in the order they come." },
  { title: "Ask Prakriva", text: "Questions about a food or your plan, answered from your plan, your kitchen and your allergies." },
];

/** A sample week for the kolam row: meals eaten out of five. */
export const SAMPLE_WEEK = [
  { day: "Mon", eaten: 5 },
  { day: "Tue", eaten: 5 },
  { day: "Wed", eaten: 4 },
  { day: "Thu", eaten: 3 },
  { day: "Fri", eaten: 5 },
  { day: "Sat", eaten: 5 },
  { day: "Sun", eaten: 2 },
];

export type RecipeSlot = "rice" | "dal" | "ghee" | "spice" | "veg" | "water" | "end";

/** The recipe as written. A slot is a phrase some stages rewrite. */
export const RECIPE: (string | { slot: RecipeSlot; text: string })[] = [
  "Wash ",
  { slot: "rice", text: "one cup of rice" },
  " and ",
  { slot: "dal", text: "half a cup" },
  " of split moong dal. Warm ",
  { slot: "ghee", text: "one spoon of ghee" },
  " with ",
  { slot: "spice", text: "cumin and turmeric" },
  ". Add ",
  { slot: "veg", text: "whatever vegetables you have" },
  ", then the rice and dal. Pour in ",
  { slot: "water", text: "three cups of water" },
  " and cook until soft. ",
  { slot: "end", text: "" },
];

/**
 * How each stage rewrites it. The reasons follow the app's own guidance: the
 * tips come straight from `LIFE_STAGES`, and PCOS from `pcosInsights.ts`.
 */
export const RECIPE_STAGES: {
  id: string;
  label: string;
  tone: "rose" | "marigold" | "leaf" | "lilac";
  art: LifeStageArt;
  changes: Partial<Record<RecipeSlot, string>>;
  why: string;
  tips: string[];
}[] = [
  {
    id: "pregnancy",
    label: "Pregnancy",
    tone: "rose",
    art: "expecting",
    changes: { dal: "three quarters of a cup", veg: "spinach and carrot", end: "Squeeze lemon over it." },
    why: "Dal and spinach for iron and folate. The lemon helps you take the iron in.",
    tips: LIFE_STAGES.pregnancy.tips.slice(1, 3),
  },
  {
    id: "postpartum",
    label: "After birth",
    tone: "marigold",
    art: "cradle",
    changes: { spice: "cumin, ginger and turmeric", veg: "pumpkin and spinach", water: "five cups of water" },
    why: "Softer and wetter, so it's easy to eat while you recover, with iron from the greens.",
    tips: LIFE_STAGES.postpartum.tips.slice(2),
  },
  {
    id: "pcos",
    label: "PCOS",
    tone: "leaf",
    art: "bloom",
    changes: { rice: "half a cup of millet", dal: "one cup", veg: "beans, peas and cauliflower" },
    why: "Millet and more dal in place of white rice, for fibre and a slower rise in blood sugar.",
    tips: ["Fibre at every meal", "Food quality first, never restriction"],
  },
  {
    id: "menopause",
    label: "Menopause",
    tone: "lilac",
    art: "cycle",
    changes: { veg: "drumstick leaves and pumpkin", end: "Go light on salt, and serve with a bowl of curd." },
    why: "Leaves and curd bring calcium for your bones, and less salt is kinder to blood pressure.",
    tips: [LIFE_STAGES.menopause.tips[0], LIFE_STAGES.menopause.tips[2]],
  },
];

export interface SampleReading {
  /** A measure from `screeningTrends.ts`, which knows its name, unit and healthy range. */
  key: keyof ScreeningInput;
  value: number;
  /** The ends of the drawn scale. */
  scale: [number, number];
}

/**
 * What the health check looks for, each with a sample moderate result. Food and
 * "when to call" follow `backend/disease_detection/recommendations.py`; the
 * exercises come from `exerciseRecommendations.ts` by the same id.
 */
export const RISKS: { id: string; label: string; score: number; readings: SampleReading[]; reasons: string[]; food: string[]; call: string }[] = [
  {
    id: "anaemia",
    label: "Anaemia",
    score: 56,
    readings: [{ key: "hemoglobin", value: 9.8, scale: [6, 15] }],
    reasons: ["Haemoglobin 9.8 g/dL", "History of anaemia"],
    food: ["Leafy greens and lentils for iron", "Lemon or amla with them, so the iron goes in", "Tea and coffee kept away from meals"],
    call: "Ask about an iron supplement, and have your haemoglobin checked again in 4 weeks.",
  },
  {
    id: "gdm",
    label: "Gestational diabetes",
    score: 48,
    readings: [
      { key: "hba1c", value: 5.9, scale: [4, 7] },
      { key: "bmi", value: 27.4, scale: [15, 35] },
    ],
    reasons: ["HbA1c 5.9%", "Family history of diabetes", "BMI 27.4"],
    food: ["Millet, dal and vegetables for slow sugar", "Smaller meals, more often", "Fruit in place of sugary drinks"],
    call: "Ask for a glucose test at your next visit.",
  },
  {
    id: "preeclampsia",
    label: "Preeclampsia",
    score: 52,
    readings: [
      { key: "bp_systolic", value: 142, scale: [90, 180] },
      { key: "bp_diastolic", value: 91, scale: [50, 120] },
    ],
    reasons: ["Blood pressure 142/91", "History of high blood pressure"],
    food: ["Less salt, so go easy on pickle and papad", "Plenty of water through the day", "Fresh food over packets"],
    call: "Call straight away for a bad headache, changes in your sight, sudden swelling or pain high in your belly.",
  },
  {
    id: "thyroid",
    label: "Thyroid",
    score: 45,
    readings: [{ key: "tsh", value: 5.6, scale: [0, 8] }],
    reasons: ["TSH 5.6 mIU/L"],
    food: ["Iodised salt in your cooking", "Milk or curd, if you have dairy", "Fish, if you eat it"],
    call: "Ask for a full thyroid panel, and check again in 2 weeks.",
  },
  {
    id: "pregnancy_risk",
    label: "Pregnancy overall",
    score: 41,
    readings: [
      { key: "hemoglobin", value: 10.6, scale: [6, 15] },
      { key: "bmi", value: 26.2, scale: [15, 35] },
    ],
    reasons: ["Haemoglobin 10.6 g/dL", "Age 36", "BMI 26.2"],
    food: ["Iron and folate from greens and beans", "A full plate at regular times", "Water with every meal"],
    call: "See your doctor more often, and call if your baby moves less than usual.",
  },
];

/** What a PCOS plan does with each sign, as `pcosInsights.ts` reads the logs. */
export const CYCLE_SIGNS: { sign: string; answer: string }[] = [
  { sign: "Long gaps or missed periods", answer: "Slower carbohydrates" },
  { sign: "Heavy or frequent bleeding", answer: "More iron, with vitamin C" },
  { sign: "Weight going up quickly", answer: "A small change in energy, never a crash" },
  { sign: "Little movement", answer: "More protein and fibre" },
];

/** The one outside number on the page, and where it comes from. */
export const ANAEMIA = {
  value: 57,
  source: "National Family Health Survey (NFHS-5), India, 2019 to 2021. Women aged 15 to 49.",
};

/** A sample health check for the practitioner section. Not a real patient. */
export const SAMPLE_CHECK: ConditionRisk[] = [
  { condition: "anaemia", label: "Anaemia", score: 56, risk_level: "moderate", reasons: [], recommendations: [], detector: "sample", details: {} },
  { condition: "pregnancy_risk", label: "Pregnancy risk", score: 22, risk_level: "low", reasons: [], recommendations: [], detector: "sample", details: {} },
  { condition: "gdm", label: "Gestational diabetes", score: 18, risk_level: "low", reasons: [], recommendations: [], detector: "sample", details: {} },
  { condition: "thyroid", label: "Thyroid", score: 11, risk_level: "low", reasons: [], recommendations: [], detector: "sample", details: {} },
  { condition: "preeclampsia", label: "Preeclampsia", score: 9, risk_level: "low", reasons: [], recommendations: [], detector: "sample", details: {} },
];

export const DOCTOR = {
  points: [
    { title: "Requests and visits", text: "Accept the people who ask for you, and keep every appointment in a day, week or month view." },
    { title: "Plan builder", text: "Drag foods into a week and watch energy against their target. Or have a draft made from their constitution, allergies, kitchen and latest check." },
    { title: "Patient analysis", text: "Every health check as one picture of risk, and each measurement over time against its normal range." },
    { title: "Who's keeping up", text: "See how much of each plan was eaten this week, and who's worth a message." },
  ],
};

export const METHOD = [
  {
    title: "Your constitution",
    text: "Your answers about body frame, skin, hair, appetite, the weather you like and your temperament are scored by a trained model into your share of vata, pitta and kapha.",
  },
  {
    title: "Your daily targets",
    text: "Energy starts from the Mifflin-St Jeor equation. The rest follows published guidance for your stage: ACOG in pregnancy, WHO after birth, and NAMS in menopause.",
  },
  {
    title: "Your meals",
    text: "The app fixes the rules first: your constitution, your calorie range and everything you can't eat. Meals are written inside those rules, and any meal that names something you can't eat is dropped, not quietly edited. Your name and email are never sent with it.",
  },
  {
    title: "Your health check",
    text: "Five conditions are scored by models trained for each one, and every score comes with the readings that drove it. It helps a doctor decide. It never replaces one.",
  },
];

/** What is true about your data, set out the way Settings does it. */
export const PRIVACY_FACTS: { label: string; value: string }[] = [
  { label: "Your records", value: "Only you" },
  { label: "Your doctor sees them", value: "Once you ask" },
  { label: "In circles", value: "The name you chose" },
  { label: "Meal drafts", value: "No name or email sent" },
  { label: "Download your data", value: "Any time" },
  { label: "Doctor licences", value: "Checked by a person" },
];

export const QUESTIONS = [
  {
    q: "Is Prakriva a medical service?",
    a: "No. It gives nutrition and wellness guidance. The health check estimates risk to help you and your doctor decide what to do, and it can't diagnose anything. If something feels wrong, call your doctor.",
  },
  {
    q: "Do I need a doctor to use it?",
    a: "Not to start. You can make a day of meals yourself, log your days and run a health check on your own. A full week drafted around your constitution, your kitchen and your latest check comes from a doctor, and you can ask one from Consult a doctor.",
  },
  {
    q: "Who can see my records?",
    a: "Only you, until you ask a doctor for a consultation. That doctor can then see your profile, plan and health checks. People in your circles see the name you chose there and what you write, and nothing else.",
  },
  {
    q: "I have allergies. Can I trust the meals?",
    a: "Your allergies are excluded before a plan is made, and any meal that names one is removed rather than changed. Food pairing will also tell you when two foods are better eaten apart.",
  },
  {
    q: "Which stages of life does it cover?",
    a: "Pregnancy, the months after birth, menopause and everyday wellness. If you manage PCOD or PCOS, cycle, weight and skin logs sit alongside any of these.",
  },
  {
    q: "I'm a practitioner. How do I join?",
    a: "Sign up with your registration details. A person checks your licence, and once you're verified, patients can ask you to take them on.",
  },
];
