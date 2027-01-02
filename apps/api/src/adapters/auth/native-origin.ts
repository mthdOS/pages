import type { BetterAuthPlugin } from "better-auth";

/** The origin the mobile app presents; it is a custom scheme, not a web origin. */
export const NATIVE_ORIGIN = "pages://";

/**
 * Native HTTP clients send no `Origin` header, and Better Auth refuses any request that carries a
 * cookie without one. The mobile client names its origin in `expo-origin`; this copies it into
 * `Origin` when the request has none, so the usual trusted-origins check applies to it. A request
 * that already has an `Origin` or `Referer` is left alone.
 */
export function nativeOrigin() {
  return {
    id: "native-origin",
    async onRequest(request: Request) {
      if (request.headers.get("origin") || request.headers.get("referer")) return;
      const origin = request.headers.get("expo-origin");
      if (!origin) return;
      const headers = new Headers(request.headers);
      headers.set("origin", origin);
      return { request: new Request(request, { headers }) };
    },
  } satisfies BetterAuthPlugin;
}
