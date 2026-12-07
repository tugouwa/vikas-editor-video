"use client";

/**
 * Fires one page_view to the site's own first-party sink (/api/_site/events,
 * via lib/track.ts) for every page a visitor sees: the first load and each
 * client-side navigation, because the effect re-runs whenever the pathname
 * changes. Renders nothing. Unlike AnalyticsTags this is the site's own
 * measurement, not a vendor tag, so it runs in every build — a preview just
 * records into the same site-owned sink the visitor's actions already do.
 */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/lib/track";

export default function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname) trackPageView();
  }, [pathname]);

  return null;
}
