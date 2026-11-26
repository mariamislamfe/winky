import { FRAME_CM, MAX_WALL_POSTERS, WALL_CM, WALL_PAINTS } from "@/config/posters";
import { posterDims } from "./posters";
import type { PosterFrameId, PosterSizeId, PosterUpload } from "./types";

/**
 * The customer's poster wall: what's hung where, and the wall's paint.
 * Kept in the browser so it's still there when they come back, and filled
 * from product pages too ("Try it on your wall").
 *
 * Posters never overlap: they can touch (and snap together when dragged
 * close) but one can't be pushed on top of another.
 */
export type WallItem = {
  id: string;
  /** A poster product, a sample, or "your-poster" with `image` */
  slug: string;
  size: PosterSizeId;
  frame: PosterFrameId;
  landscape: boolean;
  /** Centre of the poster as a share of the wall's width / height */
  x: number;
  y: number;
  image?: PosterUpload;
};

export type WallState = { items: WallItem[]; paint: string };

const KEY = "winky.wall.v1";
const HEX = /^#[0-9A-Fa-f]{6}$/;

export const DEFAULT_WALL: Omit<WallState, "items"> = { paint: WALL_PAINTS[0].hex };

export const newWallId = () => Math.random().toString(36).slice(2, 10);

export function readWall(): WallState | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<WallState>;
    if (!Array.isArray(s.items)) return null;
    // Older walls saved a paint name instead of a colour
    const paint = HEX.test(s.paint ?? "") ? s.paint! : (WALL_PAINTS.find((p) => p.id === s.paint)?.hex ?? DEFAULT_WALL.paint);
    return { items: separate(s.items.filter((i) => i && typeof i.slug === "string").slice(0, MAX_WALL_POSTERS)), paint };
  } catch {
    return null;
  }
}

/** Saves the wall; false when the browser is out of room (big pictures). */
export function writeWall(state: WallState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// ── Geometry (in cm) ─────────────────────────────────────────────

type Shape = Pick<WallItem, "size" | "landscape" | "frame">;
type Box = { x: number; y: number; w: number; h: number };

/** Size on the wall in cm, frame included. */
export function outerCm(item: Shape) {
  const { w, h } = posterDims(item);
  const f = item.frame === "none" ? 0 : FRAME_CM * 2;
  return { w: w + f, h: h + f };
}

/** Lowest a poster's bottom edge may go: the top of the skirting. */
const HANG_BOTTOM_CM = WALL_CM.height - WALL_CM.floor;
const EPS = 0.01;
/** Posters closer than this snap together edge to edge. */
const SNAP_CM = 4;

const toBox = (i: Shape & { x: number; y: number }): Box => ({ ...outerCm(i), x: i.x * WALL_CM.width, y: i.y * WALL_CM.height });
const toShare = (b: { x: number; y: number }) => ({ x: b.x / WALL_CM.width, y: b.y / WALL_CM.height });

const overlaps = (a: Box, b: Box, gap = 0) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap - EPS && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap - EPS;

function clampBox(b: Box): Box {
  return {
    ...b,
    x: Math.min(WALL_CM.width - b.w / 2, Math.max(b.w / 2, b.x)),
    y: Math.min(HANG_BOTTOM_CM - b.h / 2, Math.max(b.h / 2, b.y)),
  };
}

/** Keeps a poster's centre where the whole poster stays on the wall, above the floor. */
export function clampOnWall(item: Shape, x: number, y: number) {
  return toShare(clampBox(toBox({ ...item, x, y })));
}

/** True when this poster would sit on top of any of the others. */
export function overlapsAny(item: Shape & { x: number; y: number }, others: WallItem[]) {
  const b = toBox(item);
  return others.some((o) => overlaps(b, toBox(o)));
}

/**
 * Moves a poster towards (x, y) the way a real one would slide on the wall:
 * it stops flush against any poster in the way and snaps to one that's
 * nearly touching. `blocked` says another poster stopped it.
 */
export function slide(item: WallItem, others: WallItem[], x: number, y: number) {
  const me = toBox(item);
  const target = clampBox({ ...me, x: x * WALL_CM.width, y: y * WALL_CM.height });
  const boxes = others.map(toBox);
  let blocked = false;

  // Across first, then up/down, each stopping at the first poster in the way
  let nx = target.x;
  for (const o of boxes) {
    if (Math.abs(me.y - o.y) >= (me.h + o.h) / 2 - EPS) continue;
    const reach = (me.w + o.w) / 2;
    if (nx > me.x && o.x > me.x && nx > o.x - reach) {
      nx = Math.max(me.x, o.x - reach);
      blocked = true;
    } else if (nx < me.x && o.x < me.x && nx < o.x + reach) {
      nx = Math.min(me.x, o.x + reach);
      blocked = true;
    }
  }
  let ny = target.y;
  for (const o of boxes) {
    if (Math.abs(nx - o.x) >= (me.w + o.w) / 2 - EPS) continue;
    const reach = (me.h + o.h) / 2;
    if (ny > me.y && o.y > me.y && ny > o.y - reach) {
      ny = Math.max(me.y, o.y - reach);
      blocked = true;
    } else if (ny < me.y && o.y < me.y && ny < o.y + reach) {
      ny = Math.min(me.y, o.y + reach);
      blocked = true;
    }
  }

  // Magnet: close the last few centimetres to a neighbour
  let snapped: Box = { ...me, x: nx, y: ny };
  for (const o of boxes) {
    const sideBySide = Math.abs(snapped.y - o.y) < (me.h + o.h) / 2 - EPS;
    const stacked = Math.abs(snapped.x - o.x) < (me.w + o.w) / 2 - EPS;
    const gapX = Math.abs(snapped.x - o.x) - (me.w + o.w) / 2;
    const gapY = Math.abs(snapped.y - o.y) - (me.h + o.h) / 2;
    let next = snapped;
    if (sideBySide && gapX > EPS && gapX < SNAP_CM) next = { ...snapped, x: snapped.x + Math.sign(o.x - snapped.x) * gapX };
    else if (stacked && gapY > EPS && gapY < SNAP_CM) next = { ...snapped, y: snapped.y + Math.sign(o.y - snapped.y) * gapY };
    next = clampBox(next);
    if (!boxes.some((b) => overlaps(next, b))) snapped = next;
  }
  return { ...toShare(snapped), blocked };
}

/** The free spot nearest to (x, y) where this poster fits without overlapping, or null when the wall has no room. */
export function nearestFree(item: Shape, others: WallItem[], x: number, y: number, gap = 0) {
  const size = outerCm(item);
  const boxes = others.map(toBox);
  const want = { x: x * WALL_CM.width, y: y * WALL_CM.height };
  let best: Box | null = null;
  let bestD = Infinity;
  const step = 2;
  for (let cx = size.w / 2; cx <= WALL_CM.width - size.w / 2 + EPS; cx += step) {
    for (let cy = size.h / 2; cy <= HANG_BOTTOM_CM - size.h / 2 + EPS; cy += step) {
      const d = (cx - want.x) ** 2 + (cy - want.y) ** 2;
      if (d >= bestD) continue;
      const b = { ...size, x: cx, y: cy };
      if (!boxes.some((o) => overlaps(b, o, gap))) {
        best = b;
        bestD = d;
      }
    }
  }
  return best ? toShare(best) : null;
}

/** Where a new poster goes: above the sofa, spreading outwards, with a little breathing room when there's space. */
export function freeSpot(item: Shape, others: WallItem[]) {
  const xs = [0.5, 0.33, 0.67, 0.18, 0.82, 0.42, 0.58, 0.25, 0.75, 0.08, 0.92];
  const ys = [0.3, 0.17, 0.43, 0.55];
  const boxes = others.map(toBox);
  for (const y of ys) {
    for (const x of xs) {
      const b = clampBox(toBox({ ...item, x, y }));
      if (!boxes.some((o) => overlaps(b, o, 4))) return toShare(b);
    }
  }
  return nearestFree(item, others, 0.5, 0.3, 2) ?? nearestFree(item, others, 0.5, 0.3);
}

/** Moves any posters that overlap (an old saved wall) to the nearest free spot; ones with no room left are dropped. */
export function separate(items: WallItem[]): WallItem[] {
  const placed: WallItem[] = [];
  for (const it of items) {
    if (!overlapsAny(it, placed)) placed.push({ ...it, ...clampOnWall(it, it.x, it.y) });
    else {
      const spot = nearestFree(it, placed, it.x, it.y);
      if (spot) placed.push({ ...it, ...spot });
    }
  }
  return placed;
}

/**
 * Lines the posters up like a gallery wall: left to right in their current
 * order, centred over the sofa, in one row or more when they don't fit.
 */
export function arrange(items: WallItem[]): WallItem[] {
  if (!items.length) return items;
  const gap = 8;
  const maxRow = WALL_CM.width * 0.9;
  const sorted = [...items].sort((a, b) => a.x - b.x);
  const rows: WallItem[][] = [[]];
  let used = 0;
  for (const it of sorted) {
    const { w } = outerCm(it);
    if (rows[rows.length - 1].length && used + gap + w > maxRow) {
      rows.push([]);
      used = 0;
    }
    used += (rows[rows.length - 1].length ? gap : 0) + w;
    rows[rows.length - 1].push(it);
  }
  const heights = rows.map((r) => Math.max(...r.map((i) => outerCm(i).h)));
  const total = heights.reduce((a, b) => a + b, 0) + gap * (rows.length - 1);
  const above = HANG_BOTTOM_CM - WALL_CM.sofaHeight;
  // Centred on the space above the sofa (or the whole wall when it's busy)
  let top = Math.max(4, (total < above - 8 ? above : HANG_BOTTOM_CM) / 2 - total / 2);
  const placed = new Map<string, { x: number; y: number }>();
  rows.forEach((row, r) => {
    const width = row.reduce((n, i) => n + outerCm(i).w, 0) + gap * (row.length - 1);
    let left = (WALL_CM.width - width) / 2;
    const mid = top + heights[r] / 2;
    for (const it of row) {
      const { w } = outerCm(it);
      placed.set(it.id, clampOnWall(it, (left + w / 2) / WALL_CM.width, mid / WALL_CM.height));
      left += w + gap;
    }
    top += heights[r] + gap;
  });
  // A very full wall can't fit in rows: whatever would overlap finds the nearest free spot
  return separate(items.map((i) => ({ ...i, ...placed.get(i.id)! })));
}

/**
 * The whole arrangement's outline in cm, frames included: from the leftmost
 * poster's edge to the rightmost one's, and from the highest to the lowest.
 * Null for an empty wall.
 */
export function wallExtent(items: WallItem[]) {
  if (!items.length) return null;
  const boxes = items.map(toBox);
  const left = Math.min(...boxes.map((b) => b.x - b.w / 2));
  const right = Math.max(...boxes.map((b) => b.x + b.w / 2));
  const top = Math.min(...boxes.map((b) => b.y - b.h / 2));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h / 2));
  return { left, right, top, bottom, width: right - left, height: bottom - top };
}

/** Hangs a poster on the saved wall from elsewhere (a product page); false when there's no room. */
export function hangOnSavedWall(item: Omit<WallItem, "id" | "x" | "y">) {
  const state = readWall() ?? { items: [], ...DEFAULT_WALL };
  const items = state.items.slice(-(MAX_WALL_POSTERS - 1));
  const spot = freeSpot(item, items);
  if (!spot) return false;
  return writeWall({ ...state, items: [...items, { ...item, id: newWallId(), ...spot }] });
}
