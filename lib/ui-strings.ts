// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skipToContent: "Skip to content",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  guidesMenu: "Guides",
  // Reel Maker tool
  toolRailName: "Reel Maker",
  toolRailChecked: "Runs in your browser",
  choosePhotos: "Add 4–30 photos",
  choosePhotosBtn: "Choose photos",
  dropHere: "Drop photos here or",
  photosAdded: "{count} photos added",
  transitionLabel: "Transition",
  secondsLabel: "Seconds per photo",
  transitionSlide: "Slide",
  transitionZoom: "Zoom",
  transitionCrossfade: "Crossfade",
  transitionWipe: "Wipe",
  secondsOption: "{n} seconds",
  runReady: "Make my reel",
  runNotReady: "Add at least 4 photos",
  runWorking: "Rendering…",
  progressStage: "Rendering photo {current} of {total}",
  privacyNote: "Your photos never leave this device.",
  sampleLoader: "Try with sample photos",
  errTooFew: "Add at least 4 photos — pick {count} more, or press “Try with sample photos”.",
  errTooMany: "That is more than 30 photos. Pick your best 30 or fewer.",
  errTooLarge: "{name} is over 12 MB. Trim it or pick a smaller photo.",
  errNotImage: "{name} is not a photo this tool can read. Pick JPG, PNG or WebP images.",
  errEncode: "This browser could not encode the reel. Try Chrome or Edge, then render again.",
  errRender: "The render stopped part-way. Press the button to try again.",
  result916: "9:16 reel",
  playReel: "Play reel",
  pauseReel: "Pause reel",
  downloadReel: "Download reel",
  startOver: "Start over",
  freeUsedTitle: "Your free render is used",
  freeUsedBody: "The first render is free. To keep making reels, go Pro.",
  offerButton: "Go Pro — $1.99 first month",
  offerTerms: "then $3.99/month",
  offerBulletA: "The full 365-day verified archive",
  offerBulletB: "Full-pack copy: grab every prompt of a trend in one tap",
  offerBulletC: "Weekly verified digest email",
  waitOfferLine: "Pro renders skip the queue — most reels finish sooner.",
  // contact form
  sending: "Sending…",
  sent: "Message stored. We will reply by email.",
  sendFailed: "That did not go through. Try again, or email the address on this page.",
  formName: "Your name",
  formEmail: "Email for the reply",
  formMessage: "Message",
  formSend: "Send message",
  pricingLink: "Pricing",
  homeLink: "Home",
  freeTrialNote: "Your first render is free. After that, Reel Maker is part of Pro.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
