import { PLAIN_BASES } from "@/config/customization";
import { POSTER_FROM_PRICE } from "@/config/posters";
import { COMPARE_AT, modelSurcharge, PRICING } from "@/config/pricing";
import { SITE } from "@/config/site";
import { posterPrice } from "./posters";
import type { CartLine, Category, CustomCategory, Product } from "./types";

export const CATEGORY_LABEL: Record<Category, { one: string; many: string }> = {
  tote: { one: "Tote bag", many: "Tote bags" },
  case: { one: "Phone case", many: "Phone cases" },
  poster: { one: "Poster", many: "Posters" },
};

/**
 * The two blank products customers design in the customizer. They're built
 * in (not managed in the dashboard) and priced from config/pricing.ts.
 */
export const CUSTOM_BASES: Record<CustomCategory, Product> = {
  tote: {
    id: "your-tote",
    slug: "your-tote",
    name: "Your Tote",
    category: "tote",
    tagline: "Your artwork, your words, exactly where you want them.",
    description: "Upload your own design, add text, and place everything on a plain tote.",
    price: PRICING.customBase.tote,
    images: [],
    stage: "#FFD1E4",
    stageInk: "#2B1140",
    models: [],
    isNew: false,
    published: true,
    createdAt: "",
    updatedAt: "",
    customOnly: true,
  },
  case: {
    id: "your-case",
    slug: "your-case",
    name: "Your Case",
    category: "case",
    tagline: "Your artwork, your words, exactly where you want them.",
    description: "Upload your own design, add text, and place everything on a plain case.",
    price: PRICING.customBase.case,
    images: [],
    stage: "#FFD1E4",
    stageInk: "#2B1140",
    // Every listed model (lib/models.ts)
    models: [],
    isNew: false,
    published: true,
    createdAt: "",
    updatedAt: "",
    customOnly: true,
  },
};

/** "Your poster": a blank canvas the customer puts their own picture on, from the poster wall. */
export const CUSTOM_POSTER: Product = {
  id: "your-poster",
  slug: "your-poster",
  name: "Your poster",
  category: "poster",
  tagline: "Your picture, printed and framed for your wall.",
  description: "Upload any picture, choose the size and frame, and see it on the wall before you order.",
  price: POSTER_FROM_PRICE,
  images: [],
  stage: "#9AF0C8",
  stageInk: "#2B1140",
  models: [],
  isNew: false,
  published: true,
  createdAt: "",
  updatedAt: "",
  customOnly: true,
};

/** Blank products customers make their own: shown last in the shop. */
export const BLANK_PRODUCTS: Product[] = [
  ...(SITE.hideTotes ? [] : [CUSTOM_BASES.tote]),
  CUSTOM_BASES.case,
  CUSTOM_POSTER,
];

export const isCustomCategory = (c: Category): c is CustomCategory => c === "tote" || c === "case";

/** Where a product opens: blanks open where they're made. */
export const productHref = (product: Product) =>
  product.customOnly
    ? product.category === "poster"
      ? "/posters"
      : `/customize?product=${product.category}`
    : `/shop/${product.slug}`;

export function findProduct(products: Product[], slug: string): Product | undefined {
  return (
    products.find((p) => p.slug === slug) ??
    Object.values(CUSTOM_BASES).find((p) => p.slug === slug) ??
    (slug === CUSTOM_POSTER.slug ? CUSTOM_POSTER : undefined)
  );
}

/** Unit price of a cart line in minor units, or null if it can't be priced. */
export function linePrice(line: CartLine, products: Product[]): number | null {
  const product = findProduct(products, line.slug);
  if (!product) return null;
  if (product.category === "poster") return line.poster ? posterPrice(line.poster.size) : null;
  const surcharge = product.category === "case" ? modelSurcharge(line.variant) : 0;
  return product.price + surcharge + (line.custom ? PRICING.customizationFee[product.category] : 0);
}

/**
 * The crossed-out "was" price for a product, plain or customized, or null
 * when there's none. Phones with a surcharge (iPhone 17 Pro…) add it here too.
 */
export function wasPrice(category: Category, custom = false, model?: string) {
  if (category !== "case") return null;
  return (custom ? COMPARE_AT.customCase : COMPARE_AT.case) + modelSurcharge(model);
}

/** Totes that can't be ordered yet (SITE.totesComingSoon). */
export const comingSoon = (category: Category) => category === "tote" && SITE.totesComingSoon;

/** Colour of the plain product a custom design is printed on. */
export function colorForBase(baseId: string, category: CustomCategory) {
  return (PLAIN_BASES[category].find((b) => b.id === baseId) ?? PLAIN_BASES[category][0]).color;
}
