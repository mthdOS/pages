/** The plans an account can be on. Free is every account without an active Pro subscription. */
export type BillingPlan = "free" | "pro";

/** The active Pro subscription behind a Pro plan. */
export type BillingSubscriptionDto = {
  status: "active" | "trialing";
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  trialEnd: string | null;
};

/** What the signed-in user's plan allows. Billing off means every account is on Free. */
export type BillingEntitlementsDto = {
  billingEnabled: boolean;
  plan: BillingPlan;
  /** Polar has a customer for this user (they started a checkout), so the customer portal and
   * their invoices exist. False for everyone who never tried to upgrade. */
  hasBillingAccount: boolean;
  subscription: BillingSubscriptionDto | null;
};
