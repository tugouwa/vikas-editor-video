"use client";
// The site's shared header and footer. Every page renders <SiteHeader/> and
// <SiteFooter/>; the look comes from the site's own tokens in app/globals.css
// (the .chrome classes there). The nav, footer groups and smallprint all come
// from lib/site-config.json (config), so the owner can change them from the
// Studio without touching this file. aria-current comes from usePathname here,
// so no page has to pass its own path.
import { usePathname } from "next/navigation";
import { siteConfig, type SiteConfig } from "@/lib/site-config";
import { AccountArea } from "@/components/AccountArea";

type ChromeProps = {
  config?: SiteConfig;
  /** Unused: aria-current follows usePathname. Kept so callers may pass it. */
  currentPath?: string;
  /** Unused, same as currentPath: callers still pass `path={route.path}`. */
  path?: string;
};

function isCurrent(href: string, path: string | null): boolean {
  if (!path) return false;
  if (href === "/") return path === "/";
  return path === href || path.startsWith(href);
}

export function SiteHeader({ config = siteConfig, currentPath }: ChromeProps) {
  void currentPath;
  const path = usePathname();
  const links = [{ label: "Home", href: "/" }, ...config.nav, ...(config.navGroups ?? []).flatMap((g) => g.items)];
  const seen = new Set<string>();
  const nav = links.filter((l: { href: string }) => (seen.has(l.href) ? false : (seen.add(l.href), true)));
  return (
    <header className="chrome-header">
      <a href="#main" className="chrome-skip">Skip to main content</a>
      <div className="chrome-inner chrome-header-row">
        <a href="/" className="chrome-brand" aria-label={config.brandName}>
          <img src={config.brandLogo ?? "/brand/logo.svg"} alt="" width={34} height={34} className="brand-logo" />
          <span>{config.brandName}</span>
        </a>
        <nav className="chrome-nav" aria-label="Site">
          {nav.map((link) => (
            <a key={link.href} href={link.href} aria-current={isCurrent(link.href, path) ? "page" : undefined}>{link.label}</a>
          ))}
        </nav>
        <a className="btn btn-primary chrome-cta" href="/#maker">Make a lyric video</a>
        {/* Wrapped so the shared small-screen rule can drop the header-row
            account control on very narrow phones (it repeats in the menu
            sheet below), leaving room for brand and menu button. */}
        <span className="chrome-account"><AccountArea layout="menu" /></span>
        <details className="chrome-menu">
          <summary aria-label="Menu"><span aria-hidden="true">☰</span></summary>
          <div className="chrome-menu-sheet">
            {nav.map((link) => (
              <a key={link.href} href={link.href} aria-current={isCurrent(link.href, path) ? "page" : undefined}>{link.label}</a>
            ))}
            <AccountArea layout="list" />
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ config = siteConfig }: ChromeProps) {
  // Every published route must stay reachable from the site chrome (build
  // floor unlinked_pages): config.footerGroups' Product group carries both
  // landing variants, /vikash-editor/ and /vikesh-editor/.
  const groups = config.footerGroups ?? [];
  return (
    <footer className="chrome-footer">
      <div className="chrome-inner chrome-footer-grid">
        {groups.map((group: { title: string; links: { label: string; href: string }[] }) => (
          <div key={group.title} className="chrome-footer-col">
            <p className="chrome-footer-title">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}><a href={link.href}>{link.label}</a></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="chrome-footer-col chrome-footer-brand">
          <p className="chrome-footer-title">{config.brandName}</p>
          <p className="chrome-footer-note">{config.footerNote}</p>
        </div>
      </div>
      <div className="chrome-inner chrome-smallprint">
        <span>© {new Date().getFullYear()} {config.brandName}</span>
        {/* Legal links use the two short addresses (search console reported
            the long ones unreachable): /privacy serves the privacy page and
            /refund points at the refund policy. */}
        <a href="/privacy">Privacy policy</a>
        <a href="/terms/">Terms</a>
        <a href="/refund">Refund policy</a>
      </div>
    </footer>
  );
}
