"use client";
/**
 * A quiet template switch for the lyric-video maker's variant pages: three
 * named templates (a beat + a text style) applied to the maker below through
 * the same `vev-prefill` event the home page's starting points use. It never
 * touches the lyrics box or the audio field, so unsaved edits survive, and it
 * stays a quiet row of chips beside the preset selects rather than a second
 * control panel.
 */
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type Template = { id: string; label: string; beatId: string; styleId: string };

export default function LyricTemplateSwitch() {
  const t = uiStringsFor(siteConfig.language);
  const templates: Template[] = [
    { id: "slow-song", label: t.templateSlowSong, beatId: "lofi-chai", styleId: "clean-lines" },
    { id: "club-drop", label: t.templateClubDrop, beatId: "dhol-drop", styleId: "bold-pop" },
    { id: "night-drive", label: t.templateNightDrive, beatId: "night-drive", styleId: "karaoke-fill" },
  ];
  return (
    <div className="lyric-templates" role="group" aria-label={t.templatesLabel}>
      <span className="lyric-templates-label">{t.templatesLabel}</span>
      {templates.map((template) => (
        <button
          key={template.id}
          type="button"
          className="btn-starter"
          data-template={template.id}
          title={t.templateNote}
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("vev-prefill", {
                detail: { beatId: template.beatId, styleId: template.styleId },
              }),
            );
          }}
        >
          {template.label}
        </button>
      ))}
      <span className="lyric-templates-note">{t.templateNote}</span>
    </div>
  );
}
