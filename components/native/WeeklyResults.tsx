"use client";
// The real-results count the pricing page shows beside the offer. It reads the
// site's own event record through /api/_site/summary (last 7 days of real
// exports counted in D1) and prints exactly that number, 0 included — nothing
// here is ever filled in or rounded up (owner: 展示近 7 天的真实结果数).
import { useEffect, useState } from "react";

type Week = { visits: number; results: number } | null;

export default function WeeklyResults() {
  const [week, setWeek] = useState<Week>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/_site/summary", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { week?: Week } | null) => {
        if (alive && data && data.week) setWeek(data.week);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!week) return null;
  const n = Number(week.results) || 0;
  return (
    <p className="pricing-fineprint" data-shipsite-week-results={String(n)}>
      {n === 1
        ? "1 lyric video exported from this tool in the last 7 days"
        : `${n} lyric videos exported from this tool in the last 7 days`}
      {" "}— counted live from real exports, never filled in.
    </p>
  );
}
