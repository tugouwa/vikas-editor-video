import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Closing, Container } from "@/components/Layout";
import { DocPage } from "./PageBody.tsx";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";
import type { NativeRouteProps } from "./registry.tsx";

/** The /bikash-editor-video/ landing variant: the same copy contract as the
 * site's other content pages, with its call to action under the lead. */
export default function BikashEditorPage({ content, route }: NativeRouteProps) {
  const t = uiStringsFor(siteConfig.language);
  const related = (
    <Container className="page-related">
      <p>
        <strong>{t.relatedLabel}:</strong>{" "}
        <a href="/">Lyric Video Maker</a> · <a href="/ai-lyric-video-maker/">AI Lyric Video</a> ·{" "}
        <a href="/pricing/">Pricing</a>
      </p>
    </Container>
  );
  return (
    <DocPage
      content={content}
      path={route.path}
      header={<SiteHeader path={route.path} />}
      footer={<SiteFooter path={route.path} />}
      related={related}
      closing={
        <Closing
          id="start"
          title="Ready when you are"
          line="The editor lives on the homepage: open it, paste your lyrics, add your song, and your first lyric video is minutes away."
          action={
            <a className="btn btn-primary" href="/#maker">
              {t.makeReady}
            </a>
          }
        />
      }
    />
  );
}
