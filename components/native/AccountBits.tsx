"use client";

import { useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

/** Google sign-in call to action. The site launches free first: until the
 * owner's Google client is configured there is no sign-in, so the button
 * keeps its shape, fades, and says so — no sign-in link is rendered. When
 * sign-in turns on, this renders the real /api/auth/google/start anchor. */
export function AuthButton({ t }: { t: UiStrings }) {
  return (
    <button type="button" className="btn btn-primary" aria-disabled="true" data-soon="signin">
      {t.signInSoon}
    </button>
  );
}

type MeState = {
  status: "loading" | "out" | "in";
  email?: string;
  planTier?: string | null;
  renews?: string | null;
};

/** The live half of the account page: plan facts once signed in. */
export function AccountLive({ t }: { t: UiStrings }) {
  const [state, setState] = useState<MeState>({ status: "loading" });
  useEffect(() => {
    let on = true;
    fetch("/api/auth/config")
      .then((r) => r.json())
      .then(async (cfg) => {
        if (!cfg.sign_in_ready) {
          if (on) setState({ status: "out" });
          return;
        }
        const me = await fetch("/api/auth/me").then((r) => r.json());
        if (!on) return;
        if (me.signed_in) {
          setState({ status: "in", email: me.email, planTier: me.plan?.tier ?? null, renews: me.plan?.current_period_end ?? null });
        } else {
          setState({ status: "out" });
        }
      })
      .catch(() => {
        if (on) setState({ status: "out" });
      });
    return () => {
      on = false;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <p className="grab-hint" role="status">
        {t.accountLoading}
      </p>
    );
  }
  if (state.status === "out") {
    return <p className="grab-hint">{t.accountSignedOut}</p>;
  }
  return (
    <div className="panel" data-shipsite-plan={state.planTier ?? "free"}>
      <p style={{ margin: 0 }}>
        <strong>{t.accountSignedInAs}</strong> {state.email}
      </p>
      <p style={{ margin: "6px 0 0" }}>
        <strong>{t.accountPlan}</strong> {state.planTier ? state.planTier : t.accountNoPlan}
      </p>
      {state.renews ? (
        <p style={{ margin: "6px 0 0" }}>
          <strong>{t.accountRenews}</strong> <time dateTime={state.renews}>{state.renews}</time>
        </p>
      ) : null}
      <p style={{ margin: "10px 0 0" }}>
        <a className="quiet-link" data-shipsite-billing-portal="" href="/api/pay/portal">
          {t.accountPortal}
        </a>
      </p>
    </div>
  );
}
