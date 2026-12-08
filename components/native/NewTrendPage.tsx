import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function NewTrendPage({ content, config, route }: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="trend-h1"
      heroVariant="band"
      closing={{
        title: "This week's trend, rendered in your browser",
        label: "Make this week's reel free",
      }}
    />
  );
}
