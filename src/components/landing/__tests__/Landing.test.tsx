import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { DayFlower } from "@/components/landing/DayFlower";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { DOCTOR, FEATURES, METHOD, PRIVACY_FACTS, QUESTIONS, STEPS } from "@/components/landing/landingContent";
import { StageExplorer } from "@/components/landing/StageExplorer";
import { I18nProvider } from "@/context/I18nContext";
import { LIFE_STAGES } from "@/lib/lifeStage";
import Landing from "@/pages/Landing";

const pictures = [DOCTOR.dashboard, DOCTOR.bloom, DOCTOR.week, ...STEPS.map((s) => s.picture), ...FEATURES.flatMap((f) => (f.picture ? [f.picture] : []))];

const copy = [
  ...STEPS.flatMap((s) => [s.title, s.text]),
  ...FEATURES.flatMap((f) => [f.title, f.text]),
  ...DOCTOR.points.flatMap((p) => [p.title, p.text]),
  ...METHOD.flatMap((m) => [m.title, m.text]),
  ...PRIVACY_FACTS.flatMap((f) => [f.label, f.value]),
  ...QUESTIONS.flatMap((q) => [q.q, q.a]),
];

describe("landing content", () => {
  it("only shows screens that exist", () => {
    for (const picture of pictures) {
      expect(existsSync(resolve(process.cwd(), "public", picture.src.slice(1))), picture.src).toBe(true);
      expect(picture.alt.length).toBeGreaterThan(20);
    }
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
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Food that follows your body");
    for (const id of ["how", "inside", "practitioners", "privacy", "questions"]) expect(document.getElementById(id)).not.toBeNull();
    expect(screen.getAllByRole("link", { name: "I'm a practitioner" })[0]).toHaveAttribute("href", "/auth/doctor");
  });
});

describe("HowItWorks", () => {
  it("names every step", () => {
    render(<HowItWorks heading={<h2>How it works</h2>} />);
    for (const step of STEPS) expect(screen.getAllByText(step.title).length).toBeGreaterThan(0);
  });
});

describe("DayFlower", () => {
  it("fills a petal when it or its meal is pressed, and says so once the day is done", async () => {
    render(<DayFlower />);
    const petals = within(screen.getByRole("group", { name: "A sample day of meals" })).getAllByRole("button");
    expect(petals).toHaveLength(5);
    for (const petal of petals.filter((p) => p.getAttribute("aria-pressed") === "false")) await userEvent.click(petal);
    expect(screen.getByText("That's a day in full bloom.")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /Roasted makhana/ }).find((el) => el.tagName === "BUTTON")!);
    expect(screen.getByText("4 of 5 eaten")).toBeInTheDocument();
  });
});

describe("StageExplorer", () => {
  it("shows the app's own guidance for the chosen stage", async () => {
    render(<StageExplorer />);
    for (const stage of Object.values(LIFE_STAGES)) {
      await userEvent.click(screen.getByRole("tab", { name: stage.label }));
      for (const tip of stage.tips) expect(screen.getByText(tip)).toBeInTheDocument();
    }
  });
});
