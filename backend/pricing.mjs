// The plans this site sells, in one place. /api/pay/plan answers them; the
// checkout route maps tier id -> Stripe price; the numbers mirror the approved
// pricing copy (content/pricing.json) exactly and must change with it.

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price_usd: 0,
    period: "month",
    archive_days: 7,
    benefits: [
      "Every entry verified in the last 7 days",
      "Copy, open and scan actions with no account",
    ],
  },
  {
    id: "pro",
    name: "Pro monthly",
    price_usd: 15.99,
    intro_price_usd: 9.99,
    intro_terms: "First month $9.99 for new customers, once",
    period: "month",
    archive_days: 365,
    benefits: [
      "The full 365-day verified archive",
      "Full-pack copy: grab every prompt of a trend in one tap",
      "Weekly verified digest email",
      "Library pages with no ads",
      "Cancel anytime",
    ],
  },
  {
    id: "pro-annual",
    name: "Pro yearly",
    price_usd: 159.9,
    monthly_equivalent_usd: 13.33,
    period: "year",
    archive_days: 365,
    benefits: [
      "The full 365-day verified archive",
      "Full-pack copy: grab every prompt of a trend in one tap",
      "Weekly verified digest email",
      "Library pages with no ads",
      "Two months free against the monthly plan",
    ],
  },
];
