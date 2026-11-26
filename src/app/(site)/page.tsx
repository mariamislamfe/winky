import { CaseFan } from "@/components/home/CaseFan";
import { CustomizeTeaser } from "@/components/home/CustomizeTeaser";
import { FinalCta } from "@/components/home/FinalCta";
import { FreshDrops } from "@/components/home/FreshDrops";
import { Hero } from "@/components/home/Hero";
import { ToteCarousel } from "@/components/home/ToteCarousel";
import { PageBlink } from "@/components/layout/PageBlink";
import { PosterWall } from "@/components/posters/PosterWall";
import { SITE } from "@/config/site";

/**
 * The home journey:
 * gum hero → (the eye swallows the screen) → colour-shifting case hand
 * → mint poster wall (hang posters before buying) → milk customizer → mint sticker sheet
 * → gum wink goodbye.
 */
export default function Home() {
  return (
    <>
      <PageBlink />
      <Hero />
      <CaseFan />
      <PosterWall />
      {!SITE.hideTotes && <ToteCarousel />}
      <CustomizeTeaser />
      <FreshDrops />
      <FinalCta />
    </>
  );
}
