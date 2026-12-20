// The plans this site sells, in one place. /api/pay/plan answers them; the
// checkout route maps tier id -> Waffo product; the numbers mirror the
// approved pricing copy (content/pricing.json) exactly and must change with it.

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price_usd: 0,
    period: "month",
    // The allowance numbers every caller gets from /api/pay/plan and every
    // page shows from that answer: archive_days is what the archive route
    // enforces, lyric_videos is the free video allowance.
    archive_days: 0,
    lyric_videos: 1,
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

// One mapping for every checkout request: a plan id plus an optional billing
// period to the tier, period and approved amount to charge, read from the same
// PLANS the /api/pay/plan answer and the pricing page show. /api/pay/checkout
// goes through it and rejects what it will not charge; the offline checkout
// harness (scripts/offline-checkout.mjs) asserts the mapping against this
// contract with a mock provider and no network.
export function resolveCheckoutPlan(planId, period, plans = PLANS) {
  const wanted = typeof period === "string" ? period.trim().toLowerCase() : "";
  const row = plans.find((p) => p.id === planId);
  if (!row || row.id === "free") {
    const paid = plans.filter((p) => p.id !== "free").map((p) => p.id);
    return { ok: false, reason: "unknown_plan", detail: `plan must be ${paid.join(" or ")}` };
  }
  if (wanted && wanted !== row.period) {
    return { ok: false, reason: "wrong_interval", detail: `plan ${row.id} bills ${row.period}ly` };
  }
  const amount = Number(row.price_usd);
  if (!(amount > 0)) {
    return { ok: false, reason: "missing_price", detail: `plan ${row.id} has no approved price to charge` };
  }
  return {
    ok: true,
    tier: row.id,
    period: row.period,
    amount_usd: amount,
    ...(Number(row.intro_price_usd) > 0 ? { intro_price_usd: Number(row.intro_price_usd) } : {}),
    archive_days: row.archive_days,
  };
}
