import type { BillingEntitlementsDto } from "./types";

/** The part of Polar's customer state that decides a plan. */
export type PolarSubscriptionState = {
  product_id: string;
  status: "active" | "trialing";
  current_period_end: string;
  cancel_at_period_end: boolean;
  trial_end: string | null;
};

/** Free, for a user Polar has never seen. */
export const FREE_ENTITLEMENTS: BillingEntitlementsDto = {
  billingEnabled: true,
  plan: "free",
  hasBillingAccount: false,
  subscription: null,
};

export const BILLING_DISABLED_ENTITLEMENTS: BillingEntitlementsDto = {
  billingEnabled: false,
  plan: "free",
  hasBillingAccount: false,
  subscription: null,
};

/**
 * The plan for a Polar customer's active subscriptions: Pro when one of them is for the Pro
 * product, Free otherwise. Polar lists only active and trialing subscriptions as active, so a
 * canceled subscription keeps Pro until its period ends and a revoked one drops it at once.
 */
export function entitlementsFromSubscriptions(
  subscriptions: readonly PolarSubscriptionState[],
  proProductId: string,
): BillingEntitlementsDto {
  const pro = subscriptions.find((subscription) => subscription.product_id === proProductId);
  if (!pro) {
    return { ...FREE_ENTITLEMENTS, hasBillingAccount: true };
  }
  return {
    billingEnabled: true,
    plan: "pro",
    hasBillingAccount: true,
    subscription: {
      status: pro.status,
      currentPeriodEnd: pro.current_period_end,
      cancelAtPeriodEnd: pro.cancel_at_period_end,
      trialEnd: pro.trial_end,
    },
  };
}
