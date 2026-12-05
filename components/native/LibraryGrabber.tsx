// The verified-library grabber: this site's one tool. The finder is a plain
// GET form (method GET, action "/"): "Show this week's entries" and every
// trend chip round-trip to the Worker, which answers with a full page of
// matched cards (backend/home-query.mjs). Search and browse are decided on
// the server, through the same task-word keyword map the
// /api/library/entries route uses — nothing in the finder depends on client
// JavaScript. This component renders the browse state (the chosen list's
// full week) at build time from the one shared template
// (lib/grabber-html.mjs), so the first paint already carries real cards;
// copy, the QR toggle and the weekly take-away count stay progressive
// enhancements from /grabber-actions.js.
import { renderGrabber, GRABBER_STRINGS_EN } from "@/lib/grabber-html.mjs";
import { ENTRY_TYPES, type GrabEntry } from "@/lib/library";

export function LibraryGrabber({
  entries,
  initialType,
  id = "library",
}: {
  entries: GrabEntry[];
  initialType: GrabEntry["type"];
  id?: string;
}) {
  const html = renderGrabber({
    entries,
    type: initialType,
    q: "",
    weekly: null,
    titleTag: "h2",
    rootId: id,
    s: GRABBER_STRINGS_EN,
    entryTypes: ENTRY_TYPES,
  });
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
