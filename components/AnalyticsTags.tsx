"use client";

// The owner's analytics tags (lib/site-config.json, key analyticsTags),
// loaded on the production build only — never on a preview. The component
// renders nothing: a single effect appends each vendor's script to
// document.head. Every id comes from the config (Shipsite keeps
// analyticsTags current), never from a hard-coded value or an env var, so a
// later id change needs no code change here.
import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

type PlausibleTags = { src?: string; domain?: string };
type AnalyticsTagsConfig = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: PlausibleTags;
};

type AnalyticsWindow = typeof window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

function appendScript(src: string, attrs?: Record<string, string>) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  if (attrs) {
    for (const [name, value] of Object.entries(attrs)) {
      script.setAttribute(name, value);
    }
  }
  document.head.appendChild(script);
}

export default function AnalyticsTags() {
  useEffect(() => {
    // Production build only: a preview build never loads analytics.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (
      siteConfig as typeof siteConfig & { analyticsTags?: AnalyticsTagsConfig }
    ).analyticsTags;
    if (!tags) return;

    const w = window as AnalyticsWindow;

    // GA4 (gtag.js): bootstrap in code, then the loader script.
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      // eslint-disable-next-line prefer-rest-params
      w.gtag = function gtag() {
        w.dataLayer!.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Microsoft Clarity.
    if (tags.clarity) {
      w.clarity =
        w.clarity ||
        // eslint-disable-next-line prefer-rest-params
        function clarity() {
          (w.clarity!.q = w.clarity!.q || []).push(arguments);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Google Tag Manager.
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Cloudflare Web Analytics.
    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible: the src is read from the config, never written here. An
    // invalid or non-https address is skipped, never appended.
    if (tags.plausible?.src) {
      try {
        const src = new URL(tags.plausible.src);
        if (src.protocol === "https:") {
          appendScript(
            tags.plausible.src,
            tags.plausible.domain ? { "data-domain": tags.plausible.domain } : undefined,
          );
        }
      } catch {
        // An unparseable src contributes no script.
      }
    }
  }, []);

  return null;
}
