// Value: protects=the eval's `m2m100` provider sends production-shaped requests (plain text, M2M100 language codes) and grades the text that was actually translated;
//   fails_when=the provider stops using the production adapter, maps zh-Hans wrongly, skips the 6,000-character limit, or the judge sees text that was never sent;
//   why_new=the baseline arm is new, and a baseline that drifts from production makes every comparison against it meaningless;
//   seam=local fake of the Worker's /translate route;
//   no_claim=green does not prove the deployed Worker, its token, or translation quality.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  chunkParagraphs,
  runCase,
  type EvalCase,
} from "../../../../../../scripts/evals/translation/translation";

type Seen = { auth: string | null; body: Record<string, string> };

let server: ReturnType<typeof Bun.serve>;
const seen: Seen[] = [];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      const body = (await request.json()) as Record<string, string>;
      seen.push({ auth: request.headers.get("authorization"), body });
      return Response.json({
        translated_text: `[${body.target_language}] ${body.text.slice(0, 20)}`,
      });
    },
  });
  process.env.CLOUDFLARE_TRANSLATIONS_URL = `http://localhost:${server.port}/translate`;
  process.env.CLOUDFLARE_TRANSLATIONS_TOKEN = "test-token";
});
afterAll(() => server.stop(true));

const evalCase = (overrides: Partial<EvalCase>): EvalCase => ({
  id: "case",
  prompt: "p",
  tags: [],
  meta: { article_id: "a", language: "de", source_words: 3, html_chars: 10 },
  html: "<p>Hello world</p>",
  text: "Hello world",
  language: "de",
  sourceLanguage: "en",
  ...overrides,
});

describe("eval production provider", () => {
  test("sends plain text with M2M100 codes and the bearer token", async () => {
    seen.length = 0;
    const run = await runCase(evalCase({ language: "zh-Hans" }), { model: "m2m100" });

    expect(seen).toEqual([
      {
        auth: "Bearer test-token",
        body: { text: "Hello world", source_language: "en", target_language: "zh" },
      },
    ]);
    expect(run).toMatchObject({
      plainText: true,
      status: "ok",
      source: "Hello world",
      model: "m2m100",
    });
  });

  test("cuts long articles at a paragraph and reports what was translated", async () => {
    seen.length = 0;
    const paragraph = "word ".repeat(1_000).trim();
    const text = `${paragraph}\n\n${paragraph}`;

    const run = await runCase(evalCase({ text }), { model: "m2m100" });

    expect(run.status).toBe("truncated");
    expect(run.source).toBe(paragraph);
    expect(seen[0]?.body.text).toBe(paragraph);
  });

  test("m2m100-chunked sends sentence-sized requests and keeps paragraph breaks", async () => {
    seen.length = 0;
    const sentence = "This is a sentence of moderate length that fills space. ";
    const paragraph = sentence.repeat(20).trim();
    const run = await runCase(evalCase({ text: `${paragraph}\n\n${paragraph}` }), {
      model: "m2m100-chunked",
    });
    expect(seen.length).toBeGreaterThan(2);
    expect(seen.every((request) => request.body.text.length <= 400)).toBe(true);
    expect(run.output.split("\n\n")).toHaveLength(2);
    expect(run.status).toBe("ok");
  });

  test("chunkParagraphs packs sentences and never splits one", () => {
    const chunks = chunkParagraphs("One. Two. Three.\n\nFour.", 10);
    expect(chunks).toEqual([["One. Two.", "Three."], ["Four."]]);
  });
});
