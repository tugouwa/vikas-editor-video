"use client";

import { useState, type ReactNode } from "react";
import type { UiStrings } from "@/lib/ui-strings";

/** Checkout call to action. The site launches free first: until the owner
 * connects the payment platform there is nothing to buy, so every paid plan's
 * button keeps its shape, fades, and says so — no checkout link is rendered.
 * When payments turn on, this renders the real checkout anchor again. */
export function CheckoutLink({ t }: { t: UiStrings }) {
  return (
    <button type="button" className="btn btn-primary" aria-disabled="true" data-soon="checkout">
      {t.checkoutSoon}
    </button>
  );
}

/** Monthly/annual billing toggle. Both card sets stay in the HTML; the
 * attribute on the wrapper decides which set is on show. Opens on monthly. */
export function BillingSwitch({ t, children }: { t: UiStrings; children: ReactNode }) {
  const [billing, setBilling] = useState<"month" | "year">("month");
  return (
    <>
      <div className="billing-toggle" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={billing === "month"} onClick={() => setBilling("month")}>
          {t.billingMonth}
        </button>
        <button type="button" aria-pressed={billing === "year"} onClick={() => setBilling("year")}>
          {t.billingYear}
        </button>
      </div>
      <div data-billing={billing} style={{ marginTop: "var(--s4)" }}>
        {children}
      </div>
    </>
  );
}
