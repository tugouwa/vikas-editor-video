import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPolicyPage from "./RefundPolicyPage";
import TermsPage from "./TermsPage";
import VikashEditorPage from "./VikashEditorPage";
import VikeshEditorPage from "./VikeshEditorPage";
import BikashEditorPage from "./BikashEditorPage";
import AiLyricVideoMakerPage from "./AiLyricVideoMakerPage";
import InstagramTextVideoPage from "./InstagramTextVideoPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund-policy/": RefundPolicyPage,
  // Short spelling of the refund policy: a real exported alias page whose
  // canonical points at /refund-policy/, so the footer's /refund link and
  // the search-console spelling both answer 200 instead of 404.
  "/refund/": RefundPolicyPage,
  "/terms/": TermsPage,
  "/vikash-editor/": VikashEditorPage,
  "/vikesh-editor/": VikeshEditorPage,
  "/bikash-editor-video/": BikashEditorPage,
  "/ai-lyric-video-maker/": AiLyricVideoMakerPage,
  "/instagram-text-video/": InstagramTextVideoPage,
};
