/**
 * Store-wide settings.
 */
export const SITE = {
  name: "WINKY",
  tagline: "Phone cases and posters that wink back.",
  /** ISO 4217 currency code */
  currency: "EGP",
  locale: "en-US",
  maxQuantityPerLine: 10,
  /**
   * Tote bags are shown but can't be ordered yet: they're labelled "Coming
   * soon" everywhere (home, shop, product pages, customizer) and the server
   * refuses them. Set to false to start selling totes.
   */
  totesComingSoon: true,
  /**
   * Hides tote bags from the store completely for now: home, shop, menu,
   * customizer and checkout. Set to false to show them again (labelled
   * "Coming soon" while totesComingSoon is true).
   */
  hideTotes: true,
  /**
   * The store's first Meta Pixel: used until Pixel IDs are saved in the
   * dashboard (Settings), which then decide. Not read anywhere else.
   */
  metaPixelId: "1706272377584823",
} as const;

/** Primary navigation, shared by header, mobile menu and footer. */
export const NAV_LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?category=case", label: "Phone cases" },
  { href: "/posters", label: "Posters" },
  { href: "/customize", label: "Customize" },
] as const;
