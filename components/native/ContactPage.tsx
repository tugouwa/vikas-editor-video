"use client";

// The contact page: what to write about, then the form itself — the thing the
// visitor came for — near the top, styled in the site's system.

import { useState } from "react";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inlineCopy, SectionBlock } from "./doc-blocks";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus(strings.contactSending);
    try {
      const data = new FormData(form);
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: window.location.pathname,
          email: String(data.get("email") ?? ""),
          subject: String(data.get("subject") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && result.ok) {
        setStatus(strings.contactStored);
        form.reset();
      } else {
        setStatus(result.error === "rate_limited" ? strings.contactRate : strings.contactError);
      }
    } catch {
      setStatus(strings.contactError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SkipLink label={strings.skipToContent} />
      <SiteHeader config={config} />
      <main id="main">
        <section className="page-hero">
          <h1>{content.h1}</h1>
          <p className="lead">{inlineCopy(content.heroText, "hero")}</p>
        </section>

        <section className="section" id="message-form" aria-labelledby="message-form-title">
          <h2 id="message-form-title">Write to the owner</h2>
          <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
            <label className="field">
              <span className="field-label">Your email</span>
              <input type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
            </label>
            <label className="field">
              <span className="field-label">Subject (optional)</span>
              <input type="text" name="subject" placeholder="Dead link on the newyear template" />
            </label>
            <label className="field">
              <span className="field-label">Your message</span>
              <textarea name="message" required rows={6} placeholder="What went wrong, what is missing, or what you need." />
            </label>
            <div className="contact-actions">
              <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
                {busy ? strings.contactSending : "Send the message"}
              </button>
              <p className="contact-status" data-shipsite-status role="status" aria-live="polite">
                {status ?? strings.contactIdle}
              </p>
            </div>
          </form>
        </section>

        <article>
          {(content.sections ?? []).map((section) => (
            <SectionBlock key={section.id} section={section} />
          ))}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
