import { cn } from "@/lib/utils";

import type { Picture } from "./landingContent";

const Img = ({ picture, eager, className }: { picture: Picture; eager?: boolean; className?: string }) => (
  <img
    src={picture.src}
    alt={picture.alt}
    width={picture.width}
    height={picture.height}
    loading={eager ? "eager" : "lazy"}
    decoding="async"
    className={cn("block h-auto w-full", className)}
  />
);

/** A desktop screen on a pale sheet, the way it sits in a browser. */
export function WindowShot({ picture, eager, className }: { picture: Picture; eager?: boolean; className?: string }) {
  return (
    <div className={cn("rounded-[1.6rem] bg-white/80 p-1.5 shadow-2xl shadow-night/25 ring-1 ring-night/5 backdrop-blur", className)}>
      <Img picture={picture} eager={eager} className="rounded-[1.25rem]" />
    </div>
  );
}

/** One tile lifted straight out of the app. Its corners are already transparent. */
export function TileShot({ picture, className }: { picture: Picture; className?: string }) {
  return <Img picture={picture} className={cn("drop-shadow-xl", className)} />;
}
