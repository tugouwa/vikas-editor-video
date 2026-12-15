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
            {sections.map((section) => (
              <CopySection key={section.id} section={section} level={3} />
            ))}
          </aside>
        </div>
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}
