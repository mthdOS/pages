import { t } from "elysia";

export const billingEntitlementsResponse = t.Object({
  billingEnabled: t.Boolean(),
  plan: t.Union([t.Literal("free"), t.Literal("pro")]),
  hasBillingAccount: t.Boolean(),
  subscription: t.Union([
    t.Object({
      status: t.Union([t.Literal("active"), t.Literal("trialing")]),
      currentPeriodEnd: t.String(),
      cancelAtPeriodEnd: t.Boolean(),
      trialEnd: t.Union([t.String(), t.Null()]),
    }),
    t.Null(),
  ]),
});
