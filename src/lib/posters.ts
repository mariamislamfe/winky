import { POSTER_FRAMES, POSTER_SIZES } from "@/config/posters";
import type { PosterFrameId, PosterOptions, PosterSizeId } from "./types";

export const isPosterSize = (v: unknown): v is PosterSizeId => POSTER_SIZES.some((s) => s.id === v);
export const isPosterFrame = (v: unknown): v is PosterFrameId => POSTER_FRAMES.some((f) => f.id === v);

export const posterSize = (id: PosterSizeId) => POSTER_SIZES.find((s) => s.id === id) ?? POSTER_SIZES[0];
export const posterFrame = (id: PosterFrameId) => POSTER_FRAMES.find((f) => f.id === id) ?? POSTER_FRAMES[0];

export const posterPrice = (size: PosterSizeId) => posterSize(size).price;

/** Printed size in cm as hung: width × height (sideways swaps them). */
export function posterDims(p: Pick<PosterOptions, "size" | "landscape">) {
  const s = posterSize(p.size);
  return p.landscape ? { w: s.h, h: s.w } : { w: s.w, h: s.h };
}

/** "30 × 40 cm" (or "40 × 30 cm" sideways). */
export function sizeLabel(p: Pick<PosterOptions, "size" | "landscape">) {
  const { w, h } = posterDims(p);
  return `${w} × ${h} cm`;
}

/** One line for the bag and the order: "30 × 40 cm, black frame". */
export const posterLabel = (p: PosterOptions) => `${sizeLabel(p)}, ${posterFrame(p.frame).label.toLowerCase()}`;

/** Pixels per inch a picture prints at on this poster (the picture covers the whole print). */
export function printPpi(img: { width: number; height: number }, p: Pick<PosterOptions, "size" | "landscape">) {
  const { w, h } = posterDims(p);
  // The picture is cropped to fill, so the tighter side decides
  return Math.min(img.width / (w / 2.54), img.height / (h / 2.54));
}

/** Pictures wider than tall hang sideways by default. */
export const landscapeFor = (img?: { width: number; height: number } | null) => !!img && img.width > img.height * 1.05;
