import type { PosterFrameId, PosterOptions, PosterSizeId } from "@/lib/types";

/**
 * Poster sizes (portrait, width × height in cm) and their prices in piasters.
 * Every poster design costs the same per size; the frame doesn't change the price.
 */
export const POSTER_SIZES: { id: PosterSizeId; w: number; h: number; price: number }[] = [
  { id: "20x30", w: 20, h: 30, price: 7000 },
  { id: "30x40", w: 30, h: 40, price: 7500 },
  { id: "40x50", w: 40, h: 50, price: 16000 },
  { id: "50x60", w: 50, h: 60, price: 20000 },
  { id: "50x70", w: 50, h: 70, price: 22000 },
];

export const POSTER_FRAMES: { id: PosterFrameId; label: string; color: string | null }[] = [
  { id: "none", label: "No frame", color: null },
  { id: "black", label: "Black frame", color: "#17121C" },
  { id: "white", label: "White frame", color: "#FBF8F4" },
];

/** What a design starts as when it's put on the wall or opened. */
export const DEFAULT_POSTER: Pick<PosterOptions, "size" | "frame"> = { size: "30x40", frame: "black" };

/** The cheapest size: what "from EGP …" shows. */
export const POSTER_FROM_PRICE = Math.min(...POSTER_SIZES.map((s) => s.price));

/** Frame moulding width in cm, drawn to scale on the wall. */
export const FRAME_CM = 2.2;

/**
 * The wall in the poster simulator, in cm. The sofa and floor are drawn to
 * the same scale so customers can judge sizes.
 */
export const WALL_CM = { width: 320, height: 210, floor: 14, sofaWidth: 200, sofaHeight: 82 } as const;

/** Wall paint colours customers can try. */
export const WALL_COLORS = [
  { id: "milk", label: "Warm white", hex: "#F4EDE4" },
  { id: "blush", label: "Blush", hex: "#F6D6DD" },
  { id: "sage", label: "Sage", hex: "#CCD6C1" },
  { id: "butter", label: "Butter", hex: "#F5E6AE" },
  { id: "night", label: "Night", hex: "#2E2A3A" },
] as const;

/** Most posters on the wall at once. */
export const MAX_WALL_POSTERS = 12;

/** Below this many pixels per inch a picture may print soft at the chosen size. */
export const POSTER_MIN_PPI = 100;
