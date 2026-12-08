import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DocPage } from "./PageBody";
import type { NativeRouteProps } from "./registry";

export default function RefundPolicyPage({ content, route }: NativeRouteProps) {
  return <DocPage content={content} path={route.path} header={<SiteHeader path={route.path} />} footer={<SiteFooter path={route.path} />} />;
}
