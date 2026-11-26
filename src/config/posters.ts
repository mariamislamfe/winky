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
 * The wall in the poster simulator, in cm. The furniture and floor are drawn
 * to the same scale so customers can judge sizes.
 */
export const WALL_CM = { width: 320, height: 210, floor: 14 } as const;

/**
 * Rooms customers can try their posters in. `furnitureCm` is how tall the
 * furniture against the wall is: "Line them up" centres posters above it.
 */
export const ROOMS = [
  { id: "living", label: "Living room", short: "Living", furnitureCm: 82, scale: "The sofa is 2 m wide" },
  { id: "bedroom", label: "Bedroom", short: "Bedroom", furnitureCm: 110, scale: "The bed is 1.6 m wide" },
  { id: "office", label: "Office", short: "Office", furnitureCm: 118, scale: "The desk is 1.4 m wide" },
] as const;
export type RoomId = (typeof ROOMS)[number]["id"];

/** Ready-made wall paints; customers can also pick any colour. */
export const WALL_PAINTS = [
  { id: "milk", label: "Warm white", hex: "#F4EDE4" },
  { id: "linen", label: "Linen", hex: "#E9DFD0" },
  { id: "blush", label: "Blush", hex: "#F6D6DD" },
  { id: "peach", label: "Peach", hex: "#F7C9A8" },
  { id: "butter", label: "Butter", hex: "#F5E6AE" },
  { id: "sage", label: "Sage", hex: "#CCD6C1" },
  { id: "mint", label: "Mint", hex: "#BFE8D6" },
  { id: "sky", label: "Sky", hex: "#C9DDF2" },
  { id: "lilac", label: "Lilac", hex: "#D9CCEE" },
  { id: "terracotta", label: "Terracotta", hex: "#C9785B" },
  { id: "forest", label: "Forest", hex: "#3E5A47" },
  { id: "navy", label: "Navy", hex: "#283552" },
  { id: "night", label: "Night", hex: "#2E2A3A" },
] as const;

/** Most posters on the wall at once. */
export const MAX_WALL_POSTERS = 12;

/** Below this many pixels per inch a picture may print soft at the chosen size. */
export const POSTER_MIN_PPI = 100;
