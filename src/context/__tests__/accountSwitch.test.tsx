import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The bug: a patient signed out, a doctor signed in on the same tab, and the
 * doctor's dashboard asked for the patient's id and came back empty.
 */

type Session = { user: { id: string } } | null;

const auth = vi.hoisted(() => ({
  session: null as { user: { id: string } } | null,
  emit: (() => undefined) as (event: string, session: { user: { id: string } } | null) => void,
}));

vi.mock("@/lib/supabase", () => {
  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.eq = () => builder;
  builder.maybeSingle = async () => ({ data: null, error: null });
  return {
    supabase: {
      auth: {
        getSession: async () => ({ data: { session: auth.session } }),
        getUser: async () => ({ data: { user: auth.session?.user ?? null } }),
        onAuthStateChange: (listener: typeof auth.emit) => {
          auth.emit = listener;
          return { data: { subscription: { unsubscribe: () => undefined } } };
        },
      },
      from: () => builder,
    },
  };
});

import { AppProvider } from "@/context/AppContext";
import { useAuthUserId } from "@/hooks/useAuthUserId";

const Page = () => <p>signed in as {useAuthUserId() ?? "nobody"}</p>;

const change = (event: string, session: Session) =>
  act(async () => {
    auth.session = session;
    auth.emit(event, session);
  });

const openApp = async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
  });
  const app = (page: boolean) => (
    <QueryClientProvider client={client}>
      <AppProvider>{page && <Page />}</AppProvider>
    </QueryClientProvider>
  );
  const view = render(app(true));
  await waitFor(() => expect(screen.getByText("signed in as patient-1")).toBeInTheDocument());
  return { client, showPage: (on: boolean) => view.rerender(app(on)) };
};

describe("switching accounts on one tab", () => {
  beforeEach(() => {
    auth.session = { user: { id: "patient-1" } };
  });

  it("gives the next account its own id after a sign-out", async () => {
    const { showPage } = await openApp();
    showPage(false);
    await change("SIGNED_OUT", null);
    await change("SIGNED_IN", { user: { id: "doctor-1" } });
    showPage(true);

    expect(screen.getByText("signed in as doctor-1")).toBeInTheDocument();
  });

  it("updates a page that is still open when the account changes", async () => {
    await openApp();
    await change("SIGNED_IN", { user: { id: "doctor-1" } });

    expect(await screen.findByText("signed in as doctor-1")).toBeInTheDocument();
  });

  it("drops the previous account's pages", async () => {
    const { client } = await openApp();
    client.setQueryData(["patient-record", "patient-1"], { name: "Private" });
    await change("SIGNED_OUT", null);

    expect(client.getQueryData(["patient-record", "patient-1"])).toBeUndefined();
  });

  it("keeps the cache when the same account's token refreshes", async () => {
    const { client } = await openApp();
    client.setQueryData(["patient-record", "patient-1"], { name: "Asha" });
    await change("TOKEN_REFRESHED", { user: { id: "patient-1" } });
    await change("SIGNED_IN", { user: { id: "patient-1" } });

    expect(client.getQueryData(["patient-record", "patient-1"])).toEqual({ name: "Asha" });
  });
});
