"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

/** The contact form: posts to the site's own Worker, which stores the message in D1. */
export function ContactForm({ strings }: { strings: UiStrings }) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus(strings.statusSending);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(data.get("email") ?? ""), message: String(data.get("message") ?? "") }),
      });
      if (res.ok) {
        setStatus(strings.statusStored);
        form.reset();
      } else {
        setStatus(strings.statusError);
      }
    } catch {
      setStatus(strings.statusError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit}>
      <div className="field">
        <label htmlFor="contact-email">{strings.emailLabel}</label>
        <input id="contact-email" type="email" name="email" required placeholder={strings.emailPlaceholder} autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="contact-message">{strings.messageLabel}</label>
        <textarea id="contact-message" name="message" rows={6} required placeholder={strings.messagePlaceholder} />
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy || undefined}>
        {strings.sendLabel}
      </button>
      <p className="contact-status" data-shipsite-status role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
