"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

/** One copy-ready Gemini prompt card: the prompt text exactly as written
 * plus the site's standard copy action — the same button, copied state and
 * prompt presentation the verified entry cards use, so this page stays in
 * the site's one button family. */
export function PromptCopyCard({
  title,
  prompt,
  t,
}: {
  title: string;
  prompt: string;
  t: UiStrings;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(prompt);
      ok = true;
    } catch {
      // Clipboard API unavailable or denied (older browser, permissions):
      // fall back to a temporary selection and the document copy command so
      // the pressed state always answers the press.
      try {
        const scratch = document.createElement("textarea");
        scratch.value = prompt;
        scratch.setAttribute("readonly", "");
        scratch.style.position = "fixed";
        scratch.style.opacity = "0";
        document.body.appendChild(scratch);
        scratch.select();
        ok = document.execCommand("copy");
        document.body.removeChild(scratch);
      } catch {
        ok = false;
      }
    }
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="panel prompt-card">
      <h3>{title}</h3>
      <pre className="entry-prompt">{prompt}</pre>
      <button type="button" className="btn btn-primary btn-sm" data-action="copy" onClick={copy}>
        {copied ? t.copied : t.copyPrompt}
      </button>
    </div>
  );
}
