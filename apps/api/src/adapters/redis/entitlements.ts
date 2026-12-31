import { Effect } from "effect";
import { Redis } from "./service";

export function entitlementsCacheKey(userId: string): string {
  return `billing:entitlements:v1:${userId}`;
}

/**
 * Drop a user's cached plan. It lives below the billing module so the auth adapter's billing
 * webhooks, which only have Redis to hand, can call it too.
 */
export const forgetEntitlements = (userId: string): Effect.Effect<void, never, Redis> =>
  Redis.use((redis) =>
    redis.use("billing.entitlements.forget", (client) => client.del(entitlementsCacheKey(userId))),
  ).pipe(Effect.asVoid, Effect.ignore);
