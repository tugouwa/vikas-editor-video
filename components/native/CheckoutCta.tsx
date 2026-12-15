/**
 * The paid plan's entry on the pricing card. This site launches free first:
 * payments are not connected yet, so there is nothing to buy today and the
 * plan shows its "coming soon" state — plain text, no link into the payment
 * API, no fetch. It becomes a buy control only when payments are connected.
 */
export default function CheckoutCta({ planName }: { planId: string; planName: string }) {
  return (
    <p className="plan-soon" data-plan-soon={planName}>
      {planName} — coming soon
    </p>
  );
}
