import type { UiStrings } from "@/lib/ui-strings";

/** Google sign-in call to action. The site launches free first: until the
 * owner's Google client is configured there is no sign-in, so the account
 * page says so in words — no sign-in control is rendered. When sign-in turns
 * on, a later change renders the real sign-in anchor here again. */
export function AuthButton({ t }: { t: UiStrings }) {
  return (
    <p className="soon-note" data-soon="signin" role="status">
      {t.signInSoon}
    </p>
  );
}

/** The account page's live half, free first. Nothing on this site needs an
 * account yet, so the panel says that in words: no session check, no plan
 * read-out. The signed-in panel — plan badge, renewal date and the billing
 * portal anchor — comes back with the change that turns sign-in and billing
 * on; until then this page's code carries no link into the auth or billing
 * endpoints at all. */
export function AccountLive({ t }: { t: UiStrings }) {
  return (
    <div data-soon="signin">
      <p className="soon-note" role="status" style={{ margin: 0 }}>
        {t.signInSoon}
      </p>
      <p className="small muted" style={{ margin: "8px 0 0", maxWidth: "62ch" }}>
        {t.accountSignedOut}
      </p>
    </div>
  );
}
