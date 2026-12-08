"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import type { UiStrings } from "../../lib/ui-strings";

export type ChromeProps = { config: SiteConfig; t: UiStrings; path?: string; currentPath?: string };

/** Site header: brand left, nav links + Guides menu, Pricing action right;
 *  one short drawer row on a phone. */
export function SiteHeader({ config, t, path, currentPath }: ChromeProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  path = currentPath ?? path ?? pathname ?? "/";
  const primaryNav = ((config.nav ?? []) as { href: string; label: string; navLabel?: string }[]).filter(
    (n) => n.href !== "/" && n.href !== "/pricing/"
  );
  const current = (href: string) =>
    (path === href || (href !== "/" && (path ?? "/").startsWith(href)) ? "page" : undefined);

  return (
    <header className={`site-header${open ? " mobile-open" : ""}`}>
      <div className="container bar">
        <a className="brand" href="/" aria-label={config.brandName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.brandLogo || "/brand/logo.svg"} alt="" width={34} height={34} />
          <span className="name">{config.brandName}</span>
        </a>
        <nav aria-label="Main">
          <ul className="nav-links">
            {primaryNav.length > 3 ? (
              <>
                <li className="nav-item">
                  <a href={primaryNav[0].href} aria-current={current(primaryNav[0].href)}>{primaryNav[0].navLabel ?? primaryNav[0].label}</a>
                  <ul className="nav-menu">
                    {primaryNav.slice(1).map((n) => (
                      <li key={n.href}><a href={n.href}>{n.navLabel ?? n.label}</a></li>
                    ))}
                  </ul>
                </li>
              </>
            ) : (
              primaryNav.map((n: { href: string; label: string; navLabel?: string }) => (
                <li key={n.href}><a href={n.href} aria-current={current(n.href)}>{n.navLabel ?? n.label}</a></li>
              ))
            )}
          </ul>
        </nav>
        <a className="header-cta" href="/pricing/">{t.pricingLink}</a>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? t.closeMenu : t.openMenu}
        </button>
      </div>
      <div id="mobile-menu" className="mobile-menu">
        <a href="/" aria-current={current("/")}>{t.homeLink}</a>
        {(config.nav ?? []).map((n: { href: string; label: string; navLabel?: string }) => (
          <a key={n.href} href={n.href} aria-current={current(n.href)}>{n.navLabel ?? n.label}</a>
        ))}
        <a href="/pricing/">{t.pricingLink}</a>
      </div>
    </header>
  );
}

/** Site footer: three link groups, smallprint with the Pro line. */
export function SiteFooter({ config, t }: ChromeProps) {
  const groups: { title: string; links: { label: string; href: string }[] }[] =
    config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="cols">
          {groups.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.links.map((l) => (
                  <li key={l.href}><a href={l.href}>{l.label}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="smallprint">
          <p style={{ margin: 0 }}>
            {config.footerNote ?? t.freeTrialNote}
          </p>
        </div>
      </div>
    </footer>
  );
}
