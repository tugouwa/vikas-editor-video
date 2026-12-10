// Refund & Cancellation page: the approved legal copy as its own document.

import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inlineCopy, SectionBlock } from "./doc-blocks";
import type { NativeRouteProps } from "./registry";

export default function RefundPolicyPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  return (
    <>
      <SkipLink label={strings.skipToContent} />
      <SiteHeader config={config} />
      <main id="main" className="legal-page">
        <div className="page-hero">
          <h1>{content.h1}</h1>
          <p className="lead">{inlineCopy(content.heroText, "hero")}</p>
        </div>
        {(content.sections ?? []).map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
