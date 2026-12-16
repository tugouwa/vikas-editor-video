import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container } from "@/components/Layout";
import { CopySection, Faq, renderCopy } from "./PageBody.tsx";
import type { NativeRouteProps } from "./registry.tsx";

/** /vikash-editor/ — the landing_variant for the "Vikash" spelling of the
 *  brand keyword. Renders content/vikash-editor.json as written: hero + one
 *  primary CTA into the homepage editor, the copy agent's sections, then the
 *  FAQ. Same chrome, type and section components as the rest of the site. */
export default function VikashEditorPage({ content, route }: NativeRouteProps) {
  const cta = (content.ctas ?? [])[0];
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader path={route.path} />
      <main id="main" className="doc-page">
        <Container className="doc-head">
          <h1>{content.h1}</h1>
          <p className="lead">{renderCopy(content.heroText ?? "")}</p>
          {cta ? (
            <p className="doc-cta">
              <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
            </p>
          ) : null}
        </Container>
        {sections.map((section) => (
          <CopySection key={section.id} section={section} />
        ))}
        <Faq items={content.faq} />
      </main>
      <SiteFooter path={route.path} />
    </>
  );
}
