import { POSTER_FROM_PRICE } from "@/config/posters";
import type { Artwork, Product } from "@/lib/types";

/**
 * SAMPLE POSTERS: illustrated stand-ins for the poster wall until the first
 * real poster is published from the dashboard (Products → Add → Poster).
 * They can be hung on the wall to try it out but can't be ordered, and they
 * disappear as soon as one real poster is live.
 */
const SAMPLES: { slug: string; name: string; art: Artwork }[] = [
  { slug: "sample-poster-big-wink", name: "Big Wink", art: { kind: "bigwink", palette: { base: "#FF4F9A", a: "#FF8DBE", b: "#2B1140", ink: "#2B1140" } } },
  { slug: "sample-poster-daisies", name: "Daisy Field", art: { kind: "daisies", palette: { base: "#9AF0C8", a: "#FFF0F5", b: "#FFC21A", ink: "#2B1140" } } },
  { slug: "sample-poster-stars", name: "Night Stars", art: { kind: "stars", palette: { base: "#2B1140", a: "#FFE15A", b: "#FF8DBE", ink: "#FFF0F5" } } },
  { slug: "sample-poster-cherries", name: "Cherry Pop", art: { kind: "cherries", palette: { base: "#FFE3EE", a: "#FF3B5C", b: "#2FBF71", ink: "#2B1140" } } },
  { slug: "sample-poster-ripple", name: "Ripple", art: { kind: "ripple", palette: { base: "#3D4BFF", a: "#FF8DBE", b: "#FFF0F5", ink: "#2B1140" } } },
  { slug: "sample-poster-sunny", name: "Sunny Side", art: { kind: "sunny", palette: { base: "#9AF0C8", a: "#FFFFFF", b: "#FFC21A", ink: "#2B1140" } } },
];

export const SAMPLE_POSTERS: Product[] = SAMPLES.map((s) => ({
  ...s,
  id: s.slug,
  category: "poster",
  tagline: "",
  description: "",
  price: POSTER_FROM_PRICE,
  images: [],
  stage: "#9AF0C8",
  stageInk: "#2B1140",
  models: [],
  isNew: false,
  published: true,
  createdAt: "",
  updatedAt: "",
  sample: true,
}));
