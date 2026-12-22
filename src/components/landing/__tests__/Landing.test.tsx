import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { ForPractitioners } from "@/components/landing/ForPractitioners";
import { ANAEMIA, DOCTOR, FEATURES, METHOD, PRIVACY_FACTS, QUESTIONS, SAMPLE_DAY, STEPS } from "@/components/landing/landingContent";
import { Steps } from "@/components/landing/Steps";
import { TryToday } from "@/components/landing/TryToday";
import { StageExplorer } from "@/components/landing/StageExplorer";
import { I18nProvider } from "@/context/I18nContext";
import { LIFE_STAGES } from "@/lib/lifeStage";
import Landing from "@/pages/Landing";

const copy = [
  ...STEPS.flatMap((s) => [s.title, s.text]),
  ...FEATURES.flatMap((f) => [f.title, f.text]),
  ...DOCTOR.points.flatMap((p) => [p.title, p.text]),
  ...METHOD.flatMap((m) => [m.title, m.text]),
  ...PRIVACY_FACTS.flatMap((f) => [f.label, f.value]),
  ...QUESTIONS.flatMap((q) => [q.q, q.a]),
  ...SAMPLE_DAY.map((m) => m.name),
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
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Food that follows your body");
    for (const id of ["why", "how", "stages", "inside", "practitioners", "privacy", "questions"]) expect(document.getElementById(id)).not.toBeNull();
    expect(screen.getAllByRole("link", { name: "I'm a practitioner" })[0]).toHaveAttribute("href", "/auth/doctor");
  });
});

const inRouter = (node: React.ReactNode) => render(<MemoryRouter>{node}</MemoryRouter>);

describe("Steps", () => {
  it("names every step, in order", () => {
    render(<Steps />);
    for (const [i, step] of STEPS.entries()) {
      expect(screen.getByText(step.title)).toBeInTheDocument();
      expect(screen.getByRole("img", { name: `Step ${i + 1}` })).toBeInTheDocument();
    }
  });
});

describe("TryToday", () => {
  it("ticks meals off the sample day and says when it's done", async () => {
    inRouter(<TryToday />);
    expect(screen.getByRole("img", { name: "2 of 5 meals eaten in the sample day" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Mark as eaten/ }));
    expect(screen.getByRole("img", { name: "3 of 5 meals eaten in the sample day" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Roasted makhana/ }));
    await userEvent.click(screen.getByRole("button", { name: /Palak dal/ }));
    expect(screen.getByText("Every meal is logged")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Start the day again" }));
    expect(screen.getByRole("img", { name: "2 of 5 meals eaten in the sample day" })).toBeInTheDocument();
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

describe("StageExplorer", () => {
  it("shows the app's own guidance for the chosen stage", async () => {
    render(<StageExplorer />);
    for (const stage of Object.values(LIFE_STAGES)) {
      await userEvent.click(screen.getByRole("tab", { name: stage.label }));
      for (const tip of stage.tips) expect(screen.getByText(tip)).toBeInTheDocument();
    }
  });
});
