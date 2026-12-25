import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MealPanels } from "@/components/patient/MealPanels";
import type { TrackedMeal } from "@/lib/dietPlan";

const meal = (id: string, name: string): TrackedMeal => ({ id, name, type: "breakfast", time: "8:00 AM", calories: 300, protein: 10, carbs: 40, fat: 8, status: "pending" });
const meals = [meal("a", "Moong cheela"), meal("b", "Khichdi")];

const screenIs = (wide: boolean) =>
  vi.stubGlobal("matchMedia", () => ({ matches: wide, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
const show = () => render(<MealPanels meals={meals} nextId="a" onStatus={vi.fn()} onSwap={vi.fn()} onRate={vi.fn()} onRecipe={vi.fn()} />);

afterEach(() => vi.unstubAllGlobals());

describe("MealPanels", () => {
  it("opens the next meal on a wide screen", () => {
    screenIs(true);
    show();
    expect(screen.getByRole("heading", { name: "Moong cheela" })).toBeInTheDocument();
  });

  it("starts shut on a phone, and opens the meal pressed", async () => {
    screenIs(false);
    show();
    expect(screen.queryByRole("button", { name: /Mark as eaten/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Khichdi/ }));
    expect(screen.getByRole("heading", { name: "Khichdi" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Mark as eaten/ })).toBeInTheDocument();
  });
});
