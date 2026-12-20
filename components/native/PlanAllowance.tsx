"use client";

import { useEffect, useState } from "react";

type PlanLimits = {
  archive_days: number;
  lyric_videos: number | null;
};

type PlanAnswer = {
  plan?: string;
  limits?: PlanLimits;
  plans?: Array<{ id: string; archive_days: number; lyric_videos?: number | null }>;
};

let planAnswer: Promise<PlanAnswer | null> | null = null;
function fetchPlanAnswer() {
  if (!planAnswer) {
    planAnswer = fetch("/api/pay/plan")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return planAnswer;
}

/**
 * One allowance figure on a plan card, read from the Worker's /api/pay/plan
 * answer — the same numbers the Worker enforces — never from a second copy on
 * the page. Before the answer arrives the line renders the approved sentence
 * unchanged (identical numbers), so the card never shows an empty figure.
 */
export default function PlanAllowance({
  planId,
  fallback,
}: {
  planId: string;
  fallback: string;
}) {
  const [limits, setLimits] = useState<PlanLimits | null>(null);

  useEffect(() => {
    let alive = true;
    fetchPlanAnswer().then((data) => {
      if (!alive || !data) return;
      const fromPlans = (data.plans ?? []).find((p) => p.id === planId);
      if (fromPlans) {
        setLimits({
          archive_days: Number(fromPlans.archive_days ?? 0),
          lyric_videos: fromPlans.lyric_videos ?? null,
        });
        return;
      }
      if (data.plan === planId && data.limits) setLimits(data.limits);
    });
    return () => {
      alive = false;
    };
  }, [planId]);

  let line = fallback;
  if (limits) {
    if (planId === "free") {
      const n = limits.lyric_videos;
      line =
        n == null
          ? "Free lyric videos: full 3-minute export in MP4"
          : n === 1
            ? "One free lyric video: full 3-minute export in MP4"
            : `${n} free lyric videos: full 3-minute export in MP4`;
    } else {
      const days = limits.archive_days;
      line =
        days > 0
          ? `Project archive: your lyrics and track kept ${days} days`
          : "Project archive: not kept after you close the tab";
    }
  }

  return (
    <span data-shipsite-plan-allowance={planId} data-shipsite-plan-limits={JSON.stringify(limits ?? {})}>
      {line}
    </span>
  );
}
