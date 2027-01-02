import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import {
  explainBlockedRequest,
  fetchMobile,
  prefetchMobile,
} from "../../../../apps/mobile/src/lib/fetch";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.restore();
});
const headers = (key: string, cookie = "session=a") => ({ prefetchKey: key, cookie });

describe("native fetch prefetch contract", () => {
  test("joins one request, strips the internal header and returns independent bodies", async () => {
    const fetch = mock(async (_url: unknown, init?: RequestInit) => {
      expect(new Headers(init?.headers).has("prefetchKey")).toBe(false);
      expect(new Headers(init?.headers).get("cookie")).toBe("session=a");
      return new Response("article");
    });
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/join", { headers: headers("join") });
    const first = await fetchMobile("https://pages.invalid/join", { headers: headers("join") });
    const second = await fetchMobile("https://pages.invalid/join", { headers: headers("join") });
    expect(await first.text()).toBe("article");
    expect(await second.text()).toBe("article");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("never shares a prefetched response across accounts", async () => {
    const fetch = mock(
      async (_url: unknown, init?: RequestInit) =>
        new Response(new Headers(init?.headers).get("cookie")),
    );
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/accounts", { headers: headers("accounts") });
    const response = await fetchMobile("https://pages.invalid/accounts", {
      headers: headers("accounts", "session=b"),
    });
    expect(await response.text()).toBe("session=b");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("aborts a joined consumer promptly without cancelling the shared prefetch", async () => {
    let finish!: (response: Response) => void;
    globalThis.fetch = mock(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    ) as unknown as typeof globalThis.fetch;
    const prefetch = prefetchMobile("https://pages.invalid/abort", { headers: headers("abort") });
    const controller = new AbortController();
    const joined = fetchMobile("https://pages.invalid/abort", {
      headers: headers("abort"),
      signal: controller.signal,
    });
    const reason = new Error("reader left");
    controller.abort(reason);
    await expect(joined).rejects.toBe(reason);
    finish(new Response("still available"));
    await prefetch;
    expect(
      await (
        await fetchMobile("https://pages.invalid/abort", { headers: headers("abort") })
      ).text(),
    ).toBe("still available");
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test("expires the prior native cache's five-second freshness window", async () => {
    let now = 1000;
    spyOn(Date, "now").mockImplementation(() => now);
    const fetch = mock(async () => new Response("fresh"));
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/expiry", { headers: headers("expiry") });
    now += 5001;
    await fetchMobile("https://pages.invalid/expiry", { headers: headers("expiry") });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("a failed prefetch can retry and never caches a mutation", async () => {
    const fetch = mock(async () => {
      throw new Error("offline");
    });
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await expect(
      prefetchMobile("https://pages.invalid/retry", { headers: headers("retry") }),
    ).rejects.toThrow("offline");
    globalThis.fetch = mock(
      async () => new Response("retried"),
    ) as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/retry", { headers: headers("retry") });
    expect(
      await (
        await fetchMobile("https://pages.invalid/retry", { headers: headers("retry") })
      ).text(),
    ).toBe("retried");
    await expect(
      prefetchMobile("https://pages.invalid/post", { headers: headers("post"), method: 2 }),
    ).rejects.toThrow("GET");
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("requests blocked by App Transport Security", () => {
  const atsMessage =
    "The resource could not be loaded because the App Transport Security policy requires the use of a secure connection.";

  test("names the blocked address without its query string", async () => {
    globalThis.fetch = mock(async () => {
      throw new Error(atsMessage);
    }) as unknown as typeof globalThis.fetch;
    const failure = await fetchMobile("http://100.110.45.117:8000/api/me?token=secret").catch(
      (error: Error) => error,
    );

    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toContain(atsMessage);
    expect((failure as Error).message).toContain("http://100.110.45.117:8000/api/me");
    expect((failure as Error).message).not.toContain("secret");
    expect((failure as Error).message).toContain("EXPO_PUBLIC_AUTH_ORIGIN");
  });

  test("leaves every other failure untouched", async () => {
    const offline = new Error("The Internet connection appears to be offline.");
    globalThis.fetch = mock(async () => {
      throw offline;
    }) as unknown as typeof globalThis.fetch;

    expect(await fetchMobile("https://pages.invalid/x").catch((error) => error)).toBe(offline);
    expect(explainBlockedRequest("https://pages.invalid/x", "not an error")).toBe("not an error");
  });

  test("explains a blocked prefetch the same way", async () => {
    globalThis.fetch = mock(async () => {
      throw new Error(atsMessage);
    }) as unknown as typeof globalThis.fetch;

    await expect(
      prefetchMobile("http://example.test/feed", { headers: headers("blocked") }),
    ).rejects.toThrow("http://example.test/feed");
  });
});
