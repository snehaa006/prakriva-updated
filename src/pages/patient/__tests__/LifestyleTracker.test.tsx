import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderPage } from "@/test/renderPage";

/**
 * Renders the real tracker page against mocked data services.
 *
 * The page is behind an auth guard in the app, so this is the practical way to
 * check that the pieces line up end to end: conditions → recommended exercises
 * → video links, and the demo month → streaks and calendars.
 */

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: "patient-1" } } }) },
    from: () => {
      const builder: Record<string, unknown> = {};
      builder.select = () => builder;
      builder.eq = () => builder;
      builder.maybeSingle = async () => ({
        // Reported conditions drive the exercise picks.
        data: { assessment_data: { currentConditions: ["Anemia"] } },
        error: null,
      });
      return builder;
    },
  },
}));

const loadLifestyleLogs = vi.fn(async () => ({ logs: [], synced: true }));
const saveLifestyleDay = vi.fn(async () => true);
const writeCachedLogs = vi.fn();
const clearCachedLogs = vi.fn();
const cacheLifestyleDay = vi.fn(() => []);

vi.mock("@/services/lifestyleLogService", () => ({
  loadLifestyleLogs: (...args: unknown[]) => loadLifestyleLogs(...(args as [])),
  saveLifestyleDay: (...args: unknown[]) => saveLifestyleDay(...(args as [])),
  writeCachedLogs: (...args: unknown[]) => writeCachedLogs(...(args as [])),
  clearCachedLogs: (...args: unknown[]) => clearCachedLogs(...(args as [])),
  cacheLifestyleDay: (...args: unknown[]) => cacheLifestyleDay(...(args as [])),
}));

vi.mock("@/services/mealAdherenceService", () => ({
  fetchMealTracking: async () => [],
}));

vi.mock("@/services/diseaseDetectionService", () => ({
  fetchScreenings: async () => [],
  isPregnantPatient: () => false,
}));

const LifestyleTracker = (await import("../LifestyleTracker")).default;

const renderTracker = async () => {
  renderPage(<LifestyleTracker />);
  // Wait out the initial load spinner.
  await screen.findByRole("heading", { name: "Lifestyle" });
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("the merged tracker page", () => {
  it("shows one page with every section, not four tabs", async () => {
    await renderTracker();

    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    // Each appears twice: as a figure in the hero and as its own tile.
    for (const section of ["Movement", "Water", "Sleep"]) expect(screen.getAllByText(section).length).toBeGreaterThan(0);
    expect(screen.getByText("Plan followed")).toBeInTheDocument();
    expect(screen.queryByText(/junk food/i)).not.toBeInTheDocument();
  });

  it("recommends exercises for the patient's reported condition", async () => {
    await renderTracker();

    expect(screen.getByText("Why this for Anaemia")).toBeInTheDocument();
    expect(screen.getByText("Gentle walk")).toBeInTheDocument();
    expect(screen.getByText("Pranayama & breathing")).toBeInTheDocument();
    // Nothing breathless belongs in an anaemia plan.
    expect(screen.queryByText("Brisk walk")).not.toBeInTheDocument();
    expect(screen.getByText(/Avoid for now/)).toBeInTheDocument();
  });

  it("attaches a YouTube link to every recommended exercise", async () => {
    await renderTracker();

    const links = screen.getAllByRole("link", { name: /watch how to do it/i });
    expect(links.length).toBeGreaterThan(0);

    for (const link of links) {
      const href = link.getAttribute("href") ?? "";
      expect(href.startsWith("https://www.youtube.com/results?search_query=")).toBe(true);
      expect(link).toHaveAttribute("target", "_blank");
      // Without noreferrer the opened tab can reach back via window.opener.
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });
});

describe("demo data", () => {
  it("starts empty, with a zero streak", async () => {
    await renderTracker();
    expect(screen.getByText("Water, sleep and movement. A minute a day is enough.")).toBeInTheDocument();
    expect(screen.queryByText(/moved \d+ days in a row/)).not.toBeInTheDocument();
  });

  it("fills the page with a month of data and a real streak when loaded", async () => {
    const user = userEvent.setup();
    await renderTracker();

    await user.click(screen.getByRole("button", { name: /show sample logs/i }));

    // The streak the demo month is built to produce, via the real streak logic.
    await waitFor(() => expect(screen.getByText("You've moved 4 days in a row.")).toBeInTheDocument());
    expect(screen.getByText(/showing 30 days of sample logs/i)).toBeInTheDocument();

    // The two-week sleep chart has nights in it rather than its empty note.
    expect(screen.getByText("Sleep over two weeks")).toBeInTheDocument();
  });

  it("never writes fabricated data to Supabase", async () => {
    const user = userEvent.setup();
    await renderTracker();

    await user.click(screen.getByRole("button", { name: /show sample logs/i }));
    await screen.findByText(/showing 30 days of sample logs/i);

    // Logging more water while in demo mode stays in the cache.
    await user.click(screen.getByRole("button", { name: /add a glass/i }));

    // Nothing is persisted at all while demo data is on: not the server, not
    // the cache. Edits to a fabricated month stay in memory.
    await waitFor(() => expect(saveLifestyleDay).not.toHaveBeenCalled());
    expect(cacheLifestyleDay).not.toHaveBeenCalled();
    expect(writeCachedLogs).not.toHaveBeenCalled();
  });

  it("clears back to real data on request", async () => {
    const user = userEvent.setup();
    await renderTracker();

    await user.click(screen.getByRole("button", { name: /show sample logs/i }));
    await screen.findByText(/showing 30 days of sample logs/i);

    await user.click(screen.getByRole("button", { name: /back to my logs/i }));

    await waitFor(() =>
      expect(screen.queryByText(/showing 30 days of sample logs/i)).not.toBeInTheDocument()
    );
    // Clearing must not wipe the real cache — demo data never went in it.
    expect(clearCachedLogs).not.toHaveBeenCalled();
    expect(screen.queryByText(/moved \d+ days in a row/)).not.toBeInTheDocument();
  });
});

describe("demo data across a refresh", () => {
  it("comes back still labelled as demo, not disguised as real history", async () => {
    // The bug this guards: the flag used to live only in component state while
    // the fabricated month was written to the cache, so a reload showed fake
    // data with no banner — and edits then synced it to Supabase as real.
    const user = userEvent.setup();
    await renderTracker();
    await user.click(screen.getByRole("button", { name: /show sample logs/i }));
    await screen.findByText(/showing 30 days of sample logs/i);

    cleanup();
    await renderTracker(); // a fresh mount is what a page reload does

    expect(await screen.findByText(/showing 30 days of sample logs/i)).toBeInTheDocument();
    expect(screen.getByText("You've moved 4 days in a row.")).toBeInTheDocument();
  });

  it("stays off after being cleared", async () => {
    const user = userEvent.setup();
    await renderTracker();
    await user.click(screen.getByRole("button", { name: /show sample logs/i }));
    await screen.findByText(/showing 30 days of sample logs/i);
    await user.click(screen.getByRole("button", { name: /back to my logs/i }));

    cleanup();
    await renderTracker();

    expect(screen.queryByText(/showing 30 days of sample logs/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/moved \d+ days in a row/)).not.toBeInTheDocument();
  });
});
