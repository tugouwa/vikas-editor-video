"use client";

import { useState } from "react";
import { formatMessage } from "@/lib/ui-strings";
import type { UiStrings } from "@/lib/ui-strings";

export default function ContactForm({ t }: { t: UiStrings }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  return (
    <form
      className="contact-form"
      data-shipsite-contact
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        setStatus("sending");
        try {
          const res = await fetch("/api/_site/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: String(data.get("name") ?? ""),
              email: String(data.get("email") ?? ""),
              message: String(data.get("message") ?? ""),
            }),
          });
          if (!res.ok) throw new Error(String(res.status));
          setStatus("sent");
          form.reset();
        } catch {
          setStatus("failed");
        }
      }}
    >
      <label htmlFor="cf-name">{t.formName}</label>
      <input id="cf-name" name="name" type="text" autoComplete="name" />
      <label htmlFor="cf-email">{t.formEmail}</label>
      <input id="cf-email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="cf-message">{t.formMessage}</label>
      <textarea id="cf-message" name="message" required rows={6} />
      <button type="submit" className="btn btn-primary" aria-busy={status === "sending"}>
        {status === "sending"
          ? t.sending
          : formatMessage(t.formSend, {}) || t.formSend}
      </button>
      <p
        data-shipsite-status
        role="status"
        aria-live="polite"
        className={
          status === "sent" ? "form-status ok" : status === "failed" ? "form-status err" : "form-status"
        }
      >
        {status === "sent" ? t.sent : status === "failed" ? t.sendFailed : ""}
      </p>
    </form>
  );
}
