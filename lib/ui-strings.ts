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
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skipLabel: "Skip to content",
  menuLabel: "Menu",
  closeLabel: "Close menu",
  homeLabel: "Home",

  // Lyric video maker
  toolRegionLabel: "Lyric video maker",
  lyricsLabel: "Your lyrics",
  lyricsPlaceholder: "Paste your lines here: one line per screen…",
  lyricsHint: "One line per screen.",
  lineCount: "{count} lines ready",
  audioLabel: "Your song (optional)",
  lengthLabel: "Video length in seconds (used when no audio)",
  lengthHint: "No song? Set the length.",
  captionCount: "{count} captions",
  audioHint: "MP3, M4A or WAV (optional).",
  audioChosen: "Using your song: {name}",
  beatLabel: "Beat",
  beatHint: "No song? The lines ride a built-in beat.",
  styleLabel: "Text style",
  makeReady: "Make my lyric video",
  makeNeedLyrics: "Paste your lyrics first",
  workingLabel: "Rendering your video…",
  progressAria: "Rendering progress",
  stageLyrics: "Timing your lines",
  stageDraw: "Drawing the frames",
  stageRecord: "Recording the video",
  previewLabel: "9:16 preview",
  play: "Play preview",
  pause: "Pause preview",
  seekLabel: "Preview position",
  exportLabel: "Download MP4",
  exportWorking: "Recording… {percent}%",
  resetLabel: "Start over",
  resultNote: "Rendered on your device · free plan: 1 video",
  errorNoLyrics: "Paste your lyrics first.",
  errorNoAudio: "That file can't be decoded: try an MP3, M4A or WAV.",
  errorNoBeat: "Pick a beat or add your song.",
  errorExport: "The recording didn't finish. Try again.",
  exampleLabel: "Try with sample lyrics",
  exampleCredit: "Sample lyrics written for this site's examples, released under CC0 (no rights reserved; free for commercial use and adaptation).",
  trialTitle: "Your free video is used",
  trialWorkaround: "Your last video is still above: download it any time.",
  offerButton: "Try Pro — $9.99 first month",
  offerTerms: "then $15.99/month · cancel anytime",
  offerButtonYear: "Get Pro yearly — $159.90 a year",
  offerTermsYear: "about $13.33 a month · cancel anytime",
  offerBulletArchive: "Project archive: your lyrics and track kept 365 days",
  offerBulletPack: "Everything the free maker does stays yours",
  offerBulletAdFree: "Cancel anytime",
  seePricing: "See pricing",

  // Template switch on the lyric-video variant pages
  templatesLabel: "Templates",
  templateSlowSong: "Slow song",
  templateClubDrop: "Club drop",
  templateNightDrive: "Night drive",
  templateNote: "Sets the beat and text style; your lyrics stay.",
  relatedLabel: "Related pages",

  // Contact form
  contactHeading: "Send us a message",
  contactIntro: "Questions about the tool, a plan or a charge: write here and we reply by email.",
  emailLabel: "Your email",
  emailPlaceholder: "you@example.com",
  messageLabel: "Your message",
  messagePlaceholder: "What do you need help with?",
  sendLabel: "Send message",
  statusSending: "Sending…",
  statusStored: "Message received: we'll reply to your email.",
  statusError: "That didn't send. Check your connection and try again.",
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
