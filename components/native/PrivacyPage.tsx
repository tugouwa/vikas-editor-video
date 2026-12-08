import DocumentPage from "./DocumentPage";
import type { NativeRouteProps } from "./registry";

export default function PrivacyPage({ content, config, route }: NativeRouteProps) {
  return <DocumentPage content={content} config={config} route={route} h1Id="privacy-h1" />;
}
