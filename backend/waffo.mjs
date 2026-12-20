// Waffo Pancake payments for this site. The buyer pays at Waffo's hosted
// checkout (which collects their email), the webhook grants the plan, and the
// return path re-verifies the exact original checkout server-side so a grant
// never depends on the webhook arriving.
// Keys and product ids are picked by the environment the Worker runs in
// ([env.preview] test, [env.production] prod) — never by which keys it finds.
import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";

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

/**
 * Which of this environment's three payment bindings are present. Booleans
 * only, never values, so a missing binding is diagnosable from /api/pay/status
 * and the checkout 503 body without touching credentials.
 */
export function paymentBindingState(env) {
  const { merchantId, privateKey } = paymentCredentials(env);
  return {
    merchantIdBound: Boolean(merchantId),
    privateKeyBound: Boolean(privateKey),
    storeIdBound: Boolean(env.WAFFO_STORE_ID),
  };
}

export function paymentsConnected(env) {
  const binding = paymentBindingState(env);
  return binding.merchantIdBound && binding.privateKeyBound && binding.storeIdBound;
}

/**
 * Waffo's GraphQL returns product metadata as a JSON-encoded string (REST
 * returns it parsed), so a metadata read like metadata?.shipsite_project_id
 * silently fails on the raw shape. Normalize to an object.
 */
function productMetadata(p) {
  if (!p || p.metadata == null) return null;
  if (typeof p.metadata === "object") return p.metadata;
  try { return JSON.parse(p.metadata); } catch { return null; }
}

/** What GET /api/pay/status and /api/pay/plan report about this environment's payments. */
export async function paymentsReady(env) {
  const base = {
    // /api/pay/status reports "live"|"test" (the payments contract, and what
    // lib/shipsite-funnel.js checks); the internal mode string stays "prod"
    // for key selection, DB rows and webhook signature verification.
    mode: paymentMode(env) === "prod" ? "live" : "test",
    project: env.SHIPSITE_PROJECT_ID || "",
    storeId: env.WAFFO_STORE_ID || null,
    keysBound: paymentsConnected(env),
    ...paymentBindingState(env),
  };
  if (!base.keysBound) return { ...base, ready: false, products: {} };
  const ids = productIds(env);
  const products = {};
  for (const [tier, id] of Object.entries(ids)) {
    if (!id) { products[tier] = null; continue; }
    try {
      const { data } = await waffo(env).graphql.query({
        query: `query ($id: String!) {
          subscriptionProduct(id: $id) {
            id
            name
            status
            metadata
          }
        }`,
        variables: { id },
      });
      const raw = data?.subscriptionProduct ?? null;
      products[tier] = raw ? { ...raw, metadata: productMetadata(raw) } : null;
    } catch {
      products[tier] = null;
    }
  }
  // Waffo's ProductStatus enum is active|inactive (verified against the SDK
  // and this store's real products, 2026-12); "active" is its published state.
  const ready = Object.values(products).some(
    (p) => p && p.status === "active" &&
      p.metadata?.shipsite_project_id === base.project,
  );
  return { ...base, ready, products };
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
 * Create a hosted checkout session. `params` carries productId, successUrl,
 * buyerEmail (null for guests) and orderMetadata. Answers
 * { sessionId, checkoutUrl } or throws.
 */
export async function createCheckoutSession(env, params) {
  const client = waffo(env);
  return client.checkout.anonymous.create(params);
}

/**
 * Retrieve a subscription order server-side (the return path's grant uses it
 * to verify the exact original checkout before granting). Answers the order
 * or null when it cannot be read.
 */
export async function getSubscriptionOrder(env, orderId) {
  try {
    const { data } = await waffo(env).graphql.query({
      query: `query ($id: String!) {
        subscriptionOrder(id: $id) {
          id
          buyerEmail
          currency
          status
          priceSnapshot { currency subtotal taxAmount total taxCategory }
          subscriptionProduct { id }
          createdAt
        }
      }`,
      variables: { id: orderId },
    });
    return data?.subscriptionOrder ?? null;
  } catch {
    return null;
  }
}

/**
 * Verify a webhook request's signature. Answers the verified event
 * { id, eventType, eventId, storeId, mode, data } or null when the signature
 * does not verify. The Waffo SDK carries the environment's public keys.
 */
export function verifyWebhookEvent(rawBody, signatureHeader, mode) {
  try {
    const event = verifyWebhook(rawBody, signatureHeader, { environment: mode === "prod" ? "prod" : "test" });
    return event ?? null;
  } catch {
    return null;
  }
}

/** A customer-portal link for one signed-in buyer of this store. */
export async function createPortalLink(env, buyerEmail) {
  const client = waffo(env);
  const link = await client.auth.createCustomerPortalLink({
    storeId: env.WAFFO_STORE_ID,
    buyerIdentity: buyerEmail,
  });
  return link.portalUrl;
}
