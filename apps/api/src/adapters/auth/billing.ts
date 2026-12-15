import { checkout, polar, portal, webhooks } from "@polar-sh/better-auth";
import { createPolarCore } from "@polar-sh/sdk/2026-10";
import type { Env } from "@config/env/runtime";

/** The checkout slug clients pass to `authClient.checkout({ slug })`. */
export const PRO_PLAN_SLUG = "pro";

/** What this API records about a verified Polar webhook: never the payload, which carries PII. */
export type BillingEvent = {
  /** Polar's event type, such as `subscription.active` or `order.paid`. */
  type: string;
  /** The id of the object the event is about (subscription, order, customer). */
  objectId: string | null;
  /** The Kyomi user id Polar holds as the customer's `external_id`, when the event names one. */
  customerExternalId: string | null;
};

type BillingConfig = Pick<
  Env,
  | "FEATURE_BILLING"
  | "POLAR_ENVIRONMENT"
  | "POLAR_ACCESS_TOKEN"
  | "POLAR_WEBHOOK_SECRET"
  | "POLAR_PRO_PRODUCT_ID"
  | "WEB_ORIGIN"
>;

function stringField(value: unknown, key: string): string | null {
  if (typeof value === "object" && value !== null && key in value) {
    const field = (value as Record<string, unknown>)[key];
    return typeof field === "string" && field !== "" ? field : null;
  }
  return null;
}

/**
 * The Kyomi user an event is about. Customer events carry the customer itself; subscription,
 * order and checkout events carry it under `customer`.
 */
function customerExternalIdOf(type: string, data: unknown): string | null {
  if (type.startsWith("customer.")) {
    return stringField(data, "external_id");
  }
  const customer =
    typeof data === "object" && data !== null ? (data as Record<string, unknown>).customer : null;
  return stringField(customer, "external_id");
}

/**
 * Billing through Polar as a Better Auth plugin, or `undefined` while `FEATURE_BILLING` is off.
 *
 * - Checkout: `POST /api/auth/checkout`, signed-in users only. Polar links the customer to the
 *   Kyomi user through `external_customer_id` at checkout.
 * - Customer portal and state: `/api/auth/customer/*`.
 * - Webhooks: `POST /api/auth/polar/webhooks`, verified against `POLAR_WEBHOOK_SECRET`.
 *
 * `createCustomerOnSignUp` stays off: the plugin fails the sign-up request when Polar is
 * unreachable, and sign-in must not depend on billing. Checkout creates the customer instead.
 */
export function resolveBillingPlugin({
  config,
  onEvent,
}: {
  config: BillingConfig;
  onEvent: (event: BillingEvent) => void;
}) {
  if (!config.FEATURE_BILLING) {
    return undefined;
  }
  const accessToken = config.POLAR_ACCESS_TOKEN;
  const webhookSecret = config.POLAR_WEBHOOK_SECRET;
  const productId = config.POLAR_PRO_PRODUCT_ID;
  if (!accessToken || !webhookSecret || !productId) {
    throw new Error("Polar credentials are required when billing is enabled");
  }

  const webOrigin = config.WEB_ORIGIN.replace(/\/+$/, "");

  return polar({
    client: createPolarCore({ accessToken, environment: config.POLAR_ENVIRONMENT }),
    createCustomerOnSignUp: false,
    use: [
      checkout({
        products: [{ productId, slug: PRO_PLAN_SLUG }],
        successUrl: `${webOrigin}/?checkout_id={CHECKOUT_ID}`,
        returnUrl: webOrigin,
        authenticatedUsersOnly: true,
      }),
      portal({ returnUrl: webOrigin }),
      webhooks({
        secret: webhookSecret,
        // Polar stays the source of truth for plans; an event only clears the cached copy.
        onPayload: async (payload) => {
          onEvent({
            type: payload.type,
            objectId: stringField(payload.data, "id"),
            customerExternalId: customerExternalIdOf(payload.type, payload.data),
          });
        },
      }),
    ],
  });
}
