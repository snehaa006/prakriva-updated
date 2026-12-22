// Opt-in preview session for reviewing the UI without an account.
//
// Off unless asked for, and only ever available in a dev build. In the browser
// console, set localStorage["prakriva_preview_bypass"] to "patient" or
// "doctor" and reload; remove the key to go back to real sign-in.
//
// A preview session signs in a fake user without touching Supabase auth, so
// data-fetching hooks scoped to `user.id` come back empty. Pages that want
// realistic content in that state short-circuit their fetch with
// `isPreviewMode()` before the real Supabase call, and leave the real path
// untouched for everyone else.
export type PreviewRole = "patient" | "doctor" | null;

export const previewRole = (): PreviewRole => {
  if (!import.meta.env.DEV) return null;
  const stored = localStorage.getItem("prakriva_preview_bypass");
  return stored === "patient" || stored === "doctor" ? stored : null;
};

/** True while the fake *patient* session is active. */
export const isPreviewMode = (): boolean => previewRole() === "patient";
