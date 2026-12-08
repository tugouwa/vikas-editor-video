import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function CapcutTemplatesPage({ content, config, route }: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="capcut-h1"
      heroVariant="band"
      closing={{
        title: "Skip the template hunt — build the reel here",
        label: "Make a reel without CapCut",
      }}
    />
  );
}
