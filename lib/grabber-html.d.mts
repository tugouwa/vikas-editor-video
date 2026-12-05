// Types for the shared grabber template (lib/grabber-html.mjs), imported by
// components/native/LibraryGrabber.tsx and by the Worker's backend modules.

export interface GrabberEntry {
  id: string;
  type: string;
  name: string;
  blurb: string;
  trend?: string;
  stats?: string[];
  checkedAt: string;
  sourceUrl?: string;
  action: {
    kind: string;
    href?: string;
    text?: string;
    label?: string;
  };
}

export interface GrabberStrings {
  [key: string]: string | string[];
}

export interface GrabberTypeOption {
  value: string;
  label: string;
}

export function renderGrabber(opts: {
  entries: GrabberEntry[];
  type: string;
  q?: string;
  trend?: string;
  weekly?: number | null;
  titleTag?: "h1" | "h2";
  rootId?: string;
  s: GrabberStrings;
  entryTypes: GrabberTypeOption[];
}): string;

export function matchEntries(entries: GrabberEntry[], q: string): GrabberEntry[];
export const SEARCH_SYNONYMS: Map<string, string[]>;
export const GRABBER_STRINGS_EN: GrabberStrings;
export function escapeHtml(value: unknown): string;
export function sealSvg(date: string, size: number, uid: string): string;
export function qrSvg(href: string): string;
