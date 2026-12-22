// Everything the landing page says, in one place. Each picture is a capture of
// the real app (public/landing/), and each claim is something the app does
// today: check README.md before adding one.

export interface Picture {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const shot = (name: string, alt: string, width: number, height: number): Picture => ({
  src: `/landing/${name}.webp`,
  alt,
  width,
  height,
});


export type Tone = "white" | "rose" | "lilac" | "leaf" | "marigold";

export interface Step {
  title: string;
  text: string;
  tone: Tone;
  picture: Picture;
}

export const STEPS: Step[] = [
  {
    title: "Tell it about yourself once",
    text: "Six short steps: your age and height, how you eat, what you're allergic to, and the questions that work out your constitution. Your answers save as you go.",
    tone: "lilac",
    picture: shot("step-know", "The first step of the questionnaire, asking for name, date of birth, gender and where you live", 739, 1600),
  },
  {
    title: "Get a week of meals made for you",
    text: "Five meals a day, picked for your constitution and your stage of life, with your allergies left out. Your doctor can make it, or you can make one yourself.",
    tone: "rose",
    picture: shot("step-plan", "My plan, with the day's five meals laid out as flowers along a stem and energy and protein so far", 739, 1600),
  },
  {
    title: "Keep the day in a few taps",
    text: "Mark each meal as eaten, then fill three petals for water, sleep and movement. A minute a day is enough.",
    tone: "leaf",
    picture: shot("step-log", "The lifestyle screen with three petals for water, sleep and movement, and a water tile below", 739, 1600),
  },
  {
    title: "Check in during pregnancy",
    text: "A short health check scores your risk for five conditions, says what drove each score and what to do next, including when to call your doctor.",
    tone: "marigold",
    picture: shot("step-check", "A health check result: moderate risk overall, anaemia at 56 percent with the reasons and what helps", 739, 1600),
  },
  {
    title: "Your doctor keeps it right",
    text: "Once you ask a doctor to take you on, they see your plan, your logs and your checks in one place, and change the plan when something moves.",
    tone: "white",
    picture: shot("step-doctor", "The doctor's patient analysis, showing each risk as a petal of one flower", 739, 1600),
  },
];

export interface Feature {
  title: string;
  text: string;
  tone: Tone;
  /** Columns at the widest layout, out of 12. */
  span: 4 | 5 | 6 | 7 | 8;
  /** Half the row on a tablet. */
  half?: boolean;
  picture?: Picture;
}

export const FEATURES: Feature[] = [
  {
    title: "Food pairing",
    text: "Put foods on a plate and see whether Ayurveda counts them as a good pair, why, and what to do instead.",
    tone: "rose",
    span: 7,
    picture: shot("tile-pair", "Milk and fish curry on the plate, marked better apart", 1600, 610),
  },
  {
    title: "Cycle and skin",
    text: "For PCOD and PCOS: periods, weight and skin in one place, and every log feeds the plan.",
    tone: "white",
    span: 5,
    picture: shot("tile-cycle", "Four cycles drawn as bars against a 35 day line, with the average below", 1504, 802),
  },
  {
    title: "Consult a doctor",
    text: "Ask a practitioner to take you on and book a video visit. A person checks every doctor's licence before they can accept anyone.",
    tone: "leaf",
    span: 8,
    picture: shot("tile-consult", "Dr. Rajesh Kumar looks after you, with the next video visit today at 10:30", 1600, 401),
  },
  {
    title: "Reminders",
    text: "Meals, medicines and visits, in the order they come.",
    tone: "lilac",
    span: 4,
    picture: shot("tile-upnext", "Up next at 8:00: moong dal cheela with mint chutney", 928, 418),
  },
  {
    title: "Sleep, water and movement",
    text: "One tap each. The week shows as bars, so a bad night stands out.",
    tone: "rose",
    span: 4,
    half: true,
    picture: shot("tile-sleep", "Last night's sleep with how it went and a week of sleep bars", 928, 846),
  },
  {
    title: "Weight",
    text: "In pregnancy, gaining is expected. The app follows it without ever cutting your calories for it.",
    tone: "lilac",
    span: 4,
    half: true,
    picture: shot("tile-weight", "Weight trending up to 58 kilograms, with a note that gaining is expected now", 736, 802),
  },
];

/** The circles a patient can join, as the app names them. */
export const CIRCLES = ["Pregnancy", "Iron and anaemia", "PCOS and PCOD", "Thyroid", "Mind and mood", "Women's wellness"];

/** The four things Prakriva does, one colour each, right under the hero. */
export const SUMMARY: { title: string; text: string; tone: Exclude<Tone, "white"> }[] = [
  { title: "Plans your meals", text: "Five a day, picked for your constitution and your stage of life, with your allergies left out.", tone: "rose" },
  { title: "Sets your targets", text: "Energy and protein for where you are now, and they move when you do.", tone: "marigold" },
  { title: "Follows your body", text: "Water, sleep, movement, cycles, weight and skin, each logged in a tap.", tone: "lilac" },
  { title: "Keeps your doctor in step", text: "Once you ask, they see your plan and logs in one place, and adjust the plan.", tone: "leaf" },
];

/** The sample day the flower on the landing page is drawn from. */
export const SAMPLE_DAY = [
  { name: "Moong dal cheela", when: "Breakfast, 8:00" },
  { name: "Tulsi tea and soaked almonds", when: "Mid-morning, 10:30" },
  { name: "Khichdi with ghee", when: "Lunch, 12:30" },
  { name: "Roasted makhana", when: "Afternoon, 4:00" },
  { name: "Palak dal with jeera rice", when: "Dinner, 7:30" },
];

export const DOCTOR = {
  dashboard: shot("doc-dash", "The practitioner dashboard: the next visit, a request waiting for an answer, plans followed and patients this week", 1600, 1000),
  bloom: shot("doc-bloom", "Patient analysis for a pregnant patient: anaemia needs a follow-up, six risks drawn as one flower, and anaemia opened beside it with its trend, reasons and next steps", 1600, 658),
  week: shot("doc-week", "A shared seven-day plan, one flower a day with its energy", 1504, 578),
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
