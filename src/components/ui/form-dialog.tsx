import * as React from "react";
import { Loader2 } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * A short form in a dialog: what it's for, the fields, and one button that says
 * what happens. Resolves `onSubmit` before closing; returning false keeps it open.
 */
export function FormDialog({
  title,
  description,
  submitLabel,
  ready = true,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  submitLabel: string;
  ready?: boolean;
  onSubmit: () => void | boolean | Promise<void | boolean>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = React.useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    try {
      if ((await onSubmit()) !== false) onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="mb-5 text-left">
          <DialogTitle className="text-title1">{title}</DialogTitle>
          <DialogDescription className={description ? undefined : "sr-only"}>{description ?? title}</DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={submit}>
          {children}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready || busy}>
              {busy && <Loader2 className="animate-spin" />}
              {submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
