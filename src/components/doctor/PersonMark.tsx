import type { HealthTracks } from "@/lib/healthTrack";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/**
 * A person's initials. The colour says what they are followed for, the same
 * way tiles do: lilac for pregnancy, rose for PCOD / PCOS, leaf otherwise.
 */
export function PersonMark({
  name,
  tracks = [],
  size = "md",
  className,
}: {
  name: string;
  tracks?: HealthTracks;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold text-foreground",
        size === "lg" ? "h-16 w-16 text-title3" : "h-11 w-11 text-footnote",
        tracks.includes("pregnancy") ? "bg-tile-lilac" : tracks.includes("pcos") ? "bg-tile-rose" : "bg-tile-leaf",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
