import { FRAME_CM, MAX_WALL_POSTERS, WALL_CM, WALL_COLORS } from "@/config/posters";
import { posterDims } from "./posters";
import type { PosterFrameId, PosterSizeId, PosterUpload } from "./types";

/**
 * The customer's poster wall: what's hung where. Kept in the browser so it's
 * still there when they come back, and filled from product pages too
 * ("Try it on your wall").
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

export const newWallId = () => Math.random().toString(36).slice(2, 10);

export function readWall(): WallState | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as WallState;
    if (!Array.isArray(s.items)) return null;
    return {
      items: s.items.filter((i) => i && typeof i.slug === "string").slice(0, MAX_WALL_POSTERS),
      paint: WALL_COLORS.some((c) => c.id === s.paint) ? s.paint : WALL_COLORS[0].id,
    };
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

/** Size on the wall in cm, frame included. */
export function outerCm(item: Pick<WallItem, "size" | "landscape" | "frame">) {
  const { w, h } = posterDims(item);
  const f = item.frame === "none" ? 0 : FRAME_CM * 2;
  return { w: w + f, h: h + f };
}

/** Bottom of the hanging area (the top of the skirting) as a share of the wall's height. */
const HANG_BOTTOM = (WALL_CM.height - WALL_CM.floor) / WALL_CM.height;

/** Keeps a poster's centre where the whole poster stays on the wall, above the floor. */
export function clampOnWall(item: Pick<WallItem, "size" | "landscape" | "frame">, x: number, y: number) {
  const { w, h } = outerCm(item);
  const hw = w / 2 / WALL_CM.width;
  const hh = h / 2 / WALL_CM.height;
  return {
    x: Math.min(1 - hw, Math.max(hw, x)),
    y: Math.min(HANG_BOTTOM - hh, Math.max(hh, y)),
  };
}

type Box = { x: number; y: number; w: number; h: number };
const boxOf = (i: Pick<WallItem, "size" | "landscape" | "frame" | "x" | "y">): Box => {
  const { w, h } = outerCm(i);
  return { x: i.x * WALL_CM.width, y: i.y * WALL_CM.height, w, h };
};
const overlaps = (a: Box, b: Box, gap = 4) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap;

/** A free spot for a new poster: above the sofa first, spreading outwards. */
export function freeSpot(item: Pick<WallItem, "size" | "landscape" | "frame">, others: WallItem[]) {
  const xs = [0.5, 0.33, 0.67, 0.18, 0.82, 0.42, 0.58, 0.25, 0.75, 0.08, 0.92];
  const ys = [0.3, 0.17, 0.43, 0.55];
  for (const y of ys) {
    for (const x of xs) {
      const spot = clampOnWall(item, x, y);
      const box = boxOf({ ...item, ...spot });
      if (!others.some((o) => overlaps(box, boxOf(o)))) return spot;
    }
  }
  return clampOnWall(item, 0.5 + (others.length % 5) * 0.03, 0.3 + (others.length % 3) * 0.04);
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
  // Centred on the space above the sofa (or the whole wall when it's busy)
  const above = WALL_CM.height - WALL_CM.floor - WALL_CM.sofaHeight;
  let top = Math.max(6, (total < above - 10 ? above : WALL_CM.height - WALL_CM.floor) / 2 - total / 2);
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
  return items.map((i) => ({ ...i, ...placed.get(i.id)! }));
}

/** Hangs a poster on the saved wall from elsewhere (a product page). */
export function hangOnSavedWall(item: Omit<WallItem, "id" | "x" | "y">) {
  const state = readWall() ?? { items: [], paint: WALL_COLORS[0].id };
  const items = state.items.slice(-(MAX_WALL_POSTERS - 1));
  const id = newWallId();
  return writeWall({ ...state, items: [...items, { ...item, id, ...freeSpot(item, items) }] }) ? id : null;
}
