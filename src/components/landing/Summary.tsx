// The four things Prakriva does, as four coloured blocks, each with a small
// drawing of the thing itself rather than an icon.

import { Bloom } from "@/components/illustrations/Bloom";
import { cn } from "@/lib/utils";

import { SUMMARY } from "./landingContent";

const TONE = { rose: "bg-tile-rose", marigold: "bg-tile-marigold", lilac: "bg-tile-lilac", leaf: "bg-tile-leaf" } as const;

const ART: Record<(typeof SUMMARY)[number]["tone"], React.ReactNode> = {
  rose: <Bloom petals={5} filled={3} className="h-24 w-24" aria-hidden />,
  marigold: (
    <p aria-hidden className="font-display text-[2.6rem] leading-none tracking-tight">
      1,470<span className="ml-1 text-subhead font-semibold">kcal</span>
    </p>
  ),
  lilac: (
    <div aria-hidden className="flex h-20 items-end gap-2.5">
      {[55, 85, 60, 90, 70].map((h, i) => (
        <span key={i} className={cn("w-full rounded-full", i === 3 ? "bg-night" : "bg-[hsl(var(--mark-lilac))]")} style={{ height: `${h}%` }} />
      ))}
    </div>
  ),
  leaf: (
    <span aria-hidden className="flex w-fit items-center gap-3 rounded-full bg-card py-1.5 pl-1.5 pr-4">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-tile-rose text-footnote font-bold">RK</span>
      <span className="text-subhead font-semibold">Your doctor</span>
    </span>
  ),
};

export function Summary() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {SUMMARY.map((item) => (
        <li key={item.title} className={cn("flex min-h-[17rem] flex-col rounded-[2rem] p-6 text-foreground sm:p-7", TONE[item.tone])}>
          <h3 className="font-display text-title2">{item.title}</h3>
          <p className="mt-2 text-subhead text-foreground/75">{item.text}</p>
          <div className="mt-auto pt-6">{ART[item.tone]}</div>
        </li>
      ))}
    </ul>
  );
}
