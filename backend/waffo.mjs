// Waffo Pancake payments for this site. The site sells as a guest: the buyer
// pays at Waffo's hosted checkout (which collects their email), the webhook
// grants the plan, and the buyer signs in with that email to use it.
// Keys and product ids are picked by the environment the Worker runs in
// ([env.preview] test, [env.production] prod) — never by which keys it finds.
import { WaffoPancake, Environment, verifyWebhook } from "@waffo/pancake-ts";

/** "test" on preview/dev Workers, "prod" in production. */
export function paymentMode(env) {
  return env.SHIPSITE_ENVIRONMENT === "production" ? "prod" : "test";
}

/** The credentials for this Worker's environment (Waffo: one merchant id, one private key per mode). */
export function paymentCredentials(env) {
  const mode = paymentMode(env);
  const merchantId = mode === "prod" ? env.PAYMENT_MERCHANT_ID : env.PAYMENT_TEST_MERCHANT_ID;
  const privateKey = mode === "prod" ? env.PAYMENT_PRIVATE_KEY : env.PAYMENT_TEST_PRIVATE_KEY;
  return { mode, merchantId, privateKey };
}

export function paymentsConnected(env) {
  const { merchantId, privateKey } = paymentCredentials(env);
  return Boolean(merchantId && privateKey && env.WAFFO_STORE_ID);
}

let cachedClient = null;
let cachedFor = "";
function waffo(env) {
  const { mode, merchantId, privateKey } = paymentCredentials(env);
  const key = mode + ":" + merchantId + ":" + privateKey;
  if (!cachedClient || cachedFor !== key) {
    cachedClient = new WaffoPancake({
      merchantId,
      privateKey,
      // Customer-session calls (the billing portal link) send the X-Environment
      // header from this field; API-key calls derive their environment from the key.
      environment: mode === "prod" ? Environment.Prod : Environment.Test,
    });
    cachedFor = key;
  }
  return cachedClient;
}

/** This environment's product ids, as recorded in wrangler.toml. */
export function productIds(env) {
  return {
    pro: env.WAFFO_PRODUCT_PRO || null,
    "pro-annual": env.WAFFO_PRODUCT_PRO_ANNUAL || null,
  };
}

/** The tier a charged product id belongs to (null when it is not one of ours). */
export function tierForProductId(env, productId) {
  if (!productId) return null;
  for (const [tier, id] of Object.entries(productIds(env))) {
    if (id && id === productId) return tier;
  }
  return null;
}

/**
 * Create a hosted checkout session. `params` carries productId, currency,
 * successUrl, cancelUrl, buyerEmail (null for guests) and metadata.
 * Answers { sessionId, checkoutUrl, expiresAt } or throws (err.status is the
 * upstream HTTP status when the API named one).
 */
export async function createCheckoutSession(env, params) {
  const client = waffo(env);
  try {
    return await client.checkout.anonymous.create({
      storeId: env.WAFFO_STORE_ID,
      productId: params.productId,
      currency: params.currency ?? "USD",
      successUrl: params.successUrl ?? undefined,
      cancelUrl: params.cancelUrl ?? undefined,
      metadata: params.metadata ?? undefined,
    });
  } catch (err) {
    const status = Number(err?.response?.status ?? err?.status ?? err?.statusCode) || undefined;
    err.status = status;
    err.upstreamCode = String(err?.response?.data?.code ?? err?.code ?? "checkout_upstream_error");
    throw err;
  }
}

/**
 * Verify a webhook request's signature. Takes the RAW request body text and
 * the x-waffo-signature header. Answers the verified event payload
 * { id, eventType, storeId, mode, data } or null when the signature does not
 * verify (Waffo verifies with its own public keys, carried by the SDK).
 */
export async function verifyWebhookEvent(env, rawBody, sigHeader) {
  try {
    return await verifyWebhook(rawBody, sigHeader ?? "");
  } catch {
    return null;
  }
}

/**
 * A customer-portal session for the buyer's Waffo account (orders,
 * subscriptions, payments). `buyerIdentity` is the buyer's email — the same
 * identity the guest checkout collected. Answers { portalUrl } or throws.
 */
export async function createPortalSession(env, orderId, email) {
  const client = waffo(env);
  const link = await client.auth.createCustomerPortalLink({
    storeId: env.WAFFO_STORE_ID,
    buyerIdentity: email,
  });
  return { portalUrl: link.portalUrl, orderId };
}
