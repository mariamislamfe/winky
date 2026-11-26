import { MetaPixel } from "@/components/analytics/MetaPixel";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CatalogProvider } from "@/components/catalog/CatalogProvider";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { CartProvider } from "@/lib/cart";
import { getStoreProducts } from "@/lib/server/catalog-data";
import { getMetaPixelIds } from "@/lib/server/settings";

/** Storefront shell. Products and Pixel IDs come from the dashboard (cached, refreshed on every save). */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [products, pixelIds] = await Promise.all([getStoreProducts(), getMetaPixelIds()]);
  return (
    <CatalogProvider products={products}>
      <CartProvider>
        {/* First, so the Pixel IDs are set before any page sends an event */}
        <MetaPixel ids={pixelIds} />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CatalogProvider>
  );
}
