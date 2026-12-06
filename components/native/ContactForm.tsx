"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

const SUBJECTS = ["A dead link or code", "A question before subscribing", "Billing or a refund", "Something else"];

/** The contact form: posts to the site's own Worker, which stores the message
 * in D1 and answers whether it was kept. */
export function ContactForm({ t }: { t: UiStrings }) {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ cls: string; msg: string }>({ cls: "", msg: "" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setStatus({ cls: "", msg: t.sending });
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: window.location.pathname,
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          subject: String(data.get("subject") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      if (res.ok) {
        setStatus({ cls: "ok", msg: t.sentOk });
        form.reset();
      } else {
        setStatus({ cls: "err", msg: t.sentFail });
      }
    } catch {
      setStatus({ cls: "err", msg: t.sentNetwork });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="form-card" data-shipsite-contact="" onSubmit={onSubmit} id="contact-form">
      <h2>{t.contactTitle}</h2>
      <p className="muted" style={{ marginTop: 6 }}>
        {t.contactIntro}
      </p>
      <div className="form-grid" style={{ marginTop: "var(--s3)" }}>
        <div className="field">
          <label className="label" htmlFor="contact-email">
            {t.emailLabel}
          </label>
          <input
            className="input"
            type="email"
            id="contact-email"
            name="email"
            required
            autoComplete="email"
            placeholder={t.emailPlaceholder}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="contact-subject">
            {t.subjectLabel}
          </label>
          <select className="select" id="contact-subject" name="subject" defaultValue={SUBJECTS[0]}>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="contact-message">
            {t.messageLabel}
          </label>
          <textarea className="input" id="contact-message" name="message" required placeholder={t.messagePlaceholder} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button className="btn btn-primary" type="submit" aria-busy={sending}>
            {sending ? t.sending : t.send}
          </button>
          <p className="form-status" data-shipsite-status="" role="status" aria-live="polite">
            <span className={status.cls}>{status.msg}</span>
          </p>
        </div>
      </div>
    </form>
  );
}
