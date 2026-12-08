import DocumentPage from "./DocumentPage";
import type { NativeRouteProps } from "./registry";

export default function TermsPage({ content, config, route }: NativeRouteProps) {
  return <DocumentPage content={content} config={config} route={route} h1Id="terms-h1" />;
}
