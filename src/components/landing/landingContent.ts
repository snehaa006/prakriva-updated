// Everything the landing page says, in one place. Each claim is something the
// app does today (check README.md before adding one), and each number from
// outside the app names its source.

import type { TrackedMeal } from "@/lib/dietPlan";
import type { ConditionRisk } from "@/types/diseaseDetection";

/** How it works, in order. */
export const STEPS: { title: string; text: string }[] = [
  {
    title: "Tell it about yourself once",
    text: "Six short steps: your age and height, how you eat, what you're allergic to, and the questions that work out your constitution. Your answers save as you go.",
  },
  {
    title: "Get a week of meals made for you",
    text: "Five meals a day, picked for your constitution and your stage of life, with your allergies left out. Your doctor can make it, or you can make one yourself.",
  },
  {
    title: "Keep the day in a few taps",
    text: "Mark each meal as eaten, and log water, sleep and movement with a tap each. A minute a day is enough.",
  },
  {
    title: "Your doctor keeps it right",
    text: "Once you ask a doctor to take you on, they see your plan, your logs and your checks in one place, and change the plan when something moves.",
  },
];

/** Everything else inside the app. */
export const FEATURES: { title: string; text: string }[] = [
  { title: "Food pairing", text: "Put foods on a plate and see whether Ayurveda counts them as a good pair, why, and what to do instead." },
  { title: "Health check", text: "In pregnancy, a short check scores your risk for the conditions worth catching early, says what drove each score and when to call your doctor." },
  { title: "Cycle and skin", text: "For PCOD and PCOS: periods, weight and skin in one place, and every log feeds the plan." },
  { title: "Consult a doctor", text: "Ask a practitioner to take you on and book a video visit. A person checks every doctor's licence before they can accept anyone." },
  { title: "Sleep, water and movement", text: "One tap each. The week shows as bars, so a bad night stands out." },
  { title: "Weight", text: "In pregnancy, gaining is expected. The app follows it without ever cutting your calories for it." },
  { title: "Reminders", text: "Meals, medicines and visits, in the order they come." },
  { title: "Ask Prakriva", text: "Questions about your plan or a food, answered from your plan, your kitchen and your allergies." },
  { title: "Your language", text: "The app speaks English, Hindi, Marathi, Tamil, Telugu, Bengali and more." },
];

/** The circles a patient can join, as the app names them. */
export const CIRCLES = ["Pregnancy", "Iron and anaemia", "PCOS and PCOD", "Thyroid", "Mind and mood", "Women's wellness"];

/** The sample day in the hero: the app's own Today, with nothing saved. */
export const SAMPLE_DAY: TrackedMeal[] = [
  { id: "breakfast", name: "Moong dal cheela with mint chutney", type: "breakfast", time: "8:00 AM", calories: 320, protein: 16, carbs: 38, fat: 10, status: "eaten" },
  { id: "mid-morning", name: "Tulsi tea with soaked almonds", type: "snack", time: "10:30 AM", calories: 150, protein: 5, carbs: 8, fat: 11, status: "eaten" },
  { id: "lunch", name: "Khichdi with ghee and steamed vegetables", type: "lunch", time: "12:30 PM", calories: 480, protein: 18, carbs: 70, fat: 13, status: "pending" },
  { id: "afternoon", name: "Roasted makhana", type: "snack", time: "4:00 PM", calories: 140, protein: 5, carbs: 20, fat: 4, status: "pending" },
  { id: "dinner", name: "Palak dal with jeera rice", type: "dinner", time: "7:30 PM", calories: 420, protein: 17, carbs: 62, fat: 10, status: "pending" },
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

/** Shown as settings chips: what is true about your data, set the way the app sets it. */
export const PRIVACY_FACTS: { label: string; value: string }[] = [
  { label: "Your records", value: "Only you" },
  { label: "Your doctor sees them", value: "Once you ask" },
  { label: "In circles", value: "The name you chose" },
  { label: "Meal drafts", value: "No name or email sent" },
  { label: "Download your data", value: "Any time" },
  { label: "Doctor licences", value: "Checked by a person" },
  { label: "Reminders", value: "You choose" },
];

export const QUESTIONS = [
  {
    q: "Is Prakriva a medical service?",
    a: "No. It gives nutrition and wellness guidance. The health check estimates risk to help you and your doctor decide what to do, and it can't diagnose anything. If something feels wrong, call your doctor.",
  },
  {
    q: "Do I need a doctor to use it?",
    a: "No. You can make a plan yourself from My plan, and log your days from the start. When you want a doctor, ask one from Consult a doctor, and they can change your plan from then on.",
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
