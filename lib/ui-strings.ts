// Every word the site's own chrome, tool and forms write for a visitor lives
// here, keyed — pages pass these to client components as props; client code
// never hard-codes visitor-facing copy and never imports lib/site-config.

export type UiStrings = {
  skip: string;
  menuOpen: string;
  menuClose: string;
  signIn: string;
  signInSoon: string;
  checkoutSoon: string;
  brandTag: string;
  tableChecked: string;
  statusWorking: string;
  statusExpired: string;
  statusUnconfirmed: string;
  getPro: string;

  grabTitle: string;
  grabTypeLabel: string;
  grabSearchLabel: string;
  grabSearchPlaceholder: string;
  grabIdle: string;
  grabAction: string;
  grabWorking: string;
  grabValidation: string;
  grabEmpty: string;
  grabNoList: string;
  grabChooseList: string;
  grabError: string;
  grabNoMatch: string;
  grabNoQuery: string;
  grabCountOne: string;
  grabCountMany: string;
  grabChecked: string;
  grabArchiveLine: string;
  grabArchiveLink: string;
  grabArchiveBrowse: string;

  copy: string;
  copied: string;
  copyPrompt: string;
  copyBio: string;
  openCapcut: string;
  capcutNote: string;
  adPlansLink: string;
  copyAllPlansLink: string;
  copyAllError: string;
  trendFilterLabel: string;
  trendFilterAll: string;
  archiveLink: string;
  vnNote: string;
  archiveUnlockTitle: string;
  archiveUnlockBody: string;
  archiveUnlockCta: string;
  archiveLockTitle: string;
  archiveLockBody: string;
  archiveLockFreeLine: string;
  archiveLockCta: string;
  archiveLockSecondary: string;
  archiveLockSignInNote: string;
  archiveIntroLine: string;
  source: string;
  qrShow: string;
  qrHide: string;
  qrCaption: string;
  qrNote: string;
  previewAlt: string;
  stepsTitle: string;
  entryStep1: string;
  entryStep2: string;
  entryStep3: string;
  entryStep4: string;
  openVn: string;
  trendLabel: string;
  newThisWeek: string;
  trendAll: string;
  copyAllPro: string;
  copyAllLocked: string;
  copyAllDone: string;
  copyAllCheck: string;
  copyAllSignIn: string;
  proLink: string;
  weeklyGrabs: string;

  adLabel: string;
  adLine: string;

  archiveTitle: string;
  archiveBody: string;
  archiveFreeLine: string;
  archiveWhat: string;
  archiveSignIn: string;
  archivePricing: string;

  signInNotReadyTitle: string;
  signInNotReadyBody: string;
  signInNotReadyBody2: string;
  signInNotReadyHome: string;

  digestHeading: string;
  digestNotConnected: string;
  digestConnected: string;

  contactTitle: string;
  contactIntro: string;
  emailLabel: string;
  emailPlaceholder: string;
  subjectLabel: string;
  messageLabel: string;
  messagePlaceholder: string;
  send: string;
  sending: string;
  sentOk: string;
  sentFail: string;
  sentNetwork: string;

  billingMonth: string;
  billingYear: string;
  perMonth: string;
  firstMonth: string;
  thenLine: string;
  billedYearly: string;
  saveYearly: string;
  freePrice: string;
  comingSoon: string;
  managePortal: string;
  checkoutPro: string;

  accountLoading: string;
  accountSignedInAs: string;
  accountPlan: string;
  accountNoPlan: string;
  accountRenews: string;
  accountPortal: string;
  accountSignedOut: string;

  openList: string;
  sealChecked: string;

  faqHeading: string;
  legalUpdated: string;
  actionHome: string;
  homeTagline: string;
  actionCapcut: string;
  actionVn: string;
  actionPrompts: string;
  actionBios: string;
  actionNote: string;
  closingCta: string;
  planBadge: string;
  freeCta: string;
  showPrompt: string;
  hidePrompt: string;

  reelTitle: string;
  reelPhotosLabel: string;
  reelPhotosHint: string;
  reelChoose: string;
  reelTplLabel: string;
  reelTplCountdown: string;
  reelTplFireworks: string;
  reelTplParty: string;
  reelNotReady: string;
  reelFrameNote: string;
  reelReady: string;
  reelWorking: string;
  reelStageReading: string;
  reelStageRendering: string;
  reelStageEncoding: string;
  reelPrivacy: string;
  reelResultMeta: string;
  reelDownload: string;
  reelMakeAnother: string;
  reelErrorRead: string;
  reelErrorRender: string;
  reelErrorEncode: string;
  reelStageValidating: string;
  reelMinWarn: string;
  reelAudioNote: string;
  reelSilentNote: string;
  reelWebmFallback: string;
  reelMp4Fallback: string;
  reelTrySample: string;
};

export const uiStringsEn: UiStrings = {
  skip: "Skip to content",
  menuOpen: "Menu",
  menuClose: "Close menu",
  signIn: "Sign in",
  signInSoon: "Sign-in coming soon",
  checkoutSoon: "Checkout coming soon",
  brandTag: "Verified templates, codes & prompts",
  tableChecked: "Table last checked",
  statusWorking: "Working",
  statusExpired: "Expired",
  statusUnconfirmed: "Unconfirmed",
  getPro: "Get Pro",

  grabTitle: "Verified entry finder",
  grabTypeLabel: "Which list?",
  grabSearchLabel: "Search",
  grabSearchPlaceholder: "Search a style, occasion or trend",
  grabIdle: "Every entry below was checked and dated this week — search or just browse.",
  grabAction: "Show this week's entries",
  grabWorking: "Reading this week's library…",
  grabValidation: "Pick what you need first",
  grabEmpty: "This week's list is being re-checked. Check back in a day, or grab one of the entries below.",
  grabNoList: "No list chosen — pick one above, then press Show to see the checked entries.",
  grabChooseList: "Choose a list…",
  grabError: "Something went wrong reading the library. Try that search once more.",
  grabNoMatch: "No entry matches “{q}” in this week's list. Try another style or name.",
  grabNoQuery: "The search box is empty — type a style or a name, then press again to see this week's matches.",
  grabCountOne: "1 entry shown",
  grabCountMany: "{n} entries shown",
  grabChecked: "last checked {date}",
  grabArchiveLine: "Free covers the last 7 days; the 365-day archive is Pro.",
  grabArchiveLink: "See what Pro adds",
  grabArchiveBrowse: "Browse the archive",

  copy: "Copy",
  copied: "Copied ✓",
  copyPrompt: "Copy prompt",
  copyBio: "Copy bio",
  openCapcut: "Open in CapCut",
  capcutNote: "Every CapCut link on this page opens that template's official page in the CapCut mobile app — not on desktop.",
  adPlansLink: "See Pro plans",
  copyAllPlansLink: "See Pro plans",
  copyAllError: "Could not copy the pack — try again.",
  trendFilterLabel: "Filter by trend",
  trendFilterAll: "All trends",
  archiveLink: "Browse the archive",
  vnNote: "Opens VN’s official template page — tap Use template and the edit drops straight into your VN app.",
  archiveUnlockTitle: "You are a Pro member",
  archiveUnlockBody: "The full archive is open on your plan: every verified entry since the site started, not only this week’s list.",
  archiveUnlockCta: "Open the archive",
  archiveLockTitle: "Locked — the archive opens with Pro",
  archiveLockBody: "This archive section sits outside the free window. Free always covers the last 7 days of verified entries; the full 365-day archive is part of Pro.",
  archiveLockFreeLine: "This week’s entries stay free on the library pages — no account needed.",
  archiveLockCta: "See Pro plans",
  archiveLockSecondary: "Back to this week’s free list",
  archiveLockSignInNote: "Already have Pro? Sign in on the account page and this page opens up.",
  archiveIntroLine: "Out-of-window entries live here: free keeps the last 7 days, Pro opens all 365 days.",
  source: "Source",
  qrShow: "Show QR",
  qrHide: "Hide QR",
  qrCaption: "Scan to open this exact template in VN",
  qrNote: "This QR carries the template's own official VN share page — scan it with your phone camera and the template opens; tap “Use template” to drop it into your VN edit.",
  previewAlt: "Silent looping preview of this style",
  stepsTitle: "From this entry to a finished reel, without a watermark:",
  entryStep1: "Open the entry's own page and tap Use (this picks the style; it never adds an app watermark).",
  entryStep2: "In the app, drop in your own photos — the template's shots are placeholders.",
  entryStep3: "Export at 1080p; the exported file is watermark-free.",
  entryStep4: "Or skip the app: make the reel here with the reel maker — it exports MP4 with no watermark and no sign-in.",
  openVn: "Open VN's template page",
  trendLabel: "Trend",
  newThisWeek: "New this week",
  trendAll: "All trends",
  copyAllPro: "Copy all {n} prompts (Pro)",
  copyAllLocked: "Full-pack copy unlocks with Pro",
  copyAllDone: "Pack copied — {n} prompts",
  copyAllCheck: "Checking your plan…",
  copyAllSignIn: "Sign in first — full-pack copy is a Pro feature",
  proLink: "See Pro plans",
  weeklyGrabs: "{n} grabs this week",

  adLabel: "Ad",
  adLine: "Pro turns these library pages ad-free.",

  archiveTitle: "Locked — the archive opens with Pro",
  archiveBody: "The entry you asked for sits outside the free 7-day window. Free always covers everything verified in the last 7 days; the full 365-day verified archive is part of Pro.",
  archiveFreeLine: "Free always covers the last 7 days of verified entries.",
  archiveWhat: "What the archive holds",
  archiveSignIn: "Sign in",
  archivePricing: "See Pro plans",

  signInNotReadyTitle: "Sign-in is not set up yet",
  signInNotReadyBody: "This site's Google sign-in has not been connected yet, so nobody can sign in at the moment — the button you pressed leads here until it is.",
  signInNotReadyBody2: "Nothing on the free lists needs an account: grab what you came for and go make.",
  signInNotReadyHome: "Back to the free lists",

  digestHeading: "Weekly verified digest",
  digestNotConnected: "Not connected yet — the weekly digest starts sending to active Pro subscribers as soon as the mail provider is wired up. Your Pro archive access works from day one.",
  digestConnected: "Connected — active Pro subscribers receive the digest every Monday.",

  contactTitle: "Send a message",
  contactIntro: "It reaches the site owner directly — no ticket system in between.",
  emailLabel: "Your email",
  emailPlaceholder: "you@example.com",
  subjectLabel: "What is it about",
  messageLabel: "Your message",
  messagePlaceholder: "Which link or code is dead, which page you were on, and anything else that helps.",
  send: "Send message",
  sending: "Sending…",
  sentOk: "Sent — the message is stored and the site owner reads it. A reply normally arrives within three working days.",
  sentFail: "That did not go through. Please try again in a moment.",
  sentNetwork: "No connection reached the site. Check your network and try again.",

  billingMonth: "Monthly",
  billingYear: "Yearly",
  perMonth: "/month",
  firstMonth: "first month",
  thenLine: "then $3.99/mo",
  billedYearly: "billed $39.99 yearly",
  saveYearly: "save about 16%",
  freePrice: "$0",
  comingSoon: "Sign-in coming soon",
  managePortal: "Manage or cancel your plan",
  checkoutPro: "Get Pro",

  accountLoading: "Checking your account…",
  accountSignedInAs: "Signed in as",
  accountPlan: "Your plan",
  accountNoPlan: "No plan yet — Pro starts whenever you want it.",
  accountRenews: "Renews",
  accountPortal: "Manage or cancel your plan",
  accountSignedOut: "Nothing here needs an account yet: every list, code and prompt on this site works without one. Your plan and billing will appear here once sign-in arrives.",

  openList: "Open the list",
  sealChecked: "Checked {date}",

  faqHeading: "Frequently asked questions",
  legalUpdated: "Last updated",
  actionHome: "Grab this week's verified entries",
  homeTagline: "Make the reel before the ball drops.",
  actionCapcut: "Open today's CapCut templates",
  actionVn: "Scan today's VN codes",
  actionPrompts: "Copy a photo prompt now",
  actionBios: "Copy a bio now",
  actionNote: "The lists stay free — grab what you came for, then go make.",
  closingCta: "Show this week's entries",
  planBadge: "Most picked",
  freeCta: "Start with the free lists",
  showPrompt: "Show the full prompt",
  hidePrompt: "Hide the prompt",

  reelTitle: "Festival reel maker",
  reelPhotosLabel: "Add 4–12 photos",
  reelPhotosHint: "JPG or PNG from your device. They never leave it.",
  reelChoose: "Choose photos",
  reelTplLabel: "Template",
  reelTplCountdown: "New Year countdown",
  reelTplFireworks: "Fireworks",
  reelTplParty: "Party",
  reelNotReady: "Add 4 photos to preview",
  reelFrameNote: "Your reel renders here",
  reelReady: "Export video",
  reelWorking: "Exporting…",
  reelStageReading: "Reading your photos",
  reelStageRendering: "Drawing frames",
  reelStageEncoding: "Encoding the video",
  reelPrivacy: "Photos and rendering stay in your browser. Nothing is uploaded.",
  reelResultMeta: "720 × 1280 · 30 fps · no watermark",
  reelDownload: "Download reel",
  reelMakeAnother: "Start over",
  reelErrorRead: "One of those files is not an image we can read. Use JPG or PNG photos.",
  reelErrorRender: "Your browser could not finish the video. Try fewer photos, or a Chromium browser.",
  reelErrorEncode:
    "This browser has no video encoder available, so the reel cannot be made here. Try Chrome, Edge or Firefox — they export the same reel, with sound.",
  reelStageValidating: "Checking the file",
  reelMinWarn: "A reel needs at least 4 photos, so nothing was exported. Add more photos (4 to 12), or press “Try with sample photos”.",
  reelAudioNote: "Includes a light generated music bed — swap in trending audio when you post.",
  reelSilentNote: "Encoded without sound on this browser; the picture is the full reel.",
  reelWebmFallback: "Your browser cannot produce MP4. The WebM below is the same reel and plays in Chrome, Edge and Firefox.",
  reelMp4Fallback: "This browser cannot record WebM. The MP4 above is the same reel.",
  reelTrySample: "Try with sample photos",
};

export function uiStringsFor(_language: string): UiStrings {
  return uiStringsEn;
}
