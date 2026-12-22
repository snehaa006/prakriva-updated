// Which foods sit well together on one plate, and which don't.
//
// Two traditions answer that here and each finding says which one is speaking:
// Ayurveda's viruddha ahara (foods that work against each other) and nutrition
// science (nutrients that help or crowd each other out). A finding names the
// foods it is about, so the page can draw the line between them.

import type { RecipeWithIngredients } from "@/services/foodoscopeApi";

export interface Nutrients {
  protein: number;
  carbs: number;
  fat: number;
  saturatedFat: number;
  fibre: number;
  iron: number;
  calcium: number;
  magnesium: number;
  sodium: number;
  vitaminA: number;
  vitaminC: number;
  vitaminD: number;
  vitaminE: number;
}

export interface PlateFood {
  id: string;
  name: string;
  ingredients: string[];
  /** Whether making it involves heat. */
  cooked: boolean;
  nutrients: Partial<Nutrients>;
}

export interface Finding {
  id: string;
  source: "ayurveda" | "nutrition";
  kind: "helps" | "clashes";
  title: string;
  why: string;
  /** What to do about it; only for a clash. */
  instead?: string;
  /** Names of the foods involved, in plate order. */
  foods: string[];
  /** Which of them act on each other. */
  pairs: [string, string][];
}

export const MAX_FOODS = 5;

const DAIRY = /\b(milk|cream|yogh?urt|curd|cheese|paneer|dairy|buttermilk|lassi)\b/i;
const MILK = /\bmilk\b/i;
/** Plant milks and peanut butter's cousins are not dairy. */
const PLANT_MILK = /\b(coconut|almond|soy|soya|oat|rice|cashew)\s+(milk|cream|yogh?urt)\b/i;
const SOUR = /\b(lemons?|limes?|oranges?|citrus|vinegar|tamarind|tomato(es)?)\b/i;
const HONEY = /\bhoney\b/i;
const FISH = /\b(fish|salmon|tuna|cod|seafood|prawns?|shrimps?|mackerel|sardines?)\b/i;
const FRUIT = /\b(bananas?|apples?|mango(es)?|oranges?|\w*berr(y|ies)|papayas?|fruits?|guavas?)\b/i;
const TURMERIC = /\bturmeric\b/i;
const PEPPER = /\b(black pepper|peppercorns?|piperine|pepper)\b/i;
/** Capsicum carries no piperine. */
const CAPSICUM = /\b(bell|red|green|yellow|sweet|chill?i|cayenne)\s+peppers?\b/i;
const FERMENTED = /\b(yogh?urt|curd|kefir|kimchi|sauerkraut|miso|buttermilk|idli|dosa)\b/i;

const has = (food: PlateFood, pattern: RegExp, except?: RegExp) =>
  food.ingredients.some((ingredient) => pattern.test(ingredient) && !except?.test(ingredient));
const names = (foods: PlateFood[]) => foods.map((food) => food.name);
const n = (food: PlateFood, key: keyof Nutrients) => food.nutrients[key] ?? 0;
const total = (foods: PlateFood[], key: keyof Nutrients) => foods.reduce((sum, food) => sum + n(food, key), 0);
const withMost = (foods: PlateFood[], key: keyof Nutrients) =>
  foods.filter((food) => n(food, key) > 0 && n(food, key) >= total(foods, key) / foods.length);

/** The two sides of a rule. It applies when neither is empty. */
type Sides = [PlateFood[], PlateFood[]];
const both = (foods: PlateFood[], a: (food: PlateFood) => boolean, b: (food: PlateFood) => boolean): Sides => [
  foods.filter(a),
  foods.filter(b),
];
/** A rule about a group as a whole, where everything in it counts together. */
const among = (foods: PlateFood[]): Sides => [foods, foods];
const NONE: Sides = [[], []];

type Rule = Omit<Finding, "foods" | "pairs"> & { on: (foods: PlateFood[]) => Sides };

const RULES: Rule[] = [
  {
    id: "milk-sour",
    source: "ayurveda",
    kind: "clashes",
    title: "Dairy with something sour",
    why: "Acid curdles milk. Ayurveda counts the two as working against each other and hard to digest.",
    instead: "Leave about two hours between them.",
    on: (foods) => both(foods, (f) => has(f, DAIRY, PLANT_MILK), (f) => has(f, SOUR)),
  },
  {
    id: "milk-salt",
    source: "ayurveda",
    kind: "clashes",
    title: "Milk with a very salty dish",
    why: "Ayurveda keeps milk away from salt, and the dish is high in sodium on its own.",
    instead: "Drink the milk later, on its own.",
    on: (foods) => both(foods, (f) => has(f, MILK, PLANT_MILK), (f) => n(f, "sodium") > 400),
  },
  {
    id: "fish-milk",
    source: "ayurveda",
    kind: "clashes",
    title: "Fish with milk",
    why: "One of the classic pairs Ayurveda keeps apart: fish is warming, milk is cooling.",
    instead: "Have the milk at another meal.",
    on: (foods) => both(foods, (f) => has(f, FISH), (f) => has(f, MILK, PLANT_MILK)),
  },
  {
    id: "honey-heat",
    source: "ayurveda",
    kind: "clashes",
    title: "Honey that has been heated",
    why: "Ayurveda asks for honey raw. Heating also breaks down its enzymes.",
    instead: "Stir it in once the dish is warm, not hot.",
    on: (foods) => among(foods.filter((f) => f.cooked && has(f, HONEY))),
  },
  {
    id: "heavy-fruit",
    source: "ayurveda",
    kind: "clashes",
    title: "Fruit with a heavy dish",
    why: "Fruit digests quickly and rich food slowly, so Ayurveda has fruit on its own.",
    instead: "Keep the fruit for a snack between meals.",
    on: (foods) => both(foods, (f) => n(f, "fat") > 30 || n(f, "protein") > 35, (f) => has(f, FRUIT)),
  },
  {
    id: "too-much",
    source: "ayurveda",
    kind: "clashes",
    title: "A lot for one sitting",
    why: "The protein and the carbohydrate are both high, which makes a slow, heavy meal.",
    instead: "Take smaller helpings, or save one dish for later.",
    on: (foods) => (total(foods, "protein") > 50 && total(foods, "carbs") > 100 ? among(foods) : NONE),
  },
  {
    id: "saturated-fat",
    source: "nutrition",
    kind: "clashes",
    title: "High in saturated fat",
    why: "Together these come to more than most people are advised to have in a whole day.",
    instead: "Swap one for something steamed or grilled.",
    on: (foods) => (total(foods, "saturatedFat") > 20 ? among(withMost(foods, "saturatedFat")) : NONE),
  },
  {
    id: "sodium",
    source: "nutrition",
    kind: "clashes",
    title: "High in salt",
    why: "That is most of a day's sodium in one meal, which matters if your blood pressure is up.",
    instead: "Skip added salt, pickle and papad with this one.",
    on: (foods) => (total(foods, "sodium") > 1500 ? among(withMost(foods, "sodium")) : NONE),
  },
  {
    id: "iron-vitamin-c",
    source: "nutrition",
    kind: "helps",
    title: "Iron with vitamin C",
    why: "Vitamin C turns the iron in plants into a form your body takes up far more easily.",
    on: (foods) => both(foods, (f) => n(f, "iron") > 2, (f) => n(f, "vitaminC") > 15),
  },
  {
    id: "turmeric-pepper",
    source: "nutrition",
    kind: "helps",
    title: "Turmeric with black pepper",
    why: "Piperine in the pepper helps your body absorb the curcumin in turmeric.",
    on: (foods) => both(foods, (f) => has(f, TURMERIC), (f) => has(f, PEPPER, CAPSICUM)),
  },
  {
    id: "fat-vitamins",
    source: "nutrition",
    kind: "helps",
    title: "A little fat with your vitamins",
    why: "Vitamins A, D and E only get in when there is some fat in the same meal.",
    on: (foods) =>
      both(
        foods,
        (f) => n(f, "fat") > 8,
        (f) => n(f, "vitaminA") > 100 || n(f, "vitaminE") > 2 || n(f, "vitaminD") > 50,
      ),
  },
  {
    id: "vitamins-c-e",
    source: "nutrition",
    kind: "helps",
    title: "Vitamins C and E",
    why: "Vitamin C renews vitamin E after it has done its work, so each lasts longer.",
    on: (foods) => both(foods, (f) => n(f, "vitaminC") > 20, (f) => n(f, "vitaminE") > 2),
  },
  {
    id: "fermented-fibre",
    source: "nutrition",
    kind: "helps",
    title: "Something fermented with fibre",
    why: "The fibre feeds the helpful bacteria that come with fermented food.",
    on: (foods) => (total(foods, "fibre") > 8 ? both(foods, (f) => has(f, FERMENTED), (f) => n(f, "fibre") > 2) : NONE),
  },
  {
    id: "fibre",
    source: "nutrition",
    kind: "helps",
    title: "Plenty of fibre",
    why: "Around half of what a day needs, which keeps digestion moving and you full for longer.",
    on: (foods) => (total(foods, "fibre") > 15 ? among(withMost(foods, "fibre")) : NONE),
  },
  {
    id: "calcium-magnesium",
    source: "nutrition",
    kind: "helps",
    title: "Calcium with magnesium",
    why: "Bones and muscles use the two together, and this plate has a good amount of both.",
    on: (foods) =>
      total(foods, "calcium") > 300 && total(foods, "magnesium") > 100
        ? both(foods, (f) => withMost(foods, "calcium").includes(f), (f) => withMost(foods, "magnesium").includes(f))
        : NONE,
  },
];

/** Everything worth saying about a plate, clashes first. */
export const readPlate = (foods: PlateFood[]): Finding[] =>
  RULES.flatMap(({ on, ...finding }) => {
    const [a, b] = on(foods);
    if (a.length === 0 || b.length === 0) return [];
    const pairs = foods.flatMap((x, i) =>
      foods
        .slice(i + 1)
        .filter((y) => (a.includes(x) && b.includes(y)) || (b.includes(x) && a.includes(y)))
        .map((y): [string, string] => [x.name, y.name]),
    );
    return [{ ...finding, foods: names(foods.filter((f) => a.includes(f) || b.includes(f))), pairs }];
  }).sort((a, b) => Number(a.kind === "helps") - Number(b.kind === "helps"));

const num = (value: unknown): number => {
  const parsed = parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

/** A FoodOScope recipe as something that can go on the plate. */
export const plateFoodFromRecipe = ({ recipe, ingredients }: RecipeWithIngredients): PlateFood => {
  const raw = recipe as unknown as Record<string, unknown>;
  return {
    id: String(recipe.Recipe_id),
    name: recipe.Recipe_title,
    ingredients: ingredients.map((item) => item.ingredient).filter(Boolean),
    cooked: /heat|cook|bake|boil|fry|roast|simmer/i.test(recipe.Processes ?? ""),
    nutrients: {
      protein: num(raw["Protein (g)"]),
      carbs: num(raw["Carbohydrate, by difference (g)"]),
      fat: num(raw["Total lipid (fat) (g)"]),
      saturatedFat: num(raw["Fatty acids, total saturated (g)"]),
      fibre: num(raw["Fiber, total dietary (g)"]),
      iron: num(raw["Iron, Fe (mg)"]),
      calcium: num(raw["Calcium, Ca (mg)"]),
      magnesium: num(raw["Magnesium, Mg (mg)"]),
      sodium: num(raw["Sodium, Na (mg)"]),
      // FoodOScope labels this column "(g)"; the values are micrograms.
      vitaminA: num(raw["Vitamin A, RAE (g)"]),
      vitaminC: num(raw["Vitamin C, total ascorbic acid (mg)"]),
      vitaminD: num(raw["Vitamin D (IU)"]),
      vitaminE: num(raw["Vitamin E (alpha-tocopherol) (mg)"]),
    },
  };
};

const everyday = (
  name: string,
  ingredients: string,
  nutrients: Partial<Nutrients> = {},
  cooked = false,
): PlateFood => ({ id: `everyday-${name.toLowerCase().replace(/\W+/g, "-")}`, name, ingredients: ingredients.split(", "), cooked, nutrients });

/**
 * Things people actually eat together, ready to tap without searching. The
 * nutrients are rounded figures for one ordinary helping, close enough to
 * decide which rules apply and not meant for counting.
 */
export const EVERYDAY_FOODS: PlateFood[] = [
  everyday("Milk", "Milk", { protein: 8, carbs: 12, fat: 8, saturatedFat: 5, calcium: 290, magnesium: 25, sodium: 100, vitaminA: 110, vitaminD: 100 }),
  everyday("Curd", "Curd", { protein: 6, carbs: 8, fat: 5, saturatedFat: 3, calcium: 200, magnesium: 20, sodium: 70 }),
  everyday("Paneer", "Paneer", { protein: 14, carbs: 3, fat: 16, saturatedFat: 10, calcium: 350, magnesium: 18, sodium: 20, vitaminA: 120 }),
  everyday("Ghee", "Ghee", { fat: 14, saturatedFat: 9, vitaminA: 110 }),
  everyday("Dal", "Toor dal, Turmeric, Cumin, Ghee", { protein: 11, carbs: 28, fat: 5, saturatedFat: 2, fibre: 8, iron: 2.6, magnesium: 60, sodium: 320 }, true),
  everyday("Rajma", "Kidney beans, Onion, Tomato, Turmeric", { protein: 13, carbs: 36, fat: 6, fibre: 11, iron: 4, magnesium: 70, sodium: 380 }, true),
  everyday("Rice", "Rice", { protein: 4, carbs: 45, fibre: 0.6, iron: 0.3, magnesium: 18 }, true),
  everyday("Roti", "Wheat flour", { protein: 6, carbs: 36, fat: 1, fibre: 5, iron: 2, magnesium: 45 }, true),
  everyday("Idli and sambar", "Rice, Urad dal, Idli, Tamarind, Toor dal", { protein: 10, carbs: 48, fat: 3, fibre: 6, iron: 2, magnesium: 50, sodium: 620 }, true),
  everyday("Palak sabzi", "Spinach, Garlic, Turmeric", { protein: 5, carbs: 8, fat: 6, fibre: 4, iron: 4.5, calcium: 180, magnesium: 120, vitaminA: 480, vitaminC: 14, vitaminE: 3, sodium: 260 }, true),
  everyday("Carrot salad", "Carrot, Coriander", { carbs: 10, fibre: 3, vitaminA: 830, vitaminC: 6 }),
  everyday("Lemon", "Lemon", { vitaminC: 22 }),
  everyday("Orange", "Orange", { carbs: 15, fibre: 3, vitaminC: 70 }),
  everyday("Banana", "Banana", { carbs: 27, fibre: 3, magnesium: 32, vitaminC: 10 }),
  everyday("Mango", "Mango", { carbs: 25, fibre: 3, vitaminA: 90, vitaminC: 60 }),
  everyday("Fish curry", "Fish, Turmeric, Tamarind, Coconut milk", { protein: 26, carbs: 8, fat: 15, saturatedFat: 8, iron: 1.5, sodium: 560, vitaminD: 200 }, true),
  everyday("Chicken curry", "Chicken, Onion, Tomato, Turmeric, Black pepper", { protein: 30, carbs: 8, fat: 18, saturatedFat: 5, iron: 1.8, sodium: 620 }, true),
  everyday("Almonds", "Almonds", { protein: 6, carbs: 6, fat: 14, saturatedFat: 1, fibre: 3.5, calcium: 76, magnesium: 77, vitaminE: 7 }),
  everyday("Honey", "Honey", { carbs: 17 }),
  everyday("Black pepper", "Black pepper"),
];
