"use client";

import { useState, type ReactNode } from "react";

export type BillingSet = { id: string; node: ReactNode };

/** Monthly / annual switch for the pricing page: both sets stay in the HTML; the toggle shows one. */
export function BillingToggle({ labels, sets }: { labels: { month: string; annual: string }; sets: BillingSet[] }) {
  const [billing, setBilling] = useState<"month" | "annual">("month");
  return (
    <div className="billing-toggle">
      <div className="billing-toggle-switch" role="tablist" aria-label="Billing period">
        <button
          type="button"
          role="tab"
          aria-selected={billing === "month"}
          className={billing === "month" ? "is-on" : undefined}
          onClick={() => setBilling("month")}
        >
          {labels.month}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={billing === "annual"}
          className={billing === "annual" ? "is-on" : undefined}
          onClick={() => setBilling("annual")}
        >
          {labels.annual}
        </button>
      </div>
      {sets.map((set) => (
        <div key={set.id} hidden={billing !== set.id ? true : undefined} data-billing={set.id}>
          {set.node}
        </div>
      ))}
    </div>
  );
}
