// The number at the top of a page, cut from a photograph and filled to its
// share. These are the plain sums behind it; the drawing is in
// `@/components/ui/hero-figure`.

/** A share between 0 and 1. Anything unreadable counts as nothing. */
export const shareOf = (part: number, whole: number): number => {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return 0;
  return Math.min(1, Math.max(0, part / whole));
};

export interface GlyphBox {
  /** How far the ink reaches left of the origin (positive means left). */
  left: number;
  width: number;
  /** Ink above the baseline. */
  ascent: number;
  /** Ink below it, never negative. */
  descent: number;
}

/**
 * Where the top of the fill sits, in the glyph's own units: at the foot of
 * the ink when empty, at its top when full.
 */
export const fillTop = (box: GlyphBox, share: number): number => {
  const s = Math.min(1, Math.max(0, Number.isFinite(share) ? share : 0));
  return box.descent - (box.ascent + box.descent) * s;
};

/** Strong ease-out: quick to start, settling softly. */
export const easeOut = (t: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

/**
 * A stand-in box for when text can't be measured (no canvas, as in tests):
 * close enough for a bold sans at `size`.
 */
export const roughBox = (text: string, size: number): GlyphBox => ({
  left: 0,
  width: Math.max(1, text.length) * size * 0.58,
  ascent: size * 0.72,
  descent: 0,
});
