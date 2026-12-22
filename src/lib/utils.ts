import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge only knows Tailwind's stock scale. Without being told about
// ours it read `text-title3` as a *colour*, so `cn("text-title3 text-foreground")`
// threw the size away and the heading fell back to body text.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ["control", "control-sm", "card", "page-x", "page-y", "stack", "bottom-nav"],
    },
    classGroups: {
      "font-size": [
        {
          text: [
            "caption2",
            "caption1",
            "footnote",
            "subhead",
            "body",
            "headline",
            "title3",
            "title2",
            "title1",
            "large-title",
            "page",
            "figure",
            "figure-sm",
            "display-sm",
            "display-md",
            "display-lg",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
