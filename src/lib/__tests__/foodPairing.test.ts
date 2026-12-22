import { describe, expect, it } from "vitest";

import { EVERYDAY_FOODS, plateFoodFromRecipe, readPlate, type PlateFood } from "@/lib/foodPairing";
import type { RecipeWithIngredients } from "@/services/foodoscopeApi";

const plate = (...names: string[]) =>
  names.map((name) => {
    const food = EVERYDAY_FOODS.find((f) => f.name === name);
    if (!food) throw new Error(`No everyday food called ${name}`);
    return food;
  });
const ids = (foods: PlateFood[]) => readPlate(foods).map((f) => f.id);
const food = (over: Partial<PlateFood>): PlateFood => ({ id: "x", name: "Dish", ingredients: [], cooked: false, nutrients: {}, ...over });

describe("readPlate", () => {
  it("keeps fish and milk apart, and names both", () => {
    const finding = readPlate(plate("Fish curry", "Milk")).find((f) => f.id === "fish-milk");
    expect(finding).toMatchObject({ kind: "clashes", source: "ayurveda", foods: ["Fish curry", "Milk"] });
  });

  it("does not mistake coconut milk for dairy", () => {
    expect(ids(plate("Fish curry"))).not.toContain("fish-milk");
    expect(ids(plate("Fish curry"))).not.toContain("milk-sour");
  });

  it("does not mistake bell pepper for black pepper", () => {
    const turmeric = food({ name: "Haldi", ingredients: ["Turmeric"] });
    expect(ids([turmeric, food({ ingredients: ["Red bell pepper"] })])).not.toContain("turmeric-pepper");
    expect(ids([turmeric, food({ ingredients: ["Black pepper"] })])).toContain("turmeric-pepper");
  });

  it("pairs iron with vitamin C", () => {
    expect(readPlate(plate("Rajma", "Orange")).find((f) => f.id === "iron-vitamin-c")?.foods).toEqual(["Rajma", "Orange"]);
  });

  it("draws the line only between foods that act on each other", () => {
    const sour = readPlate(plate("Milk", "Rajma", "Orange")).find((f) => f.id === "milk-sour");
    expect(sour?.pairs).toEqual([["Milk", "Rajma"], ["Milk", "Orange"]]);
  });

  it("only minds honey once it is heated", () => {
    expect(ids(plate("Honey"))).not.toContain("honey-heat");
    expect(ids([food({ ingredients: ["Honey"], cooked: true })])).toContain("honey-heat");
  });

  it("puts clashes before helps", () => {
    const kinds = readPlate(plate("Milk", "Orange", "Rajma")).map((f) => f.kind);
    expect(kinds).toContain("clashes");
    expect(kinds).toContain("helps");
    expect(kinds.lastIndexOf("clashes")).toBeLessThan(kinds.indexOf("helps"));
  });

  it("has nothing to say about an empty plate", () => {
    expect(readPlate([])).toEqual([]);
  });
});

describe("plateFoodFromRecipe", () => {
  it("reads FoodOScope's columns and survives missing ones", () => {
    const result = plateFoodFromRecipe({
      recipe: { Recipe_id: "12", Recipe_title: "Lemon rice", Processes: "boil||stir", "Protein (g)": "5.5" },
      ingredients: [{ ingredient: "Lemon" }, { ingredient: "" }],
    } as unknown as RecipeWithIngredients);
    expect(result).toMatchObject({ id: "12", name: "Lemon rice", ingredients: ["Lemon"], cooked: true });
    expect(result.nutrients).toMatchObject({ protein: 5.5, iron: 0 });
  });
});
