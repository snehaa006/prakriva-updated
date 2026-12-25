// Kolams: a line that loops round every dot of a grid and closes on itself.
//
// Each dot sits in a square cell. Where two cells meet, the line either crosses
// (open) or turns back (shut). Following the line from any corner and always
// leaving by the side opposite the one it came from traces a closed loop, so a
// pattern is one unbroken line when that loop visits every corner of every dot.
// `oneLine` looks for such a pattern with four-fold symmetry.

export type Dot = readonly [x: number, y: number];
type Side = "N" | "E" | "S" | "W";
interface Arc {
  x: number;
  y: number;
  from: Side;
  to: Side;
  fromOpen: boolean;
  toOpen: boolean;
}

const STEP: Record<Side, Dot> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const OPPOSITE: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };
const CORNERS: [Side, Side][] = [["N", "E"], ["E", "S"], ["S", "W"], ["W", "N"]];
const key = (x: number, y: number) => `${x + 0},${y + 0}`;

export const diamond = (radius: number): Dot[] => {
  const dots: Dot[] = [];
  for (let y = -radius; y <= radius; y++)
    for (let x = -radius; x <= radius; x++) if (Math.abs(x) + Math.abs(y) <= radius) dots.push([x, y]);
  return dots;
};

export const strip = (columns: number, rows: number): Dot[] =>
  Array.from({ length: columns * rows }, (_, i) => [i % columns, Math.floor(i / columns)] as const);

/** Every closed loop in the pattern. `shut` holds the midpoints where the line turns back. */
export const trace = (dots: readonly Dot[], shut: ReadonlySet<string>): Arc[][] => {
  const cells = new Set(dots.map(([x, y]) => key(x, y)));
  const isOpen = (x: number, y: number, side: Side) => {
    const [dx, dy] = STEP[side];
    return cells.has(key(x + dx, y + dy)) && !shut.has(key(x + dx / 2, y + dy / 2));
  };
  const corner = (x: number, y: number, a: Side, b: Side) => key(x, y) + (a < b ? a + b : b + a);
  const used = new Set<string>();
  const loops: Arc[][] = [];
  for (const [startX, startY] of dots) {
    for (const [a, b] of CORNERS) {
      let [x, y, from, to] = [startX, startY, a, b];
      const loop: Arc[] = [];
      while (!used.has(corner(x, y, from, to))) {
        used.add(corner(x, y, from, to));
        const toOpen = isOpen(x, y, to);
        loop.push({ x, y, from, to, fromOpen: isOpen(x, y, from), toOpen });
        const next = OPPOSITE[from];
        if (toOpen) {
          x += STEP[to][0];
          y += STEP[to][1];
          from = OPPOSITE[to];
        } else from = to;
        to = next;
      }
      if (loop.length) loops.push(loop);
    }
  }
  return loops;
};

/** How far a turned-back line stands off its dot, in cells. */
const REACH = 0.4;
const HANDLE = 0.24;

/** One loop as SVG path data, with dots one unit apart. */
export const loopPath = (loop: readonly Arc[]): string => {
  const n = (v: number) => +v.toFixed(3);
  const unit = (x: number, y: number): Dot => {
    const l = Math.hypot(x, y);
    return [x / l, y / l];
  };
  const at = (arc: Arc, side: Side, open: boolean): Dot => {
    const r = open ? 0.5 : REACH;
    return [arc.x + STEP[side][0] * r, arc.y + STEP[side][1] * r];
  };
  let d = "";
  loop.forEach((arc, i) => {
    const a = at(arc, arc.from, arc.fromOpen);
    const b = at(arc, arc.to, arc.toOpen);
    const [f, t] = [STEP[arc.from], STEP[arc.to]];
    const across = unit(t[0] - f[0], t[1] - f[1]);
    const leave = arc.fromOpen ? across : t;
    const arrive = arc.toOpen ? across : [-f[0], -f[1]];
    if (!i) d += `M${n(a[0])} ${n(a[1])}`;
    d += `C${n(a[0] + leave[0] * HANDLE)} ${n(a[1] + leave[1] * HANDLE)} ${n(b[0] - arrive[0] * HANDLE)} ${n(b[1] - arrive[1] * HANDLE)} ${n(b[0])} ${n(b[1])}`;
  });
  return `${d}Z`;
};

/** The numbers of a path made by `loopPath`: a start, then six for each curve. */
export const cubics = (path: string): number[] => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

/**
 * Where a woven line passes over itself: the curves (by number) that end at a
 * crossing seen from above. Going along the line, over and under take turns.
 */
export const overCrossings = (path: readonly number[]): number[] => {
  const ends: string[] = [];
  for (let i = 6; i < path.length; i += 6) ends.push(key(path[i], path[i + 1]));
  let turn = 0;
  return ends.flatMap((end, i) => (ends.indexOf(end) !== ends.lastIndexOf(end) && turn++ % 2 === 0 ? [i] : []));
};

/**
 * Dash settings that draw the first `share` of a path with `pathLength={100}`.
 * Browsers measure a path this small about 5% short, so the dash runs to 110:
 * at 100 a finished line stops before its end. Undrawn, it sits clear of the
 * start so its round cap leaves no speck.
 */
export const drawTo = (share: number) => ({ strokeDasharray: "110 110", strokeDashoffset: share > 0 ? 110 * (1 - share) : 112 });

/** Small seeded generator, so a seed always draws the same kolam. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const TRIES = 2000;

/** The dots as a single unbroken line, the same on all four sides. */
export const oneLine = (dots: readonly Dot[], seed: number, shutShare = 0.2): Arc[] => {
  const cells = new Set(dots.map(([x, y]) => key(x, y)));
  const orbits = new Map<string, string[]>();
  for (const [x, y] of dots)
    for (const side of ["E", "S"] as const) {
      const [dx, dy] = STEP[side];
      if (!cells.has(key(x + dx, y + dy))) continue;
      const [mx, my] = [x + dx / 2, y + dy / 2];
      const orbit = [key(mx, my), key(-my, mx), key(-mx, -my), key(my, -mx)];
      orbits.set([...orbit].sort()[0], orbit);
    }
  const random = seeded(seed);
  for (let i = 0; i < TRIES; i++) {
    const shut = new Set<string>();
    for (const orbit of orbits.values()) if (random() < shutShare) orbit.forEach((edge) => shut.add(edge));
    const loops = trace(dots, shut);
    if (loops.length === 1) return loops[0];
  }
  throw new Error("No single-line kolam for these dots and seed");
};
