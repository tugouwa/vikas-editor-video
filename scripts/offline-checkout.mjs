// Offline checkout contract harness — no network, no provider calls, no
// secrets. It reads .shipsite/plan/offline-checkout.json (the approved pricing
// contract for offline testing) and asserts the one mapping every checkout
// goes through, backend/pricing.mjs resolveCheckoutPlan, against it with a
// mock provider's fixture plan tables:
//   - the exact mapping of an approved plan id + period to tier, period and
//     amount to charge (intro price included),
//   - rejection of unknown plans, wrong billing periods and missing prices,
//   - when the contract's plans list is empty or missing, rejection tests only.
// Run: node scripts/offline-checkout.mjs
import { readFileSync } from "node:fs";
import { resolveCheckoutPlan, PLANS } from "../backend/pricing.mjs";

let failures = 0;
const check = (label, actual, expected) => {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`ok  ${label}`);
  } else {
    failures += 1;
    console.error(`FAIL ${label}\n  expected ${e}\n  actual   ${a}`);
  }
};
const checkThrows = (label, planId, period, fixture, reason) => {
  const result = resolveCheckoutPlan(planId, period, fixture);
  if (!result.ok && result.reason === reason) {
    console.log(`ok  ${label} -> ${result.reason}`);
  } else {
    failures += 1;
    console.error(`FAIL ${label}: expected rejection ${reason}, got ${JSON.stringify(result)}`);
  }
};

// The contract lives in the plan folder and is read, never shipped.
const contract = JSON.parse(
  readFileSync(new URL("../.shipsite/plan/offline-checkout.json", import.meta.url), "utf8")
);
if (contract.offlineOnly !== true) {
  console.error("FAIL contract is not marked offlineOnly; refusing to run");
  process.exit(1);
}

// Mock provider's fixture tables. Live plans come from the contract when it
// names them; an empty or missing plans list allows rejection tests only.
const contractPlans = Array.isArray(contract.plans) ? contract.plans : [];
const liveFixture =
  contractPlans.length > 0
    ? contractPlans
    : PLANS.map((p) => ({ ...p, price_usd: p.price_usd > 0 ? p.price_usd : undefined }));

// --- Rejections (always run, contract permitting) --------------------------
checkThrows("unknown plan id", "enterprise", "", liveFixture, "unknown_plan");
checkThrows("free tier is never charged", "free", "", liveFixture, "unknown_plan");
checkThrows("wrong period on monthly", "pro", "year", liveFixture, "wrong_interval");
checkThrows("wrong period on annual", "pro-annual", "month", liveFixture, "wrong_interval");
checkThrows("missing price is never charged", "pro", "", [{ id: "pro", name: "Pro", period: "month", archive_days: 365 }], "missing_price");
checkThrows("price of zero is never charged", "pro", "", [{ id: "pro", name: "Pro", period: "month", price_usd: 0, archive_days: 365 }], "missing_price");
checkThrows("empty plans reject everything", "pro", "", [], "unknown_plan");
check("no fixture arg resolves through the shipped PLANS", resolveCheckoutPlan("pro", "month"), {
  ok: true,
  tier: "pro",
  period: "month",
  amount_usd: 15.99,
  intro_price_usd: 9.99,
  archive_days: 365,
});
check("no fixture arg resolves the annual tier", resolveCheckoutPlan("pro-annual", "year"), {
  ok: true,
  tier: "pro-annual",
  period: "year",
  amount_usd: 159.9,
  archive_days: 365,
});

// --- Exact mapping (only when the contract names its plans) ----------------
if (contractPlans.length > 0) {
  for (const p of contractPlans) {
    const got = resolveCheckoutPlan(p.id, p.period);
    check(`mapping ${p.id} (${p.period})`, got, {
      ok: true,
      tier: p.id,
      period: p.period,
      amount_usd: p.price_usd,
      ...(p.intro_price_usd > 0 ? { intro_price_usd: p.intro_price_usd } : {}),
      archive_days: p.archive_days,
    });
  }
} else {
  console.log("ok  contract plans list empty — rejection tests only (hosted checkout not asserted)");
}

console.log(`\noffline-checkout: ${failures === 0 ? "PASS" : "FAIL"} (${failures} failure(s))`);
process.exit(failures === 0 ? 0 : 1);
