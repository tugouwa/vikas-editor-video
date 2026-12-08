import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function VnCodesPage({ content, config, route }: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="vn-codes-h1"
      heroVariant="wide"
      closing={{
        title: "One scan saved you an export — try the faster path",
        label: "Make my free reel",
      }}
    />
  );
}
