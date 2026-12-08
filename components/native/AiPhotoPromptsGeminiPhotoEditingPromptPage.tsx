import GuidePage from "./LongCopy";
import type { NativeRouteProps } from "./registry";

export default function AiPhotoPromptsGeminiPhotoEditingPromptPage({
  content,
  config,
  route,
}: NativeRouteProps) {
  return (
    <GuidePage
      content={content}
      config={config}
      route={route}
      h1Id="gemini-prompt-h1"
      heroVariant="band"
      closing={{
        title: "Got the edited photo? Render it into a reel",
        label: "Make a reel now",
      }}
    />
  );
}
