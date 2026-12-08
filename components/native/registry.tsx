import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AiPhotoPromptsPage from "./AiPhotoPromptsPage";
import AiPhotoPromptsGeminiPhotoEditingPromptPage from "./AiPhotoPromptsGeminiPhotoEditingPromptPage";
import AiPhotoPromptsMorningChaiOnTheBalconyPage from "./AiPhotoPromptsMorningChaiOnTheBalconyPage";
import CapcutTemplatesPage from "./CapcutTemplatesPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import InstagramBiosPage from "./InstagramBiosPage";
import NewTrendPage from "./NewTrendPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import ReelMakerPage from "./ReelMakerPage";
import RefundPolicyPage from "./RefundPolicyPage";
import TermsPage from "./TermsPage";
import VnCodesPage from "./VnCodesPage";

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
  "/ai-photo-prompts/": AiPhotoPromptsPage,
  "/ai-photo-prompts/gemini-photo-editing-prompt/": AiPhotoPromptsGeminiPhotoEditingPromptPage,
  "/ai-photo-prompts/morning-chai-on-the-balcony/": AiPhotoPromptsMorningChaiOnTheBalconyPage,
  "/capcut-templates/": CapcutTemplatesPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/instagram-bios/": InstagramBiosPage,
  "/new-trend/": NewTrendPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/reel-maker/": ReelMakerPage,
  "/refund-policy/": RefundPolicyPage,
  "/terms/": TermsPage,
  "/vn-codes/": VnCodesPage,
};

