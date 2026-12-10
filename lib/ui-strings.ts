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
  // reel maker
  reelPhotosLabel: "Your photos",
  reelPhotosHint: "Drop 4 to 12 photos here, in the order you want them to appear.",
  reelChoosePhotos: "Choose photos",
  reelPhotosCount: "{count} of 12 photos added",
  reelPhotosRemove: "Remove photo",
  reelTrackLabel: "Your song",
  reelTrackHint: "The song sets the beat — cuts land on its rhythm.",
  reelChooseTrack: "Choose song",
  reelTrackLoaded: "{name} · {duration}",
  reelPresetLabel: "Style",
  reelPresetFestival: "Festival — flash on every beat",
  reelPresetRomantic: "Romantic — soft crossfades",
  reelPresetAttitude: "Attitude — hard cuts, punch zoom",
  reelTrySample: "Try with sample photos",
  reelTrySampleTitle: "Loads four free-to-use sample photos and a sample song.",
  reelPrivacy: "Everything runs in your browser. Your photos and song are never uploaded.",
  reelStartNotReady: "Add {missing} to start",
  reelStartMissingPhotos: "{count} more photo(s)",
  reelStartMissingTrack: "a song",
  reelStartMissingBoth: "{photos} and a song",
  reelStartReady: "Make my reel",
  reelStartAgain: "Make another reel",
  reelStageAnalyzing: "Reading your song…",
  reelStageRendering: "Cutting to the beat…",
  reelStageEncoding: "Encoding the video…",
  reelStageValidating: "Checking the file…",
  reelProgressLabel: "Reel progress",
  reelFreeNote: "Your first reel is free.",
  reelErrorTooFew: "Add at least 4 photos — you have {count}.",
  reelErrorTooMany: "The first 12 photos were kept; remove any you do not want.",
  reelErrorNoTrack: "Add a song to cut to the beat.",
  reelErrorTrackDecode: "That song could not be read. Try an MP3, WAV or M4A file.",
  reelErrorRender: "The reel could not be finished in this browser. Try Chrome or Edge on desktop.",
  reelErrorRetry: "Try again",
  reelResultTitle: "Your reel is ready",
  reelStatBpm: "{bpm} BPM",
  reelStatCuts: "{count} beat cuts",
  reelStatDuration: "{duration}",
  reelStatSize: "{size}",
  reelPlay: "Play",
  reelPause: "Pause",
  reelDownloadMp4: "Download MP4",
  reelDownloadWebm: "Download WebM",
  reelDownloadNote: "The MP4 plays everywhere: WhatsApp, Instagram, YouTube.",
  reelMakingAnother: "Make another reel",
  reelLimitTitle: "You have used your free reel",
  reelLimitFree: "1 free reel",
  reelLimitPaid: "Unlimited reels with Pro",
  reelLimitWorkaround: "Buy Pro to keep making reels — $1.99 for your first month.",
  reelUpgradeLink: "See Pro pricing",
  reelOfferTitle: "Your first reel is free — keep making them with Pro",
  reelOfferBulletUnlimited: "Unlimited reel exports, no watermark, ever",
  reelOfferBulletLength: "Full-length reels from any song",
  reelOfferBulletPriority: "New styles as they land",
  reelOfferTerms: "Then $3.99 per month.",
  reelOfferNotNow: "Not now",
  // chrome
  navMenu: "Menu",
  navClose: "Close menu",
  navHome: "Home",
  navPricing: "Pricing",
  navContact: "Contact",
  navPrivacy: "Privacy Policy",
  navTerms: "Terms of Use",
  navCookies: "Cookie Policy",
  navRefund: "Refund Policy",
  skipToContent: "Skip to content",
  footerNote: "Made for phone-first creators. Your media never leaves your device.",
  footerLegalTitle: "Legal",
  footerSiteTitle: "Site",
  footerPlanBadge: "Free plan",
  // contact form
  contactNameLabel: "Your name (optional)",
  contactEmailLabel: "Your email — the reply goes here",
  contactMessageLabel: "Your message",
  contactIdle: "Nothing sent yet — write below.",
  contactSend: "Send the message",
  contactSending: "Sending…",
  contactStored: "Message stored — the owner will reply to {email}.",
  contactError: "The message could not be stored. Try again in a moment.",
  contactRate: "You have sent several messages just now. Try again in an hour.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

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
