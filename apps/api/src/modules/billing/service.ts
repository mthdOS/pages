import { Clock, Context, Effect, Layer } from "effect";
import { PolarClientError } from "@polar-sh/sdk";
import { createPolarCore } from "@polar-sh/sdk/2026-10";
import { getStateExternalCustomers } from "@polar-sh/sdk/2026-10/services/customers";
import { AppLogger } from "@adapters/logger/service";
import { Redis } from "@adapters/redis/service";
import { AppConfig } from "@config/env/service";
import { Forbidden, UpstreamError } from "@shared/effect/errors";
import { serializeError } from "@shared/errors/serialize";
import { CurrentUser } from "@shared/effect/request";
import {
  BILLING_DISABLED_ENTITLEMENTS,
  FREE_ENTITLEMENTS,
  entitlementsFromSubscriptions,
  type PolarSubscriptionState,
} from "./entitlements";
import type { BillingEntitlementsDto, BillingPlan } from "./types";

/** A cached plan is fresh this long; webhooks clear it sooner when the plan changes. */
export const ENTITLEMENTS_FRESH_MS = 5 * 60 * 1000;
/** A stale plan is kept this long to answer while Polar is unreachable. */
const ENTITLEMENTS_KEEP_SECONDS = 7 * 24 * 60 * 60;

export function entitlementsCacheKey(userId: string): string {
  return `billing:entitlements:v1:${userId}`;
}

type CachedEntitlements = { entitlements: BillingEntitlementsDto; fetchedAt: number };

/**
 * The Polar customer's active subscriptions, or `null` when Polar has no customer for this user
 * (they never checked out). Rejects when Polar cannot be reached or refuses the request.
 */
export type LoadSubscriptions = (userId: string) => Promise<PolarSubscriptionState[] | null>;

export type BillingShape = {
  /** The user's plan. Never fails while billing is off; otherwise fails only when Polar is down
   * and nothing is cached. */
  readonly entitlements: (userId: string) => Effect.Effect<BillingEntitlementsDto, UpstreamError>;
  /** Drop the cached plan so the next read asks Polar. Best effort. */
  readonly forget: (userId: string) => Effect.Effect<void>;
};

/** Drop a user's cached plan. Used by billing webhooks, which only have Redis to hand. */
export const forgetEntitlements = (userId: string): Effect.Effect<void, never, Redis> =>
  Redis.use((redis) =>
    redis.use("billing.entitlements.forget", (client) => client.del(entitlementsCacheKey(userId))),
  ).pipe(Effect.asVoid, Effect.ignore);

function parseCached(raw: string | null): CachedEntitlements | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as CachedEntitlements;
    return typeof parsed.fetchedAt === "number" && parsed.entitlements ? parsed : null;
  } catch {
    return null;
  }
}

/** Polar's customer state for a Kyomi user, through the `external_id` checkout set. */
export function polarSubscriptionsLoader(
  client: ReturnType<typeof createPolarCore>,
): LoadSubscriptions {
  const getState = getStateExternalCustomers(client);
  return async (userId) => {
    try {
      const state = await getState(userId);
      return state.type === "individual" ? state.active_subscriptions : [];
    } catch (error) {
      if (error instanceof PolarClientError && error.statusCode === 404) {
        return null;
      }
      throw error;
    }
  };
}

export class Billing extends Context.Service<Billing, BillingShape>()("kyomi/Billing") {
  /** Billing from `AppConfig`: Polar for plans, Redis for the cache. */
  static readonly layer = Layer.effect(
    Billing,
    Effect.gen(function* () {
      const config = yield* AppConfig;
      if (!config.FEATURE_BILLING || !config.POLAR_ACCESS_TOKEN || !config.POLAR_PRO_PRODUCT_ID) {
        return Billing.of(disabledBilling);
      }
      const client = createPolarCore({
        accessToken: config.POLAR_ACCESS_TOKEN,
        environment: config.POLAR_ENVIRONMENT,
      });
      return yield* makeBilling({
        proProductId: config.POLAR_PRO_PRODUCT_ID,
        loadSubscriptions: polarSubscriptionsLoader(client),
      });
    }),
  );

  /** Billing over a given loader (tests script Polar's answers). */
  static readonly layerWith = (options: {
    proProductId: string;
    loadSubscriptions: LoadSubscriptions;
  }) => Layer.effect(Billing, makeBilling(options));
}

const disabledBilling: BillingShape = {
  entitlements: () => Effect.succeed(BILLING_DISABLED_ENTITLEMENTS),
  forget: () => Effect.void,
};

const makeBilling = ({
  proProductId,
  loadSubscriptions,
}: {
  proProductId: string;
  loadSubscriptions: LoadSubscriptions;
}) =>
  Effect.gen(function* () {
    const redis = yield* Redis;
    const log = yield* AppLogger;

    const readCache = (userId: string) =>
      redis
        .use("billing.entitlements.read", (client) => client.get(entitlementsCacheKey(userId)))
        .pipe(
          Effect.map(parseCached),
          Effect.catch((error) =>
            log
              .warn("billing.entitlements.cache_read_failed", { error: serializeError(error) })
              .pipe(Effect.as(null)),
          ),
        );

    const writeCache = (userId: string, entry: CachedEntitlements) =>
      redis
        .use("billing.entitlements.write", (client) =>
          client.set(
            entitlementsCacheKey(userId),
            JSON.stringify(entry),
            "EX",
            ENTITLEMENTS_KEEP_SECONDS,
          ),
        )
        .pipe(Effect.asVoid, Effect.ignore);

    const entitlements = (userId: string) =>
      Effect.gen(function* () {
        const now = yield* Clock.currentTimeMillis;
        const cached = yield* readCache(userId);
        if (cached && now - cached.fetchedAt < ENTITLEMENTS_FRESH_MS) {
          return cached.entitlements;
        }

        const loaded = yield* Effect.tryPromise({
          try: () => loadSubscriptions(userId),
          catch: (cause) => new UpstreamError({ operation: "polar.customer_state", cause }),
        }).pipe(Effect.result);

        if (loaded._tag === "Failure") {
          yield* log.warn("billing.entitlements.polar_failed", {
            error: serializeError(loaded.failure.cause),
            servedStale: cached !== null,
          });
          if (cached) {
            return cached.entitlements;
          }
          return yield* Effect.fail(loaded.failure);
        }

        const fresh =
          loaded.success === null
            ? FREE_ENTITLEMENTS
            : entitlementsFromSubscriptions(loaded.success, proProductId);
        yield* writeCache(userId, { entitlements: fresh, fetchedAt: now });
        return fresh;
      });

    return Billing.of({
      entitlements,
      forget: (userId) => forgetEntitlements(userId).pipe(Effect.provideService(Redis, redis)),
    });
  });

/** The signed-in user's plan. */
export const currentEntitlements = Effect.gen(function* () {
  const { userId } = yield* CurrentUser;
  return yield* Billing.use((billing) => billing.entitlements(userId));
});

/**
 * Fail with 403 unless the signed-in user's plan is `plan`. Put this first in every handler for a
 * paid feature: the web app only reflects the plan, it never decides access.
 */
export const requirePlan = (plan: Exclude<BillingPlan, "free">) =>
  Effect.gen(function* () {
    const entitlements = yield* currentEntitlements;
    if (entitlements.plan !== plan) {
      return yield* Effect.fail(new Forbidden({ message: "This feature needs a Pro plan." }));
    }
    return entitlements;
  });
