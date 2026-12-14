import { describe, expect, test } from "bun:test";
import path from "node:path";
import { NATIVE_ORIGIN, nativeOrigin } from "@adapters/auth/native-origin";

// Better Auth keeps request state in module scope, so the test loads the same copy the plugin uses.
const authAdapterDir = path.dirname(
  Bun.resolveSync("@adapters/auth/native-origin", import.meta.dir),
);
const { betterAuth } = await import(Bun.resolveSync("better-auth", authAdapterDir));
const { memoryAdapter } = await import(
  Bun.resolveSync("better-auth/adapters/memory", authAdapterDir)
);

const API_ORIGIN = "http://api.pages.test";

function createTestAuth(plugins: unknown[]) {
  return betterAuth({
    baseURL: API_ORIGIN,
    secret: "native-origin-integration-test-secret",
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    rateLimit: { enabled: false },
    trustedOrigins: [API_ORIGIN, NATIVE_ORIGIN],
    // Better Auth switches both checks off when NODE_ENV is "test"; production runs with them on.
    advanced: { disableOriginCheck: false, disableCSRFCheck: false },
    plugins,
  }) as { handler: (request: Request) => Promise<Response> };
}

/** What the app sends once it holds a cookie: the cookie and no `Origin`. */
function signOut(headers: Record<string, string>) {
  return new Request(`${API_ORIGIN}/api/auth/sign-out`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: "better-auth.session_token=stale",
      ...headers,
    },
    body: "{}",
  });
}

describe("native origin", () => {
  test("without it a cookie-bearing request that has no Origin is refused", async () => {
    const response = await createTestAuth([]).handler(signOut({ "expo-origin": NATIVE_ORIGIN }));

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ message: "Missing or null Origin" });
  });

  test("the app's expo-origin stands in for the missing Origin", async () => {
    const response = await createTestAuth([nativeOrigin()]).handler(
      signOut({ "expo-origin": NATIVE_ORIGIN }),
    );

    expect(response.status).toBe(200);
  });

  test("an origin that is not trusted is still refused", async () => {
    const response = await createTestAuth([nativeOrigin()]).handler(
      signOut({ "expo-origin": "evil://" }),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ message: "Invalid origin" });
  });

  test("a request with its own Origin is not rewritten", async () => {
    const response = await createTestAuth([nativeOrigin()]).handler(
      signOut({ origin: "https://evil.example", "expo-origin": NATIVE_ORIGIN }),
    );

    expect(response.status).toBe(403);
  });

  test("a request with no origin of either kind is still refused", async () => {
    const response = await createTestAuth([nativeOrigin()]).handler(signOut({}));

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ message: "Missing or null Origin" });
  });
});
