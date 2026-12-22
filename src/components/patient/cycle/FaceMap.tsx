import type { AcneRegion } from "@/lib/acneGuidance";
import { cn } from "@/lib/utils";

/** Where each region sits on the drawing. Pairs are drawn as one region. */
const SHAPES: Record<AcneRegion, React.ReactNode> = {
  forehead: <ellipse cx={100} cy={66} rx={34} ry={12} />,
  cheeks: (
    <>
      <ellipse cx={66} cy={122} rx={14} ry={12} />
      <ellipse cx={134} cy={122} rx={14} ry={12} />
    </>
  ),
  jawline: (
    <>
      <path d="M46 126 C50 148 60 163 78 174 L84 165 C70 156 61 144 57 127 Z" />
      <path d="M154 126 C150 148 140 163 122 174 L116 165 C130 156 139 144 143 127 Z" />
    </>
  ),
  chin: <ellipse cx={100} cy={169} rx={13} ry={8} />,
  neck: <ellipse cx={100} cy={202} rx={17} ry={11} />,
  back: <ellipse cx={100} cy={238} rx={46} ry={9} />,
};

/**
 * A face to point at. `marked` regions are coloured; with `onToggle` they can
 * be tapped. The drawing is an extra way in, not the only one, so whatever
 * uses it also lists the regions by name.
 */
export function FaceMap({
  marked,
  onToggle,
  className,
}: {
  marked: AcneRegion[];
  onToggle?: (region: AcneRegion) => void;
  className?: string;
}) {
  return (
    <svg viewBox="20 0 160 256" aria-hidden className={cn("block h-auto w-full", className)}>
      {(Object.keys(SHAPES) as AcneRegion[]).map((region) => {
        const on = marked.includes(region);
        return (
          <g
            key={region}
            onClick={onToggle && (() => onToggle(region))}
            className={cn(
              "transition-[fill,fill-opacity] duration-quick",
              on ? "fill-marigold" : "fill-current [fill-opacity:.12]",
              onToggle && "cursor-pointer",
              onToggle && !on && "hover:[fill-opacity:.28]",
            )}
          >
            {SHAPES[region]}
          </g>
        );
      })}
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none">
        {/* face, ears, neck and shoulders */}
        <path d="M44 88 C40 128 56 168 100 182 C144 168 160 128 156 88" />
        <path d="M43 100 C35 96 33 108 37 117 C39 122 43 124 46 122M157 100 C165 96 167 108 163 117 C161 122 157 124 154 122" />
        <path d="M80 174 C81 192 80 204 72 211 C60 220 40 221 30 236M120 174 C119 192 120 204 128 211 C140 220 160 221 170 236" />
        {/* hair, parted in the middle and tied up */}
        <path d="M100 42 C84 46 54 58 44 90 C36 56 60 30 100 28 C140 30 164 56 156 90 C146 58 116 46 100 42" />
        <path d="M84 30 C76 14 88 5 100 5 C112 5 124 14 116 30" />
        {/* features */}
        <path d="M62 92 C68 86 78 86 84 90M116 90 C122 86 132 86 138 92" />
        <path d="M65 104 C70 110 79 110 84 104M116 104 C121 110 130 110 135 104" />
        <path d="M100 106 C98 118 94 124 94 129 C97 133 103 133 106 129" />
        <path d="M86 149 C94 144 97 148 100 148 C103 148 106 144 114 149 C106 158 94 158 86 149" />
      </g>
    </svg>
  );
}
