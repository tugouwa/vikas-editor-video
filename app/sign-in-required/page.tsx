import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { SignInRequiredPage } from "@/components/native/UtilityPages";
import { recipeStyles } from "@/components/native/recipe-styles";
import { staticAssetHref } from "@/lib/static-assets";

// Where /api/auth/google/start sends a browser when the owner's Google client
// is not configured yet (backend/api.mjs wantsHtml): an on-site page that says
// sign-in is not set up, never a raw 409 JSON body. Utility route outside
// PageRenderer, so this file renders the full document itself — the root
// layout returns children untouched (app/not-found.tsx holds the explanation).
export const metadata: Metadata = {
  title: "Sign-in is not set up yet — Vikas Editor Video",
  description: "The site owner has not connected Google sign-in yet. Everything on the free weekly list works without an account.",
  robots: { index: false, follow: false },
};

function documentLanguage(raw: string): string {
  const value = (raw || "").trim();
  return /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(value) ? value : "en";
}

export default function SignInRequiredRoute() {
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
        <SignInRequiredPage config={siteConfig} />
      </body>
    </html>
  );
}
