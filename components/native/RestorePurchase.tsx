"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount } from "@/components/AccountArea";

/**
 * The restore-purchase control for a guest who paid on another device. The
 * entitlement lives on the buyer's verified identity, never on a device or a
 * query parameter: signed out, the control sends the visitor to Google sign-in
 * and comes straight back; signed in, it asks POST /api/pay/restore, where the
 * Worker matches the session's verified email to the paid email server-side.
 * Nothing is granted from a return URL — the restore is a POST the signed-in
 * client makes, and the server answers from its own subscription rows.
 */
export default function RestorePurchase() {
  const account = useAccount();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const autoRan = useRef(false);

  const restore = useCallback(async () => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/pay/restore", {
        method: "POST",
        credentials: "same-origin",
        headers: { accept: "application/json", "x-requested-with": "fetch" },
      });
      const body = await response.json().catch(() => null);
      if (response.ok && body?.restored) {
        const planName = body.plan === "pro-annual" ? "Pro yearly" : "Pro monthly";
        setMessage(`Purchase restored: ${planName} is active again on this account. Reload the page to see it in the header.`);
      } else if (response.status === 404) {
        setMessage("No active purchase found on this account. Sign in with the Google account you paid with.");
      } else if (response.status === 401) {
        setMessage("Sign in with the Google account you paid with, then restore here.");
      } else {
        setMessage("Restore is not available right now. Please try again in a moment.");
      }
    } catch {
      setMessage("Restore is not available right now. Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  }, []);

  // Coming back from sign-in with ?restore=1 (the signed-out control's return
  // path): once the session is verified, run the restore automatically — from
  // the client's own POST, never from the URL itself.
  useEffect(() => {
    if (account.status !== "signed-in" || autoRan.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("restore") !== "1") return;
    autoRan.current = true;
    void restore();
  }, [account, restore]);

  if (account.status !== "signed-in") {
    return (
      <p className="pricing-manage">
        Paid on another device?{" "}
        <a
          href="/api/auth/google/start?returnTo=%2Fpricing%2F%3Frestore%3D1"
          data-shipsite-restore-purchase="sign-in"
        >
          Sign in with the Google account you paid with
        </a>{" "}
        and your Pro plan is restored here.
      </p>
    );
  }

  const alreadyPro = account.subscription;
  return (
    <p className="pricing-manage">
      {alreadyPro ? (
        <>Your Pro plan is active on this account.</>
      ) : (
        <>
          Paid on another device?{" "}
          <button
            type="button"
            className="link-button"
            data-shipsite-restore-purchase=""
            onClick={() => void restore()}
            disabled={busy}
          >
            {busy ? "Checking…" : "Restore your purchase"}
          </button>{" "}
          — we match it to the account you paid with.
        </>
      )}
      {message ? <span className="pricing-restore-result"> {message}</span> : null}
    </p>
  );
}
