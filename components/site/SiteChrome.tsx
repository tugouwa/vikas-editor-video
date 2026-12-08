// The site's shared header and footer. Every page renders <SiteHeader/> and
// <SiteFooter/>; the look comes from the site's own tokens in app/globals.css
// (the .chrome classes there). This is a server component: the nav, footer
// groups and smallprint all come from lib/site-config.json, so the owner can
// change them from the Studio without touching this file.
import { siteConfig } from "@/lib/site-config";

type ChromeProps = { path?: string };

function isCurrent(href: string, path: string | undefined): boolean {
  if (!path) return false;
  if (href === "/") return path === "/";
  return path === href || path.startsWith(href);
}

export function SiteHeader({ path = "/" }: ChromeProps) {
  const links = [{ label: "Home", href: "/" }, ...siteConfig.nav, ...(siteConfig.navGroups ?? []).flatMap((g) => g.items)];
  const seen = new Set<string>();
  const nav = links.filter((l: { href: string }) => (seen.has(l.href) ? false : (seen.add(l.href), true)));
  return (
    <header className="chrome-header">
      <div className="chrome-inner chrome-header-row">
        <a href="/" className="chrome-brand" aria-label={siteConfig.brandName}>
          <img src={siteConfig.brandLogo ?? "/brand/logo.svg"} alt="" width={34} height={34} />
          <span>{siteConfig.brandName}</span>
        </a>
        <nav className="chrome-nav" aria-label="Site">
          {nav.map((link) => (
            <a key={link.href} href={link.href} aria-current={isCurrent(link.href, path) ? "page" : undefined}>{link.label}</a>
          ))}
        </nav>
        <a className="btn btn-primary chrome-cta" href="/#maker">Make a lyric video</a>
        <details className="chrome-menu">
          <summary aria-label="Menu"><span aria-hidden="true">☰</span></summary>
          <div className="chrome-menu-sheet">
            {nav.map((link) => (
              <a key={link.href} href={link.href} aria-current={isCurrent(link.href, path) ? "page" : undefined}>{link.label}</a>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ path }: ChromeProps) {
  return (
    <footer className="chrome-footer">
      <div className="chrome-inner chrome-footer-grid">
        {(siteConfig.footerGroups ?? []).map((group: { title: string; links: { label: string; href: string }[] }) => (
          <div key={group.title} className="chrome-footer-col">
            <p className="chrome-footer-title">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}><a href={link.href} aria-current={isCurrent(link.href, path) ? "page" : undefined}>{link.label}</a></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="chrome-footer-col chrome-footer-brand">
          <p className="chrome-footer-title">{siteConfig.brandName}</p>
          <p className="chrome-footer-note">{siteConfig.footerNote}</p>
        </div>
      </div>
      <div className="chrome-inner chrome-smallprint">
        <span>© {new Date().getFullYear()} {siteConfig.brandName}</span>
        <a href="/privacy/">Privacy</a>
        <a href="/terms/">Terms</a>
      </div>
    </footer>
  );
}
