import { cn } from "@/lib/utils";

/**
 * A reading said as a sentence, set large. Wrap the words that frame it in
 * `<Quiet>` and the part that matters stands out without a second colour.
 */
export const Statement = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <p className={cn("text-pretty text-[clamp(1.5rem,1rem+1.15vw,2.35rem)] font-semibold leading-[1.16] tracking-[-0.032em]", className)}>{children}</p>
);

export const Quiet = ({ children }: { children: React.ReactNode }) => <span className="text-foreground/55">{children}</span>;
