// Measures /api/pay/plan on the deployed site against backend/pricing.mjs
// (the pricing contract this site's pages mirror).
import { PLANS } from "../backend/pricing.mjs";

const url = process.env.SHIPSITE_URL || "http://localhost:8787";
const res = await fetch(new URL("/api/pay/plan", url));
if (!res.ok) {
  console.log('MEASURE {"name":"pay plans endpoint","ok":false,"value":' + res.status + ',"unit":"http status"}');
  process.exit(1);
}
const body = await res.json();
const plans = Array.isArray(body) ? body : body.plans;
let ok = true;
for (const want of PLANS) {
  const got = (plans || []).find((p) => p.id === want.id);
  if (!got) {
    console.log(`MEASURE {"name":"plan ${want.id} present","ok":false}`);
    ok = false;
    continue;
  }
  const checks = [
    ["price_usd", got.price_usd === want.price_usd, got.price_usd, want.price_usd],
    ["archive_days", got.archive_days === want.archive_days, got.archive_days, want.archive_days],
    ["intro_price_usd", (got.intro_price_usd ?? null) === (want.intro_price_usd ?? null), got.intro_price_usd ?? null, want.intro_price_usd ?? null],
  ];
  for (const [name, pass, value, expected] of checks) {
    console.log(`MEASURE {"name":"plan ${want.id} ${name}","ok":${pass},"value":${JSON.stringify(value)},"unit":"contract ${JSON.stringify(expected)}"}`);
    if (!pass) ok = false;
  }
}
process.exit(ok ? 0 : 1);
