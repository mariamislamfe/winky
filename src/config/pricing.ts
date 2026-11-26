import type { CustomCategory } from "@/lib/types";

/**
 * Prices in minor units (piasters): 12000 = EGP 120.
 *
 * Phone cases all cost the same: CASE_PRICE applies to every case, old and
 * new, whatever price is saved on the product in the dashboard. Tote bags
 * get their price from the dashboard.
 */
export const CASE_PRICE = 12000;

export const PRICING = {
  /** Price of the plain tote / case a custom design is printed on */
  customBase: {
    tote: 45000,
    case: CASE_PRICE,
  } satisfies Record<CustomCategory, number>,
  /** Added once per customized item: a custom case is 120 + 30 = EGP 150 */
  customizationFee: {
    tote: 10000,
    case: 3000,
  } satisfies Record<CustomCategory, number>,
} as const;

/**
 * "Was" prices shown crossed out next to the real price, so the offer shows:
 * cases EGP 200 → 120, custom cases EGP 250 → 150. Display only, never charged.
 */
export const COMPARE_AT = { case: 20000, customCase: 25000 } as const;


/**
 * Extra on top of the case price for phones whose cases cost us more:
 * an iPhone 17 / 17 Pro / 17 Pro Max case is 120 + 24 = EGP 144 (custom 174). Applies to the
 * crossed-out "was" price too, so the saving stays the same.
 */
export const MODEL_SURCHARGE: Record<string, number> = {
  "iPhone 17": 2400,
  "iPhone 17 Pro": 2400,
  "iPhone 17 Pro Max": 2400,
};

export const modelSurcharge = (model?: string) => (model ? (MODEL_SURCHARGE[model] ?? 0) : 0);
