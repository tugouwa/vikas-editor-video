import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function InstagramBiosPage({ content, config, route }: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="bios-h1"
      heroVariant="wide"
      closing={{
        title: "A bio brings them in — a reel keeps them watching",
        label: "Try the Reel Maker",
      }}
    />
  );
}
