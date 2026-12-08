import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function AiPhotoPromptsPage({ content, config, route }: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="prompts-h1"
      heroVariant="band"
      closing={{
        title: "Turn the photos the prompts give you into a reel",
        label: "Make a reel from them free",
      }}
    />
  );
}
