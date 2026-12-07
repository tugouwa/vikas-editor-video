// Anonymous aggregate event reporting (no cookies, no device storage).
// Events POST to the site's own Worker route /api/_site/events.
export type EventProps = Record<string, string | number | boolean | null>;

export function track(name: string, props: EventProps = {}): void {
  try {
    const body = JSON.stringify({ name, props });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/_site/events", {
        method: "POST",
        body,
        keepalive: true,
        headers: { "content-type": "application/json" },
      });
    }
  } catch {
    // analytics must never break the page
  }
}

// page_view with the entrance flag: referrer is empty or another host, and the
// page was not a reload. Nothing is kept in the browser to compute it.
export function trackPageView(): void {
  let entrance = false;
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    let sameHost = false;
    if (document.referrer) {
      try {
        sameHost = new URL(document.referrer).host === location.host;
      } catch {
        sameHost = false;
      }
    }
    entrance = (!document.referrer || !sameHost) && nav?.type !== "reload";
  } catch {
    entrance = !document.referrer;
  }
  track("page_view", { entrance, path: location.pathname });
}
