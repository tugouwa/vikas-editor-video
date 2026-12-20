"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Asks the site's own Worker (GET /api/pay/plan) whether payments are
 * connected. Checks the element [data-shipsite-pay-ready] for the honest
 * answer: false until the endpoint says ready, never a guess.
 */
export function usePayPlan() {
  const [state, setState] = useState<"checking" | "ready" | "not-ready">("checking");
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const host = document.querySelector("[data-shipsite-pay-ready]");
        const ready = host?.getAttribute("data-shipsite-pay-ready");
        if (host && ready === "true") {
          if (!cancelled) setState("ready");
          return;
        }
        if (host && ready === "false") {
          if (!cancelled) setState("not-ready");
          return;
        }
        const answer = await fetch("/api/pay/plan", { headers: { accept: "application/json" } });
        const data = await answer.json().catch(() => null);
        if (!cancelled) {
          if (answer.ok && data && (data.ready === true || data.sign_in_ready === true)) {
            setState("ready");
          } else {
            setState("not-ready");
          }
        }
      } catch {
        if (!cancelled) setState("not-ready");
      } finally {
        if (!cancelled) setChecked(true);
      }
    }
    check();
    return () => {
      cancelled = true;
    };
  }, []);

  return { state, checked };
}

/**
 * Wraps a checkout call to action. Keeps its data-shipsite-checkout hook and
 * shows "coming soon" until /api/pay/plan reports payments are ready, then
 * links to the checkout route. A sale that cannot complete is never a link.
 */
export function PayControls({
  children,
  className,
  checkoutPath,
  label,
}: {
  children?: ReactNode;
  className?: string;
  checkoutPath: string;
  label: string;
}) {
  const { state } = usePayPlan();
  if (state === "ready") {
    return (
      <a
        data-shipsite-checkout
        className={className}
        href={checkoutPath}
        aria-label={label}
      >
        {children ?? label}
      </a>
    );
  }
  return (
    <span
      data-shipsite-checkout
      className={className}
      aria-disabled="true"
      title="Payments are coming soon"
      style={{ opacity: 0.55, cursor: "default" }}
    >
      {children ?? label} · coming soon
    </span>
  );
}
