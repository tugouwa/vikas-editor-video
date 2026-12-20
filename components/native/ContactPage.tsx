import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { CopySection, MarkdownText } from "./PageBody.tsx";
import { ContactForm } from "./ContactForm.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry.tsx";

export default function ContactPage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor(siteConfig.language);
  const sections = content.sections ?? [];
  // The page closes on the site's own job — the free maker back on the home
  // page — not on the form: the back-to-work section renders below the grid
  // as the last block of main.
  const closing = sections.find((section) => section.id === "back-to-work");
  const asideSections = closing ? sections.filter((section) => section !== closing) : sections;
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main" className="contact-page">
        <div className="contact-grid">
          <div className="contact-write">
            <h1 className="text-display">{content.h1}</h1>
            <p className="lead">{content.heroText ?? t.contactIntro}</p>
            <ContactForm strings={t} />
          </div>
          <aside className="contact-aside">
            {asideSections.map((section) => (
              <CopySection key={section.id} section={section} level={3} cardClassName="ss-cards-two" />
            ))}
          </aside>
        </div>
        {closing ? <CopySection section={closing} /> : null}
        {content.dateModified ? (
          <p className="page-updated">
            Last updated{" "}
            <time dateTime={content.dateModified}>
              {new Date(`${content.dateModified}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}
            </time>
          </p>
        ) : null}
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}
