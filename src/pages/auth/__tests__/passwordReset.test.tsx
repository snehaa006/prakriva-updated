/** Forgetting a password, and coming back through the emailed link. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { I18nProvider } from "@/context/I18nContext";
import { createSupabaseMock } from "@/test/supabaseMock";

const mock = vi.hoisted(() => ({ instance: null as ReturnType<typeof createSupabaseMock> | null }));
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return mock.instance!.supabase;
  },
}));

const Login = (await import("@/pages/auth/Login")).default;
const ResetPassword = (await import("@/pages/auth/ResetPassword")).default;

const open = (path: string) =>
  render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/auth/reset" element={<ResetPassword />} />
          <Route path="/auth/:role" element={<Login />} />
          <Route path="/redirect" element={<p>signed in</p>} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );

beforeEach(() => {
  mock.instance = createSupabaseMock();
});

describe("forgot password", () => {
  it("sends a link without saying whether the account exists", async () => {
    open("/auth/patient");
    await userEvent.type(screen.getByLabelText(/^email/i), "asha@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.getByLabelText(/^email/i)).toHaveValue("asha@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Send the link" }));
    expect(await screen.findByText(/^If asha@example.com has an account/)).toBeInTheDocument();
    expect(mock.instance!.resetPasswordForEmail).toHaveBeenCalledWith("asha@example.com", {
      redirectTo: expect.stringMatching(/\/auth\/reset$/),
    });
  });
});

describe("reset link", () => {
  it("offers a new link when this one has run out", async () => {
    open("/auth/reset");
    expect(await screen.findByRole("heading", { name: "This link has run out" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Send a new link" })).toHaveAttribute("href", "/auth/patient?mode=forgot");
  });

  it("saves the new password and carries on into the app", async () => {
    mock.instance!.getSession.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
    open("/auth/reset");
    await userEvent.type(await screen.findByLabelText("New password"), "fresh-start-1");
    await userEvent.click(screen.getByRole("button", { name: "Save password" }));
    await waitFor(() => expect(mock.instance!.updateUser).toHaveBeenCalledWith({ password: "fresh-start-1" }));
    expect(await screen.findByText("signed in")).toBeInTheDocument();
  });
});

describe("ways in", () => {
  it("opens straight on sign-up when asked", () => {
    open("/auth/patient?mode=signup");
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
  });

  it("starts the other role's form afresh", async () => {
    open("/auth/doctor?mode=signup");
    await userEvent.type(screen.getByLabelText(/full name/i), "Asha");
    await userEvent.click(screen.getByRole("link", { name: "For you" }));
    expect(screen.getByText(/step 1 of 2/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toHaveValue("");
  });
});
