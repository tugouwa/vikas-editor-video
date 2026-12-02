// The Pro weekly verified digest: a Monday cron composes the entries verified
// in the last 7 days and mails them to active Pro subscribers. It sends only
// through the owner's own mail provider, configured on the Worker: MAIL_API_URL
// is the provider's send endpoint, MAIL_API_KEY its key and MAIL_FROM the
// from address on the owner's domain. Until all three are set nothing sends
// and every route answers "not connected yet" — the pricing page shows that
// status live. No provider is hard-coded here: which service carries the
// digest is the owner's own choice, account and cost, set on the Worker.

export function mailSettings(env) {
  const missing = [];
  if (!text(env.MAIL_API_KEY)) missing.push("MAIL_API_KEY");
  if (!text(env.MAIL_API_URL)) missing.push("MAIL_API_URL");
  if (!text(env.MAIL_FROM)) missing.push("MAIL_FROM");
  return { ready: missing.length === 0, missing };
}

function text(value) {
  return String(value ?? "");
}

async function weeklyEntries(env) {
  const res = await env.DB.prepare(
    `SELECT type, title, source_url, verified_date, status FROM verified_entries
     WHERE verified_date >= date('now', '-7 days') AND status = 'working'
     ORDER BY verified_date DESC, type ASC LIMIT 200`
  ).all();
  return res.results ?? [];
}

async function proRecipients(env) {
  const res = await env.DB.prepare(
    `SELECT email FROM subscriptions WHERE status = 'active' AND email IS NOT NULL GROUP BY email`
  ).all();
  return (res.results ?? []).map((r) => text(r.email)).filter(Boolean);
}

export async function digestStatus(env) {
  const mail = mailSettings(env);
  let subscribers = 0;
  let last = null;
  if (env.DB) {
    try {
      subscribers = (await proRecipients(env)).length;
      last = (await env.DB.prepare(`SELECT sent_at, recipients, entries, status FROM digest_log ORDER BY sent_at DESC LIMIT 1`).first()) ?? null;
    } catch {
      // Table not migrated yet: report the connection state only.
    }
  }
  return {
    connected: mail.ready,
    waiting_on: mail.missing,
    subscribers,
    last_sent: last?.sent_at ?? null,
    last_status: last?.status ?? null,
  };
}

function digestHtml(entries) {
  const byType = new Map();
  for (const e of entries) {
    const list = byType.get(e.type) ?? [];
    list.push(e);
    byType.set(e.type, list);
  }
  const sections = [...byType.entries()]
    .map(([type, list]) => {
      const items = list
        .map((e) => `<li><a href="${e.source_url}">${e.title}</a> — checked ${e.verified_date}</li>`)
        .join("");
      return `<h2>${type.replace(/_/g, " ")}</h2><ul>${items}</ul>`;
    })
    .join("");
  return `<h1>This week's verified entries</h1>${sections}<p>Links were opened by hand on their check date. Dead links come off the list.</p>`;
}

export async function sendWeeklyDigest(env) {
  const mail = mailSettings(env);
  if (!mail.ready) {
    return { connected: false, detail: `digest not connected: waiting on ${mail.missing.join(", ")}` };
  }
  const entries = await weeklyEntries(env);
  const recipients = await proRecipients(env);
  let status = "sent";
  let detail = `${recipients.length} recipients, ${entries.length} entries`;
  if (recipients.length && entries.length) {
    const res = await fetch(text(env.MAIL_API_URL), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${text(env.MAIL_API_KEY)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: text(env.MAIL_FROM),
        to: recipients,
        subject: `Vikas Editor Video — ${entries.length} verified entries this week`,
        html: digestHtml(entries),
      }),
    });
    if (!res.ok) {
      status = "send_failed";
      detail = `mail provider answered ${res.status}`;
    }
  } else {
    status = "empty";
    detail = "no recipients or no entries this week";
  }
  await env.DB.prepare(
    `INSERT INTO digest_log (id, sent_at, recipients, entries, status, detail)
     VALUES (?1, datetime('now'), ?2, ?3, ?4, ?5)`,
  )
    .bind(crypto.randomUUID(), recipients.length, entries.length, status, detail)
    .run();
  return { connected: true, status, detail };
}
