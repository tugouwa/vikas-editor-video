"use client";

// The site's shared chrome: a white header bar on the marigold board and an
// ink footer band. Exports SiteHeader and SiteFooter; every page renders them.
// The header takes the site config itself: it renders config.nav as the
// visible strip (with the four library pages from config.routes), paints
// config.brandLogo as <img className="brand-logo">, and takes aria-current
// from usePathname, or from the optional currentPath a page may pass in.
import { useId, useState } from "react";
import { usePathname } from "next/navigation";
import type { UiStrings } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";

type NavLink = { label: string; href: string };

const LIBRARY_PATHS = ["/capcut-templates/", "/new-trend/", "/vn-codes/", "/ai-photo-prompts/", "/instagram-bios/"];

function norm(p: string): string {
  return p.replace(/\/+$/, "") || "/";
}

function headerNav(config: SiteConfig): NavLink[] {
  const nav: NavLink[] = config.nav ?? [];
  const home = nav.filter((item) => norm(item.href) === "/");
  const rest = nav.filter((item) => norm(item.href) !== "/");
  const library = (config.routes ?? [])
    .filter((route) => LIBRARY_PATHS.map(norm).includes(norm(route.path)))
    .map((route) => ({ label: route.navLabel, href: route.path }));
  return [...home, ...library, ...rest];
}

export function SiteHeader({
  config,
  t,
  currentPath,
}: {
  config: SiteConfig;
  t: UiStrings;
  currentPath?: string;
}) {
  const routePath = usePathname() ?? "/";
  const pathname = currentPath ?? routePath;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const nav = headerNav(config);
  const isActive = (href: string) => norm(pathname) === norm(href);
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skip}
      </a>
      <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="/" aria-label={`${config.brandName} — home`}>
          {config.brandLogo ? (
            <img className="brand-logo" src={config.brandLogo} alt="" width={40} height={40} />
          ) : null}
          <span>
            {config.brandName}
            <span className="tag">{t.brandTag}</span>
          </span>
        </a>
        <nav className="nav-group" aria-label="Main">
          {nav.map((item) => (
            <a key={item.href} className="nav-link" href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <a className="btn btn-primary btn-sm" href="/pricing/">
            {t.getPro}
          </a>
          <button
            type="button"
            className="menu-btn"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
              {open ? (
                <path d="M2 2l14 10M16 2L2 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M1 2h16M1 7h16M1 12h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              )}
            </svg>
            {open ? t.menuClose : t.menuOpen}
          </button>
        </div>
        <div id={panelId} className="menu-panel mobile-nav" data-open={open} onClick={() => setOpen(false)}>
          {nav.map((item) => (
            <a key={item.href} className="nav-link" href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const pathname = usePathname() ?? "/";
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <a className="footer-brand" href="/">
              {config.brandLogo ? (
                <img className="brand-logo" src={config.brandLogo} alt="" width={38} height={38} />
              ) : null}
              {config.brandName}
            </a>
            <p className="footer-note" style={{ marginTop: 14 }}>
              {config.footerNote ?? ""}
            </p>
            {config.contactEmail ? (
              <p className="footer-note" style={{ marginTop: 8 }}>
                <a className="footer-link" href={`mailto:${config.contactEmail}`}>
                  {config.contactEmail}
                </a>
              </p>
            ) : null}
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="footer-h">{group.title}</h2>
              {group.links.map((link) => (
                <a
                  key={link.href + link.label}
                  className="footer-link"
                  href={link.href}
                  aria-current={norm(pathname) === norm(link.href) ? "page" : undefined}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <p className="footer-base">
          © {new Date().getFullYear()} {config.brandName} · Made with{" "}
          <a href="https://shipsite.ai">ShipSite.ai</a>
        </p>
      </div>
    </footer>
  );
}
