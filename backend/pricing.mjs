// The plans this site sells, in one place. /api/pay/plan answers them; the
// checkout route maps tier id -> Waffo product; the numbers mirror the
// approved pricing copy (content/pricing.json) exactly and must change with it.

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price_usd: 0,
    period: "month",
    archive_days: 0,
    benefits: [
      "1 free lyric video, full 3-minute MP4 export",
      "No account needed — it runs in your browser",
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
      "Project archive: your lyrics and track kept 365 days",
      "Everything the free maker does stays yours",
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
      "Project archive: your lyrics and track kept 365 days",
      "Everything the free maker does stays yours",
      "Cancel anytime",
    ],
  },
];
