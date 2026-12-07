"use client";

/**
 * The owner's analytics measurement, loaded from the site config's
 * analyticsTags (Shipsite keeps that current from the owner's settings, so an
 * id change needs no code change here). Renders nothing: the tags are
 * appended to <head> after hydration, on the production build only — a
 * preview (workers.dev) build must never report to the owner's analytics.
 *
 * Every address this file names is a vendor's own loader endpoint:
 *   GA4       https://www.googletagmanager.com/gtag/js?id=<ga4>
 *   Clarity   https://www.clarity.ms/tag/<clarity>
 *   GTM       https://www.googletagmanager.com/gtm.js?id=<gtm>
 *   Cloudflare https://static.cloudflareinsights.com/beacon.min.js
 *   Plausible the src the config itself carries (analyticsTags.plausible.src).
 * Each tag is loaded only when its key is present in the config. Analytics
 * ids are public identifiers (owner-accounts.md); no secret value is written
 * or read here — every id comes from lib/site-config.json at build time.
 */
import { useEffect } from "react";

export type AnalyticsTagsConfig = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ClarityFn;
  }
}

export default function AnalyticsTags({ tags }: { tags?: AnalyticsTagsConfig }) {
  useEffect(() => {
    // NEXT_PUBLIC_BUILD_ENV is inlined at build time: in a preview compile
    // this is false and the effect does nothing at all.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (!tags) return;

    const appendScript = (src: string, attrs: Record<string, string> = {}, defer = false) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = !defer;
      if (defer) script.defer = true;
      for (const [name, value] of Object.entries(attrs)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (tags.clarity) {
      window.clarity =
        window.clarity ||
        function clarity() {
          const fn = window.clarity as ClarityFn;
          fn.q = fn.q || [];
          fn.q.push(arguments);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible?.src) {
      appendScript(tags.plausible.src, {
        "data-domain": tags.plausible.domain || "",
      }, true);
    }
  }, [tags]);

  return null;
}
