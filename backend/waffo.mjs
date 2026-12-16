// Waffo Pancake payments for this site. The site sells as a guest: the buyer
// pays at Waffo's hosted checkout (which collects their email), the webhook
// grants the plan, and the buyer carries it in a signed cookie on this device.
// Keys and product ids are picked by the environment the Worker runs in
// ([env.preview] test, [env.production] prod) — never by which keys it finds.
import { WaffoPancake } from "@waffo/pancake-ts";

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
  const { merchantId, privateKey } = paymentCredentials(env);
  const key = merchantId + ":" + privateKey;
  if (!cachedClient || cachedFor !== key) {
    cachedClient = new WaffoPancake({ merchantId, privateKey });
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

/**
 * Create a hosted checkout session. `params` carries productId, currency,
 * successUrl, cancelUrl, buyerEmail (null for guests) and metadata.
 * Answers { sessionId, checkoutUrl, expiresAt } or throws.
 */
export async function createCheckoutSession(env, params) {
  const client = waffo(env);
  return client.checkout.createSession(params);
}

/**
 * Verify a webhook request's signature and return the parsed, verified event
 * { eventType, eventId, storeId, mode, data }. Throws when the signature does
 * not verify, the header is missing or the body is not JSON. The Waffo SDK
 * carries the environment's public keys (`environment`: "test" | "prod").
 */
export function verifyWebhookEvent(payload, signatureHeader, mode) {
  return verifyWebhook(payload, signatureHeader, { environment: mode });
}

import { verifyWebhook } from "@waffo/pancake-ts";

/** A customer-portal session for one of the site's orders. */
export async function createPortalSession(env, orderId, email) {
  const client = waffo(env);
  const token = await client.customerPortal.createToken({
    storeId: env.WAFFO_STORE_ID,
    orderId,
    email,
  });
  return token;
}
