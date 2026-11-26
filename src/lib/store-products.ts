import { SITE } from "@/config/site";
import { SAMPLE_PRODUCTS } from "@/data/samples";
import type { Product } from "./types";

/** Hidden categories (SITE.hideTotes) never reach the storefront. */
const shown = (p: Product) => !(SITE.hideTotes && p.category === "tote");

/** Real products a customer can see: published, with at least one photo, in a category that's shown. */
export const liveProducts = (all: Product[]) => all.filter((p) => p.published && p.images.length > 0 && shown(p));

/**
 * What the storefront shows: your published products, or, until the first
 * one is published, the built-in samples so the store never looks empty.
 */
export function storefrontProducts(all: Product[]): Product[] {
  const live = liveProducts(all);
  return live.length ? live : SAMPLE_PRODUCTS.filter(shown);
}
