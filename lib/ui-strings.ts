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
  grabError: string;
  grabCountOne: string;
  grabCountMany: string;
  grabChecked: string;
  grabArchiveLine: string;
  grabArchiveLink: string;

  copy: string;
  copied: string;
  copyPrompt: string;
  copyBio: string;
  openCapcut: string;
  capcutNote: string;
  source: string;
  qrShow: string;
  qrHide: string;
  qrCaption: string;
  qrNote: string;
  openVn: string;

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
  grabError: "Something went wrong reading the library. Try that search once more.",
  grabCountOne: "1 entry shown",
  grabCountMany: "{n} entries shown",
  grabChecked: "last checked {date}",
  grabArchiveLine: "Free covers the last 7 days; the 365-day archive is Pro.",
  grabArchiveLink: "See what Pro adds",

  copy: "Copy",
  copied: "Copied ✓",
  copyPrompt: "Copy prompt",
  copyBio: "Copy bio",
  openCapcut: "Open in CapCut",
  capcutNote: "Opens CapCut's official template gallery — search the style's name there and open the template on your phone; template links finish inside the CapCut app.",
  source: "Source",
  qrShow: "Show QR",
  qrHide: "Hide QR",
  qrCaption: "Scan this inside the VN app",
  qrNote: "A style's working code is posted by its creator. This QR opens VN's own template page — search the style's name there.",
  openVn: "Open VN's template page",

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
};

export function uiStringsFor(_language: string): UiStrings {
  return uiStringsEn;
}
