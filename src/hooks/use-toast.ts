// The app shows one kind of toast: Sonner, mounted in App.tsx. This keeps the
// older `toast({ title, description, variant })` call shape working on top of
// it, so a message can't be sent to a toaster nobody has mounted.

import type { ReactNode } from "react";
import { toast as sonner } from "sonner";

export interface ToastOptions {
  title?: ReactNode;
  description?: ReactNode;
  variant?: "default" | "destructive";
  /** Milliseconds on screen. */
  duration?: number;
}

export const toast = ({ title, description, variant, duration }: ToastOptions) => {
  // A lone description is the message, not a footnote to an empty title.
  const message = title ?? description;
  const options = { description: title ? description : undefined, ...(duration ? { duration } : {}) };
  return variant === "destructive" ? sonner.error(message, options) : sonner(message, options);
};

const api = { toast, dismiss: (id?: string | number) => sonner.dismiss(id) };

/** Stable across renders, so `toast` is safe in a dependency list. */
export const useToast = () => api;
