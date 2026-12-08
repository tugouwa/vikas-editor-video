import DocumentPage from "./DocumentPage";
import type { NativeRouteProps } from "./registry";

export default function RefundPolicyPage({ content, config, route }: NativeRouteProps) {
  return <DocumentPage content={content} config={config} route={route} h1Id="refund-h1" />;
}
