"use client";

import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { UiStrings } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";

// Shared panel for the two Pro-wall pages: the archive route outside the free
// 7-day window and the account's locked areas. Server-rendered text always
// shows the lock; a signed-in Pro visitor gets the unlock state after the
// session check.
function LockPanel({ t }: { t: UiStrings }) {
  const [plan, setPlan] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPlan(d?.plan?.tier ?? null))
      .catch(() => setPlan(null));
  }, []);
  if (plan === "pro" || plan === "pro-annual") {
    return (
      <div className="lock-panel unlock" data-shipsite-plan={plan}>
        <p className="lock-icon" aria-hidden="true">🔓</p>
        <h2>{t.archiveUnlockTitle}</h2>
        <p className="muted">{t.archiveUnlockBody}</p>
        <div className="lock-actions">
          <a className="btn btn-primary" href="/account/">
            {t.archiveUnlockCta}
          </a>
        </div>
      </div>
    );
  }
  return (
    <div className="lock-panel" data-testid="archive-locked">
      <p className="lock-icon" aria-hidden="true">🔒</p>
      <h2>{t.archiveLockTitle}</h2>
      <p className="muted">{t.archiveLockBody}</p>
      <p className="muted">{t.archiveLockFreeLine}</p>
      <div className="lock-actions">
        <a className="btn btn-primary" href="/pricing/">
          {t.archiveLockCta}
        </a>
        <a className="quiet-link" href="/capcut-templates/">
          {t.archiveLockSecondary}
        </a>
      </div>
      <p className="lock-signin muted">{t.archiveLockSignInNote}</p>
    </div>
  );
}

export function ArchivePage({
  config,
  section,
}: {
  config: SiteConfig;
  section: "capcut-templates" | "all";
}) {
  const t = uiStringsFor("en");
  const h1 =
    section === "capcut-templates"
      ? "The CapCut templates archive is locked"
      : "The archive is locked";
  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
          <section className="hero">
            <div className="container">
              <h1 className="display">{h1}</h1>
              <p className="lead muted">
                {t.archiveIntroLine} <time dateTime="2026-12-02">2 December 2026</time>.
              </p>
            </div>
          </section>
          <section className="section">
            <div className="container">
              <LockPanel t={t} />
            </div>
          </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export function SignInRequiredPage({ config }: { config: SiteConfig }) {
  const t = uiStringsFor("en");
  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
          <section className="hero">
            <div className="container">
              <h1 className="display">{t.signInNotReadyTitle}</h1>
              <p className="lead muted">{t.signInNotReadyBody}</p>
              <div className="lock-actions">
                <a className="btn btn-primary" href="/">
                  {t.signInNotReadyHome}
                </a>
                <a className="quiet-link" href="/pricing/">
                  {t.proLink}
                </a>
              </div>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
