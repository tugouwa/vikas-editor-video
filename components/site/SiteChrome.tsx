"use client";

// The site's shared chrome: a styled header (brand, one short nav row, a
// phone menu) and a footer with the site's own link groups. Every page
// renders both; their words come from config.nav / config.footerGroups and
// lib/ui-strings.ts, never from a literal in a page.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const strings: UiStrings = uiStringsFor(config.language);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const activePath = currentPath ?? pathname;
  const isCurrent = (href: string) => {
    const base = activePath?.replace(/\/$/, "") || "";
    const target = href.replace(/\/$/, "");
    return base === target;
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand" aria-label={config.brandName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.brandLogo ?? undefined} alt="" width={30} height={30} className="site-brand-mark" />
          <span className="site-brand-name">{config.brandName}</span>
        </Link>

        <nav className="site-nav" aria-label="Main">
          {config.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="site-nav-link"
              aria-current={isCurrent(item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="site-menu-button"
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? strings.navClose : strings.navMenu}
        </button>
      </div>

      {open ? (
        <nav id="site-mobile-menu" className="site-mobile-menu" aria-label="Menu">
          {config.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="site-mobile-link"
              aria-current={isCurrent(item.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          {config.footerGroups?.flatMap((group) => group.links)
            .filter((link) => !config.nav.some((n) => n.href === link.href))
            .map((link) => (
              <Link key={link.href} href={link.href} className="site-mobile-link" onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            ))}
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const strings: UiStrings = uiStringsFor(config.language);
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        {groups.map((group) => (
          <div key={group.title} className="site-footer-group">
            <h2 className="site-footer-title">{group.title}</h2>
            <ul className="site-footer-links">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="site-footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="site-footer-side">
          <p className="site-footer-plan">{strings.footerPlanBadge}</p>
          <p className="site-footer-note">{config.footerNote ?? strings.footerNote}</p>
        </div>
      </div>
    </footer>
  );
}

export function SkipLink({ label }: { label?: string }) {
  return (
    <a href="#main" className="skip-link">
      {label ?? "Skip to content"}
    </a>
  );
}
