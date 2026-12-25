import * as React from "react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/**
 * A list with the chosen item open beside it. Where there is no room for both,
 * the item opens as a sheet over the list, so going back never loses the place.
 */
export function ListDetail({
  list,
  detail,
  open,
  onClose,
  title,
}: {
  list: React.ReactNode;
  detail: React.ReactNode;
  /** Whether something was chosen on purpose. Only the sheet waits for this. */
  open: boolean;
  onClose: () => void;
  /** Names the sheet for screen readers. */
  title: string;
}) {
  const wide = useMediaQuery("(min-width: 1180px)");

  if (wide) {
    return (
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-stack">
        <div className="min-w-0">{list}</div>
        <div className="sticky top-[4.5rem] max-h-[calc(100dvh-5.5rem)] min-w-0 overflow-y-auto rounded-3xl bg-card p-card no-scrollbar">
          {detail}
        </div>
      </div>
    );
  }

  return (
    <>
      {list}
      <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
        <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl border-0 bg-card p-5 pb-8">
          <SheetHeader className="sr-only">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>Details</SheetDescription>
          </SheetHeader>
          {detail}
        </SheetContent>
      </Sheet>
    </>
  );
}
