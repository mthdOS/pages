import { createHmac } from "node:crypto";
import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { resolveBillingPlugin } from "@adapters/auth/billing";
import { Auth } from "@adapters/auth/service";
import { scriptedHttpClient } from "@api-tests/support/http";
import { fakeDb, fakeRedis, recordingLogger, testConfig } from "@api-tests/support/layers";

const WEBHOOK_SECRET = "whsec_test_secret";

const BILLING_ENV = {
  FEATURE_BILLING: "true",
  POLAR_ACCESS_TOKEN: "polar_oat_test",
  POLAR_WEBHOOK_SECRET: WEBHOOK_SECRET,
  POLAR_PRO_PRODUCT_ID: "00000000-0000-4000-8000-000000000000",
};

const baseConfig = {
  FEATURE_BILLING: false,
  POLAR_ENVIRONMENT: "sandbox" as const,
  POLAR_ACCESS_TOKEN: undefined,
  POLAR_WEBHOOK_SECRET: undefined,
  POLAR_PRO_PRODUCT_ID: undefined,
  WEB_ORIGIN: "http://localhost:3000",
};

/** A Polar webhook request signed the way Polar signs them (Standard Webhooks, HMAC-SHA256). */
function signedWebhook(body: string, secret = WEBHOOK_SECRET) {
  const id = "msg_test";
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", secret)
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return new Request("http://localhost:8000/api/auth/polar/webhooks", {
    method: "POST",
    body,
    headers: {
      "content-type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": String(timestamp),
      "webhook-signature": `v1,${signature}`,
    },
  });
}

function billingAuth() {
  const logger = recordingLogger();
  const forgotten: string[] = [];
  const layer = Auth.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        testConfig(BILLING_ENV),
        fakeDb(),
        fakeRedis({
          del: async (key: string) => {
            forgotten.push(key);
            return 1;
          },
        }),
        logger.layer,
        scriptedHttpClient(() => new Error("no network in this test")),
      ),
    ),
  );
  const handle = (request: Request) =>
    Effect.runPromise(
      Effect.scoped(
        Auth.use((auth) => auth.handle(request)).pipe(Effect.provide(layer)),
      ) as Effect.Effect<Response>,
    );
  return { handle, entries: logger.entries, forgotten };
}

describe("billing plugin", () => {
  test("is absent while billing is off", () => {
    expect(resolveBillingPlugin({ config: baseConfig, onEvent: () => {} })).toBeUndefined();
  });

  test("refuses to build without its Polar credentials", () => {
    expect(() =>
      resolveBillingPlugin({
        config: { ...baseConfig, FEATURE_BILLING: true, POLAR_ACCESS_TOKEN: "polar_oat_test" },
        onEvent: () => {},
      }),
    ).toThrow("Polar credentials are required when billing is enabled");
  });

  test("builds the Polar plugin when billing is on", () => {
    const plugin = resolveBillingPlugin({
      config: {
        ...baseConfig,
        FEATURE_BILLING: true,
        POLAR_ACCESS_TOKEN: BILLING_ENV.POLAR_ACCESS_TOKEN,
        POLAR_WEBHOOK_SECRET: WEBHOOK_SECRET,
        POLAR_PRO_PRODUCT_ID: BILLING_ENV.POLAR_PRO_PRODUCT_ID,
      },
      onEvent: () => {},
    });
    expect(plugin?.id).toBe("polar");
    expect(Object.keys(plugin?.endpoints ?? {})).toEqual(
      expect.arrayContaining(["checkout", "portal", "polarWebhooks"]),
    );
  });
});

describe("billing webhooks through the Auth layer", () => {
  test("an unsigned webhook is rejected", async () => {
    const { handle } = billingAuth();
    const response = await handle(
      new Request("http://localhost:8000/api/auth/polar/webhooks", {
        method: "POST",
        body: "{}",
        headers: { "content-type": "application/json" },
      }),
    );
    expect(response.status).toBe(403);
  });

  test("a webhook signed with another secret is rejected", async () => {
    const { handle, entries } = billingAuth();
    const body = JSON.stringify({ type: "subscription.active", data: { id: "sub_test" } });
    const response = await handle(signedWebhook(body, "whsec_someone_else"));
    expect(response.status).toBe(403);
    expect(entries.some((entry) => entry.event === "billing.webhook.received")).toBe(false);
  });

  test("a signed webhook is accepted, logged without its payload, and clears the plan cache", async () => {
    const { handle, entries, forgotten } = billingAuth();
    const body = JSON.stringify({
      type: "subscription.active",
      timestamp: new Date().toISOString(),
      data: { id: "sub_test", customer: { email: "reader@example.com", external_id: "user_1" } },
    });
    const response = await handle(signedWebhook(body));
    expect(response.status).toBe(200);
    // The log is written on a background fiber; give it a turn to run.
    await new Promise((resolve) => setTimeout(resolve, 10));
    const logged = entries.find((entry) => entry.event === "billing.webhook.received");
    expect(logged?.context).toEqual({
      type: "subscription.active",
      objectId: "sub_test",
      customerExternalId: "user_1",
    });
    expect(forgotten).toEqual(["billing:entitlements:v1:user_1"]);
  });
});
