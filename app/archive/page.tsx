import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { ArchivePage } from "@/components/native/UtilityPages";
import { recipeStyles } from "@/components/native/recipe-styles";
import { staticAssetHref } from "@/lib/static-assets";

// Utility route outside PageRenderer, so this file renders the full document
// itself — the root layout returns children untouched (app/not-found.tsx holds
// the full explanation). A route with no <html> fails axe html-has-lang.
export const metadata: Metadata = {
  title: "The out-of-window archive is Pro — Vikas Editor Video",
  description:
    "This week's verified CapCut templates, VN codes and prompt lists stay free. Entries older than 7 days are the Pro archive.",
  robots: { index: false, follow: false },
};

function documentLanguage(raw: string): string {
  const value = (raw || "").trim();
  return /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(value) ? value : "en";
}

export default function ArchiveIndexRoute() {
  const language = documentLanguage(siteConfig.language);
  const recipeStylesHref = staticAssetHref(recipeStyles);
  return (
    <html lang={language}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        {recipeStyles ? (recipeStylesHref ? <link rel="stylesheet" href={recipeStylesHref} /> : <style data-shipsite-sheet="recipe" dangerouslySetInnerHTML={{ __html: recipeStyles }} />) : null}
      </head>
      <body>
        <ArchivePage config={siteConfig} section="all" />
      </body>
    </html>
  );
}
