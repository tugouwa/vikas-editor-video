"use client";

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { UiStrings } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";

// Shared panel for the Pro-walled archive routes, outside the free 7-day
// window. Free first: with no sign-in there is no session to check, so the
// lock is the only state this panel renders. The signed-in unlock state
// (plan from /api/auth/me, CTA to the account page) returns with the change
// that turns sign-in and billing on.
function LockPanel({ t }: { t: UiStrings }) {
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
