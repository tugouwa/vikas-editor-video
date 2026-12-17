// Server-only trial_task settlement for this site (project prj_742c40b9-f55).
//
// One row per LOGICAL job goes into the existing shipsite_events table:
//   id    = "evs_" + first 16 lowercase hex of SHA-256 of the UTF-8 JSON array
//           ["trial_task", projectId, stableJobId]
//   name  = "trial_task", props = the settlement's JSON properties.
// INSERT OR IGNORE keeps a replayed settlement (the same logical job arriving
// twice) from writing a second row.
//
// SERVER-ONLY, by contract:
//   - this module never touches a Request: it is called from server code that
//     already holds reliable evidence of the job (an entitlement reserved, a
//     delivery produced);
//   - the browser event sink (siteEvents in backend/api.mjs) rejects
//     name === "trial_task" with 400, so a browser can never write this row;
//   - a field whose value is not known from actual server evidence stays
//     null. Never infer from the lane, page claims, price or current plan.
//
// Called with:
//   projectId    fixed project id of this site;
//   stableJobId  an id that survives retries of the same logical job;
//   access       "free" | "paid", read from the entitlement actually
//                reserved, packs included;
//   outcome      "ok" only when the job delivered a usable result, else
//                "error";
//   costMicros   the job's actual total cost in USD millionths, retries
//                included;
//   allowance    the free limit per 30 days, or null while the site sets
//                none;
//   hit          1 once per account reaching that free limit, else 0
//                (null with no allowance);
//   coveredFrom  ISO timestamp only since measurement under this policy is
//                continuous and complete, else null.
//
// This site today has NO server job lane: its lyric-video maker runs wholly
// in the visitor's browser and no entitlement is reserved server-side, so
// there is no trustworthy settlement to write and settleTrialTask is called
// by nobody. That gap is reported, not papered over with invented rows.

export const TRIAL_TASK_PROJECT_ID = "prj_742c40b9-f55";

export async function trialTaskEventId(projectId, stableJobId) {
  const payload = JSON.stringify(["trial_task", projectId, stableJobId]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return "evs_" + hex.slice(0, 16);
}

export async function settleTrialTask(env, job) {
  if (!env?.DB) return null;
  const projectId = String(job?.projectId ?? "");
  const stableJobId = String(job?.stableJobId ?? "");
  if (!projectId || !stableJobId) return null;
  const id = await trialTaskEventId(projectId, stableJobId);
  const props = JSON.stringify({
    access: job.access ?? null,
    outcome: job.outcome ?? null,
    cost_micros: job.costMicros ?? null,
    allowance: job.allowance ?? null,
    hit: job.hit ?? null,
    covered_from: job.coveredFrom ?? null,
  });
  await env.DB.prepare(
    `INSERT OR IGNORE INTO shipsite_events (id, name, path, props, sid) VALUES (?1, 'trial_task', NULL, ?2, NULL)`,
  ).bind(id, props).run();
  return id;
}
