"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setPixelIds, track } from "@/lib/pixel";

/**
 * Meta Pixel for the storefront, with the IDs set in the dashboard: nothing
 * loads when there are none. PageView on the first load and on every page
 * change: the store navigates without full reloads, so Meta's snippet alone
 * would only count the first page.
 */
export function MetaPixel({ ids }: { ids: string[] }) {
  const pathname = usePathname();
  // Set while rendering, so events other components send from their effects already see the IDs
  setPixelIds(ids);
  useEffect(() => {
    track("PageView");
  }, [pathname]);
  return (
    <noscript>
      {ids.map((id) => (
        // eslint-disable-next-line @next/next/no-img-element -- Meta's tracking pixel for visitors without JavaScript
        <img key={id} height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`} />
      ))}
    </noscript>
  );
}
