import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DocPage } from "./PageBody.tsx";
import type { NativeRouteProps } from "./registry.tsx";

/** The /vikash-editor/ landing variant: the same copy contract as the site's
 * other content pages, with its call to action under the lead. */
export default function VikashEditorPage({ content, route }: NativeRouteProps) {
  return <DocPage content={content} path={route.path} header={<SiteHeader path={route.path} />} footer={<SiteFooter path={route.path} />} />;
}
