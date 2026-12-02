import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { CtaRow, LegalDoc } from "./bits";

export default function RefundPolicyPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  return (
    <>
      <SiteHeader config={config} t={t} />
      <main id="main" className="page-main">
        <article>
        <LegalDoc content={content} t={t} />
        {content.ctas?.length ? (
          <div className="container">
            <CtaRow ctas={content.ctas} t={t} quietAll />
          </div>
        ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
