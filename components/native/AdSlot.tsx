"use client";

// The one house ad a free library page carries. It labels itself as an ad,
// says in one line what removes it, and renders nothing for a signed-in Pro
// visitor — the plan comes from the server (GET /api/auth/me), so the
// "ad-free pages" Pro entitlement is real, not copy.
import { useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

export function AdSlot({ id = "library-ad", t }: { id?: string; t: UiStrings }) {
  const [plan, setPlan] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { plan?: string | null } | null) => {
        if (alive) setPlan(d?.plan ?? null);
      })
      .catch(() => {
        if (alive) setPlan(null);
      });
    return () => {
      alive = false;
    };
  }, []);
  const isPro = plan === "pro" || plan === "pro-annual";
  if (plan === undefined || isPro) return null;
  return (
    <aside className="ad-slot" id={id} aria-label={t.adLabel}>
      <div className="container">
      <span className="ad-label">{t.adLabel}</span>
      <p className="ad-line">
        {t.adLine}{" "}
        <a className="quiet-link" href="/pricing/">
          {t.adPlansLink}
        </a>
      </p>
      </div>
    </aside>
  );
}
