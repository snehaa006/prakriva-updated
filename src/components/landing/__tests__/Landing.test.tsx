import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ForPractitioners } from "@/components/landing/ForPractitioners";
import { ANAEMIA, APPETITES, AVOIDS, CYCLE_SIGNS, DEMO_PLANS, DOCTOR, FEATURES, METHOD, PRIVACY_FACTS, QUESTIONS, RECIPE_STAGES, RISKS, LOOKS_AFTER, STEPS } from "@/components/landing/landingContent";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { InsideApp } from "@/components/landing/InsideApp";
import { HeroKolam } from "@/components/landing/HeroKolam";
import { OneRecipe } from "@/components/landing/OneRecipe";
import { RiskCheck } from "@/components/landing/RiskCheck";
import { planExercises, planForCondition } from "@/lib/exerciseRecommendations";
import { MEASURES } from "@/lib/screeningTrends";
import { I18nProvider } from "@/context/I18nContext";
import Landing from "@/pages/Landing";

const copy = [
  ...STEPS.flatMap((s) => [s.title, s.text]),
  ...FEATURES.flatMap((f) => [f.title, f.text]),
  ...DOCTOR.points.flatMap((p) => [p.title, p.text]),
  ...METHOD.flatMap((m) => [m.title, m.text]),
  ...PRIVACY_FACTS.flatMap((f) => [f.label, f.value]),
  ...QUESTIONS.flatMap((q) => [q.q, q.a]),
  ...LOOKS_AFTER.flatMap((w) => [w.label, w.title, w.text]),
  ...RISKS.flatMap((r) => [r.label, r.call, ...r.reasons, ...r.food]),
  ...CYCLE_SIGNS.flatMap((s) => [s.sign, s.answer]),
  ...APPETITES.flatMap((a) => [a.label, a.why]),
  ...DEMO_PLANS.flatMap((p) => [p.label, p.why, ...Object.values(p.doctor), ...p.meals.flatMap((m) => [m.name, ...Object.values(m.without ?? {})])]),
  ...RECIPE_STAGES.flatMap((s) => [s.why, ...s.tips, ...Object.values(s.changes)]),
  ANAEMIA.source,
];

describe("landing content", () => {
  it("names a source for the one outside number", () => {
    expect(ANAEMIA.source).toMatch(/NFHS-5/);
  });

  it("keeps to the house style for copy", () => {
    for (const line of copy) {
      expect(line).not.toMatch(/[—·→]/);
      expect(line).not.toMatch(/\b(she|her|hers)\b/i);
    }
  });
});

describe("Landing", () => {
  it("renders every section and its way in", () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <Landing />
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Meals made for your body. Health risks spotted early.");
    for (const id of ["risks", "stages", "inside", "how", "practitioners", "sources", "privacy", "questions"]) expect(document.getElementById(id)).not.toBeNull();
    expect(screen.getByText(/^Prakriva plans Ayurvedic meals with your doctor/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See how it works" })).toHaveAttribute("href", "#how");
  });
});

const inRouter = (node: React.ReactNode) => render(<MemoryRouter>{node}</MemoryRouter>);

describe("HowItWorks", () => {
  it("names every step, in order", () => {
    render(<HowItWorks />);
    for (const [i, step] of STEPS.entries()) {
      expect(screen.getByRole("heading", { level: 3, name: step.title })).toBeInTheDocument();
      expect(document.querySelector(`a[href="#step-${i + 1}"]`)).toHaveTextContent(step.title);
      expect(document.getElementById(`step-${i + 1}`)).toHaveTextContent(step.title);
    }
  });

  it("carries the answers into the plan, and the doctor's change after them", () => {
    render(<HowItWorks />);
    const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    for (const plan of DEMO_PLANS) {
      press(plan.label);
      for (const { id, label } of AVOIDS) {
        press(label);
        for (const meal of plan.meals) expect(screen.getAllByText(meal.without?.[id] ?? meal.name).length).toBeGreaterThan(0);
      }
      press("Let the doctor change dinner");
      // In the day, and in the doctor's own panel.
      expect(screen.getAllByText(plan.doctor.dinner)).toHaveLength(2);
      expect(screen.getByText(plan.doctor.after)).toBeInTheDocument();
      press("Put dinner back");
    }
  });

  it("never leaves milk or nuts in a day that avoids them", () => {
    const holds = { milk: /milk|paneer|curd|ghee|yog/i, nuts: /almond|walnut|cashew|\bnuts?\b/i };
    for (const plan of DEMO_PLANS)
      for (const id of ["milk", "nuts"] as const)
        for (const name of [...plan.meals.map((m) => m.without?.[id] ?? m.name), plan.doctor.dinner]) expect(name).not.toMatch(holds[id]);
  });

  describe("as its panels scroll past", () => {
    let arrive: (step: number) => void;
    beforeEach(() => {
      vi.useFakeTimers();
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          items: Element[] = [];
          constructor(report: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
            arrive = (step) => act(() => report([{ isIntersecting: true, target: this.items[step - 1] }]));
          }
          observe(item: Element) {
            this.items.push(item);
          }
          disconnect() {}
        },
      );
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });
    const wait = () => act(() => void vi.advanceTimersByTime(3000));

    it("marks the step on screen and shows what the last two do", () => {
      render(<HowItWorks />);
      arrive(3);
      wait();
      expect(document.querySelector('[aria-current="step"]')).toHaveTextContent(STEPS[2].title);
      expect(screen.getAllByRole("button", { name: /meal$/, pressed: true })).toHaveLength(3);
      arrive(4);
      wait();
      expect(screen.getByText("Changed by your doctor")).toBeInTheDocument();
    });

    it("leaves the sample alone once the visitor has taken over", () => {
      render(<HowItWorks />);
      arrive(3);
      fireEvent.click(screen.getByRole("button", { name: "7:30 pm meal" }));
      arrive(4);
      wait();
      expect(screen.getAllByRole("button", { name: /meal$/, pressed: true })).toHaveLength(5);
      expect(screen.queryByText("Changed by your doctor")).toBeNull();
    });
  });
});

describe("RiskCheck", () => {
  it("follows each risk from its reading to the food, movement and call", () => {
    render(<RiskCheck />);
    for (const risk of RISKS) {
      fireEvent.click(screen.getByRole("button", { name: risk.label }));
      expect(screen.getByRole("img", { name: new RegExp(`${risk.score} out of 100`) })).toBeInTheDocument();
      for (const text of [...risk.reasons, ...risk.food, risk.call]) expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.getByText(planExercises(planForCondition(risk.id)!, true)[0].name)).toBeInTheDocument();
    }
  });

  it("shows samples the app itself would call moderate, on a measure it knows", () => {
    for (const risk of RISKS) {
      expect(risk.score).toBeGreaterThanOrEqual(30);
      expect(risk.score).toBeLessThan(60);
      for (const reading of risk.readings) {
        expect(MEASURES.some((m) => m.key === reading.key), reading.key).toBe(true);
        expect(reading.value).toBeGreaterThan(reading.scale[0]);
        expect(reading.value).toBeLessThan(reading.scale[1]);
      }
    }
  });

  it("says plainly that it can't diagnose or promise prevention", () => {
    render(<RiskCheck />);
    expect(screen.getByText(/can't diagnose a condition or promise to prevent one/)).toBeInTheDocument();
  });
});

describe("HeroKolam", () => {
  it("explains each loop of the kolam in the paragraph's place", () => {
    inRouter(<HeroKolam />);
    for (const word of LOOKS_AFTER) {
      const button = screen.getByRole("button", { name: word.title });
      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("status")).toHaveTextContent(word.text);
      fireEvent.click(button);
      expect(screen.getByRole("status")).toHaveTextContent(/^Prakriva plans Ayurvedic meals/);
    }
  });
});

describe("ForPractitioners", () => {
  it("shows the chosen condition's score", async () => {
    inRouter(<ForPractitioners />);
    expect(screen.getByRole("img", { name: /Anaemia: 56 out of 100/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Thyroid/ }));
    expect(screen.getByRole("img", { name: /Thyroid: 11 out of 100/ })).toBeInTheDocument();
  });
});

describe("OneRecipe", () => {
  it("rewrites the recipe for the chosen stage and says why", async () => {
    render(<OneRecipe />);
    for (const stage of RECIPE_STAGES) {
      await userEvent.click(screen.getByRole("button", { name: stage.label }));
      expect(screen.getByRole("button", { name: stage.label })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByText(stage.why)).toBeInTheDocument();
      for (const text of Object.values(stage.changes)) expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});

describe("InsideApp", () => {
  it("fills and empties the sample water glasses", async () => {
    render(<InsideApp />);
    const glasses = () => screen.getAllByRole("button", { name: /glass/, pressed: true }).length;
    expect(glasses()).toBe(3);
    await userEvent.click(screen.getByRole("button", { name: "6 glasses" }));
    expect(glasses()).toBe(6);
    await userEvent.click(screen.getByRole("button", { name: "6 glasses" }));
    expect(glasses()).toBe(5);
  });
});

describe("SiteFooter", () => {
  it("links only to sections the page has and ways in that exist", () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <Landing />
        </MemoryRouter>
      </I18nProvider>,
    );
    const hrefs = [...screen.getByRole("contentinfo").querySelectorAll("a")].map((a) => a.getAttribute("href")!);
    expect(hrefs.length).toBeGreaterThan(8);
    for (const href of hrefs) {
      if (href.startsWith("/#")) expect(document.getElementById(href.slice(2)), href).not.toBeNull();
      else expect(href).toMatch(/^\/auth\/(patient|doctor)(\?mode=signup)?$/);
    }
  });
});
