"use client";

// The Pro weekly verified digest's live status line for the pricing page.
// It fetches /api/digest/status and reports honestly whether the digest is
// connected (the owner's mail key is on the Worker) or not connected yet.
// The server render shows the not-connected default, so the honest answer is
// in the static HTML even before (or without) the fetch.
import { useEffect, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

type DigestStatusData = {
  connected: boolean;
  subscribers: number;
  last_sent: string | null;
  last_status: string | null;
};

export function DigestStatus() {
  const t = uiStringsFor("en");
  const [status, setStatus] = useState<DigestStatusData>({
    connected: false,
    subscribers: 0,
    last_sent: null,
    last_status: null,
  });

  useEffect(() => {
    let alive = true;
    fetch("/api/digest/status")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`status ${r.status}`))))
      .then((data: DigestStatusData) => {
        if (alive) setStatus(data);
      })
      .catch(() => {
        // No Worker answering (e.g. a static copy of the page): the honest
        // default stands — the digest is not connected yet.
      });
    return () => {
      alive = false;
    };
  }, []);

  let detail = "";
  if (status.connected && status.last_sent) {
    detail = ` Last send ${status.last_sent.slice(0, 10)}.`;
  } else if (status.connected) {
    detail = ` Waiting for the first Monday send — ${status.subscribers} active ${
      status.subscribers === 1 ? "subscriber" : "subscribers"
    } on the list.`;
  }

  return (
    <p className="digest-status" data-connected={status.connected ? "true" : "false"}>
      {status.connected ? t.digestConnected : t.digestNotConnected}
      {detail}
    </p>
  );
}
