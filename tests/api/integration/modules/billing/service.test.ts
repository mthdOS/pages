import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { entitlementsCacheKey } from "@adapters/redis/entitlements";
import {
  Billing,
  ENTITLEMENTS_FRESH_MS,
  currentEntitlements,
  requirePlan,
  type LoadSubscriptions,
} from "@modules/billing/service";
import type { PolarSubscriptionState } from "@modules/billing/entitlements";
import { CurrentUser } from "@shared/effect/request";
import { fakeRedis, recordingLogger, testConfig } from "@api-tests/support/layers";

const PRO_PRODUCT_ID = "prod_pro";
const USER_ID = "user_1";

const proSubscription: PolarSubscriptionState = {
  product_id: PRO_PRODUCT_ID,
  status: "active",
  current_period_end: "2027-01-09T00:00:00Z",
  cancel_at_period_end: false,
  trial_end: null,
};

/** An in-memory Redis with the three commands the cache uses. */
function memoryRedis(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const layer = fakeRedis({
    get: async (key: string) => store.get(key) ?? null,
    set: async (key: string, value: string) => {
      store.set(key, value);
      return "OK";
    },
    del: async (key: string) => (store.delete(key) ? 1 : 0),
  });
  return { store, layer };
}

function setup({ load, cache = {} }: { load: LoadSubscriptions; cache?: Record<string, string> }) {
  const calls: string[] = [];
  const redis = memoryRedis(cache);
  const logger = recordingLogger();
  const layer = Billing.layerWith({
    proProductId: PRO_PRODUCT_ID,
    loadSubscriptions: (userId) => {
      calls.push(userId);
      return load(userId);
    },
  }).pipe(Layer.provide(Layer.mergeAll(redis.layer, logger.layer)));
  const run = <A, E>(effect: Effect.Effect<A, E, Billing | CurrentUser>) =>
    Effect.runPromise(
      effect.pipe(
        Effect.provide(layer),
        Effect.provideService(CurrentUser, { userId: USER_ID }),
      ) as Effect.Effect<A, E>,
    );
  return { calls, store: redis.store, entries: logger.entries, run };
}

const cachedEntry = (plan: "free" | "pro", fetchedAt: number) =>
  JSON.stringify({
    entitlements: { billingEnabled: true, plan, hasBillingAccount: true, subscription: null },
    fetchedAt,
  });

describe("Billing", () => {
  test("every account is on Free while billing is off", async () => {
    const layer = Billing.layer.pipe(
      Layer.provide(Layer.mergeAll(testConfig(), fakeRedis(), recordingLogger().layer)),
    );
    const entitlements = await Effect.runPromise(
      Billing.use((billing) => billing.entitlements(USER_ID)).pipe(Effect.provide(layer)),
    );
    expect(entitlements).toEqual({
      billingEnabled: false,
      plan: "free",
      hasBillingAccount: false,
      subscription: null,
    });
  });

  test("a user Polar has never seen is on Free", async () => {
    const { run, store } = setup({ load: async () => null });
    expect(await run(currentEntitlements)).toEqual({
      billingEnabled: true,
      plan: "free",
      hasBillingAccount: false,
      subscription: null,
    });
    expect(store.has(entitlementsCacheKey(USER_ID))).toBe(true);
  });

  test("an active Pro subscription is Pro, with its period", async () => {
    const { run } = setup({
      load: async () => [{ ...proSubscription, cancel_at_period_end: true }],
    });
    expect(await run(currentEntitlements)).toEqual({
      billingEnabled: true,
      plan: "pro",
      hasBillingAccount: true,
      subscription: {
        status: "active",
        currentPeriodEnd: "2027-01-09T00:00:00Z",
        cancelAtPeriodEnd: true,
        trialEnd: null,
      },
    });
  });

  test("a subscription to another product is not Pro", async () => {
    const { run } = setup({ load: async () => [{ ...proSubscription, product_id: "prod_other" }] });
    expect(await run(currentEntitlements)).toMatchObject({ plan: "free", hasBillingAccount: true });
  });

  test("a fresh cached plan is served without asking Polar", async () => {
    const { run, calls } = setup({
      load: async () => null,
      cache: { [entitlementsCacheKey(USER_ID)]: cachedEntry("pro", Date.now()) },
    });
    expect((await run(currentEntitlements)).plan).toBe("pro");
    expect(calls).toEqual([]);
  });

  test("a stale cached plan is refreshed from Polar", async () => {
    const { run, calls } = setup({
      load: async () => null,
      cache: {
        [entitlementsCacheKey(USER_ID)]: cachedEntry("pro", Date.now() - ENTITLEMENTS_FRESH_MS - 1),
      },
    });
    expect((await run(currentEntitlements)).plan).toBe("free");
    expect(calls).toEqual([USER_ID]);
  });

  test("while Polar is down, the last known plan is served", async () => {
    const { run, entries } = setup({
      load: async () => {
        throw new Error("polar unreachable");
      },
      cache: { [entitlementsCacheKey(USER_ID)]: cachedEntry("pro", 0) },
    });
    expect((await run(currentEntitlements)).plan).toBe("pro");
    expect(
      entries.find((entry) => entry.event === "billing.entitlements.polar_failed")?.context,
    ).toMatchObject({ servedStale: true });
  });

  test("while Polar is down with nothing cached, the read fails as an upstream error", async () => {
    const { run } = setup({
      load: async () => {
        throw new Error("polar unreachable");
      },
    });
    const error = await run(Effect.flip(currentEntitlements));
    expect(error).toMatchObject({ _tag: "UpstreamError" });
  });

  test("forget drops the cached plan", async () => {
    const { run, store } = setup({
      load: async () => null,
      cache: { [entitlementsCacheKey(USER_ID)]: cachedEntry("pro", Date.now()) },
    });
    await run(Billing.use((billing) => billing.forget(USER_ID)));
    expect(store.has(entitlementsCacheKey(USER_ID))).toBe(false);
  });
});

describe("requirePlan", () => {
  test("refuses a Free user with 403", async () => {
    const { run } = setup({ load: async () => null });
    const error = await run(Effect.flip(requirePlan("pro")));
    expect(error).toMatchObject({ _tag: "Forbidden" });
  });

  test("lets a Pro user through", async () => {
    const { run } = setup({ load: async () => [proSubscription] });
    expect((await run(requirePlan("pro"))).plan).toBe("pro");
  });
});
