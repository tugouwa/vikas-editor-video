import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function AiPhotoPromptsMorningChaiOnTheBalconyPage({
  content,
  config,
  route,
}: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="chai-prompt-h1"
      heroVariant="band"
      closing={{
        title: "Render the finished photos into a reel",
        label: "Browse all prompts",
      }}
    />
  );
}
