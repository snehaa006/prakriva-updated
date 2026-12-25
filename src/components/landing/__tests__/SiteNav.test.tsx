import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

import { SiteNav } from "@/components/landing/SiteNav";
import { I18nProvider } from "@/context/I18nContext";

it("reaches a section from the phone menu, which shuts first", async () => {
  const scrollIntoView = vi.fn();
  render(
    <I18nProvider>
      <MemoryRouter>
        <SiteNav sections={[{ id: "risks", label: "Health risks" }]} ids={["risks"]} />
        <section id="risks" ref={(node) => { if (node) node.scrollIntoView = scrollIntoView; }} />
      </MemoryRouter>
    </I18nProvider>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Menu" }));
  const menu = await screen.findByRole("dialog");
  expect(within(menu).getByRole("link", { name: "Start your plan" })).toHaveAttribute("href", "/auth/patient?mode=signup");
  await userEvent.click(within(menu).getByRole("link", { name: "Health risks" }));
  await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
