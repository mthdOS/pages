import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import {
  cleartextAdvice,
  isCleartextAllowed,
} from "../../../../../apps/mobile/src/lib/auth/cleartext";
import "../native-boundaries";

// origin.ts imports nitro-ui-core, which throws outside a device unless the boundary is mocked first.
const { parseAuthOrigin } = await import("../../../../../apps/mobile/src/lib/auth/origin");

describe("cleartext hosts", () => {
  test.each([
    "localhost",
    "mac",
    "printer.local",
    "enkangs-macbook-pro.tailca9724.ts.net",
    "127.0.0.1",
    "10.0.2.2",
    "192.168.1.20",
    "172.16.0.4",
    "169.254.1.1",
    "[::1]",
  ])("allows %s", (host) => {
    expect(isCleartextAllowed(host)).toBe(true);
  });

  test.each(["100.110.45.117", "172.32.0.1", "8.8.8.8", "api.example.com"])("blocks %s", (host) => {
    expect(isCleartextAllowed(host)).toBe(false);
  });

  test("only http origins can be refused", () => {
    expect(cleartextAdvice("https://100.110.45.117:8000")).toBeNull();
    expect(cleartextAdvice("not a url")).toBeNull();
    expect(cleartextAdvice("http://100.110.45.117:8000")).toContain("*.ts.net");
  });
});

describe("development origin", () => {
  const ios = { dev: true, platform: "ios" };

  test("refuses a bare Tailscale address on iOS and names the fix", () => {
    expect(() => parseAuthOrigin("http://100.110.45.117:8000", ios)).toThrow(
      "EXPO_PUBLIC_AUTH_ORIGIN: http://100.110.45.117:8000 is plain http",
    );
  });

  test("accepts a MagicDNS name, a local address and an https origin", () => {
    expect(parseAuthOrigin("http://mac.tailca9724.ts.net:8000/", ios)).toBe(
      "http://mac.tailca9724.ts.net:8000",
    );
    expect(parseAuthOrigin("http://192.168.1.20:8000", ios)).toBe("http://192.168.1.20:8000");
    expect(parseAuthOrigin("https://100.110.45.117", ios)).toBe("https://100.110.45.117");
  });

  test("leaves Android to its own network security configuration", () => {
    expect(parseAuthOrigin("http://100.110.45.117:8000", { dev: true, platform: "android" })).toBe(
      "http://100.110.45.117:8000",
    );
  });
});

describe("App Transport Security in Info.plist", () => {
  const plist = readFileSync(
    join(import.meta.dir, "../../../../../apps/mobile/ios/Pages/Info.plist"),
    "utf8",
  );

  test("allows local networking and clear text to Tailscale names", () => {
    expect(plist).toMatch(/<key>NSAllowsLocalNetworking<\/key>\s*<true\/>/);
    expect(plist).toMatch(
      /<key>ts\.net<\/key>\s*<dict>\s*<key>NSIncludesSubdomains<\/key>\s*<true\/>\s*<key>NSExceptionAllowsInsecureHTTPLoads<\/key>\s*<true\/>/,
    );
  });

  test("never disables App Transport Security for the whole app", () => {
    expect(plist).not.toMatch(/<key>NSAllowsArbitraryLoads<\/key>\s*<true\/>/);
  });
});
