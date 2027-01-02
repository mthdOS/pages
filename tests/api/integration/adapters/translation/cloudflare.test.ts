import { describe, expect, test } from "bun:test";
import {
  MAX_CLOUDFLARE_TRANSLATION_CHARS,
  TRANSLATION_CHUNK_CHARS,
  TRANSLATION_DEADLINE_MS,
  translateTextWithCloudflare,
} from "@adapters/translation/cloudflare";
import type { CloudflareTranslationConfig } from "@config/translations";
import { TRANSLATION_LEASE_MS } from "@modules/articles/reader/translations/store";

const config: CloudflareTranslationConfig = {
  apiUrl: "https://translations.test/translate",
  apiKey: "test-token",
  model: "@cf/meta/m2m100-1.2b",
  timeoutMs: 1_000,
};

describe("Cloudflare article translations", () => {
  test("sends the Worker contract and returns translated text", async () => {
    let request: Request | undefined;

    const translated = await translateTextWithCloudflare(
      {
        text: "Pages organizes your feeds.",
        sourceLanguage: "en",
        targetLanguage: "es",
      },
      config,
      {
        fetchImpl: async (input, init) => {
          request = new Request(input, init);
          return Response.json({
            translated_text: "Pages organiza tus feeds.",
          });
        },
      },
    );

    expect(translated).toBe("Pages organiza tus feeds.");
    expect(request?.headers.get("Authorization")).toBe("Bearer test-token");
    expect(await request?.json()).toEqual({
      text: "Pages organizes your feeds.",
      source_language: "en",
      target_language: "es",
    });
  });

  test("translates long text in sentence-sized chunks and keeps paragraph breaks", async () => {
    const sentence = "This is a sentence of moderate length that fills space. ";
    const paragraph = sentence.repeat(20).trim();
    const sent: string[] = [];

    const translated = await translateTextWithCloudflare(
      { text: `${paragraph}\n\n${paragraph}`, sourceLanguage: "en", targetLanguage: "de" },
      config,
      {
        fetchImpl: async (_url, init) => {
          const { text } = JSON.parse(String(init.body)) as { text: string };
          sent.push(text);
          return Response.json({ translated_text: `[${text.length}]` });
        },
      },
    );

    expect(sent.length).toBeGreaterThan(2);
    expect(sent.every((text) => text.length <= TRANSLATION_CHUNK_CHARS)).toBe(true);
    expect(translated.split("\n\n")).toHaveLength(2);
  });

  test("joins chunks without spaces for Japanese and Chinese", async () => {
    const text = "First sentence. ".repeat(40).trim();
    const translated = await translateTextWithCloudflare(
      { text, sourceLanguage: "en", targetLanguage: "ja" },
      config,
      { fetchImpl: async () => Response.json({ translated_text: "あ。" }) },
    );
    expect(translated).not.toContain(" ");
  });

  test("fails the whole translation when one chunk fails", async () => {
    let calls = 0;
    await expect(
      translateTextWithCloudflare(
        { text: "A sentence here. ".repeat(60), sourceLanguage: "en", targetLanguage: "es" },
        config,
        {
          fetchImpl: async () =>
            ++calls === 2
              ? new Response("no", { status: 500 })
              : Response.json({ translated_text: "x" }),
        },
      ),
    ).rejects.toMatchObject({ code: "TRANSLATION_PROVIDER_FAILED" });
  });

  test("rejects article text beyond the Worker limit", async () => {
    await expect(
      translateTextWithCloudflare(
        {
          text: "x".repeat(MAX_CLOUDFLARE_TRANSLATION_CHARS + 1),
          sourceLanguage: "en",
          targetLanguage: "es",
        },
        config,
      ),
    ).rejects.toMatchObject({
      code: "TRANSLATION_CONTENT_TOO_LARGE",
      _tag: "PayloadTooLarge",
    });
  });

  test("does not accept malformed Worker responses", async () => {
    await expect(
      translateTextWithCloudflare(
        { text: "Hello", sourceLanguage: "en", targetLanguage: "es" },
        config,
        { fetchImpl: async () => Response.json({}) },
      ),
    ).rejects.toMatchObject({
      code: "TRANSLATION_PROVIDER_INVALID_RESPONSE",
      _tag: "BadGateway",
    });
  });

  describe("when a chunk of a long article does not come back", () => {
    const article = "This is a sentence of moderate length that fills space. ".repeat(100).trim();
    const input = { text: article, sourceLanguage: "en", targetLanguage: "es" };
    const until = (signal: AbortSignal | null | undefined) =>
      new Promise<never>((_, reject) =>
        signal?.addEventListener("abort", () => reject(signal.reason)),
      );

    test("the first failure is reported and no further chunk is sent", async () => {
      let calls = 0;
      let aborted = 0;

      const failure = await translateTextWithCloudflare(input, config, {
        fetchImpl: async (_url, init) => {
          calls += 1;
          if (calls === 1) {
            return new Response("", { status: 429 });
          }
          return until(init.signal).finally(() => {
            aborted += 1;
          });
        },
      }).catch((error: unknown) => error);

      expect(failure).toMatchObject({ code: "TRANSLATION_PROVIDER_RATE_LIMITED" });
      await Bun.sleep(5);
      expect({ calls, aborted }).toEqual({ calls: 4, aborted: 3 });
    });

    test("all chunks together stay within one deadline, shorter than the job's lease", async () => {
      const failure = await translateTextWithCloudflare(input, config, {
        deadlineMs: 20,
        fetchImpl: async (_url, init) => until(init.signal),
      }).catch((error: unknown) => error);

      expect(failure).toMatchObject({ code: "TRANSLATION_PROVIDER_TIMEOUT" });
      expect(TRANSLATION_DEADLINE_MS).toBeLessThan(TRANSLATION_LEASE_MS);
    });
  });
});
