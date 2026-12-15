import type { Elysia } from "elysia";
import type { ManagedRuntime } from "effect";
import { runEffect } from "@shared/http/effect/bridge";
import { v1EffectContext } from "@shared/http/v1/context";
import { billingEntitlementsResponse } from "./schemas";
import { Billing, currentEntitlements } from "./service";

type BillingRuntime = ManagedRuntime.ManagedRuntime<Billing, unknown>;

export function registerBillingRoutes(app: Elysia, runtime: BillingRuntime) {
  return app.get(
    "/me/billing",
    (context) => {
      const { request, requestId, userId } = v1EffectContext(context);
      return runEffect({ runtime, request, requestId, userId }, currentEntitlements);
    },
    { response: { 200: billingEntitlementsResponse } },
  );
}
