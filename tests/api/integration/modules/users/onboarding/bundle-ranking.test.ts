import { expect, test } from "bun:test";
import { rankBundleFeeds, rankStarterBundleIds } from "@pages/ingest";
import { starterBundles } from "@pages/ingest/ingestion/starter-bundles";

// A deterministic bag-of-words encoder: texts that share words get similar vectors.
const DIMENSIONS = 64;
async function encode(texts: readonly string[]): Promise<number[][]> {
  return texts.map((text) => {
    const vector = new Array<number>(DIMENSIONS).fill(0);
    for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
      let hash = 0;
      for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) % DIMENSIONS;
      vector[hash]! += 1;
    }
    return vector;
  });
}

const config = { encode };

test("ranks one bundle per chosen interest first, in the order chosen", async () => {
  const ids = await rankStarterBundleIds(["AI & ML", "Technology", "Science & Research"], config);
  const byId = new Map(starterBundles.map((bundle) => [bundle.id, bundle]));
  expect(ids).toHaveLength(6);
  expect(new Set(ids).size).toBe(ids.length);
  expect(byId.get(ids[0]!)!.interests[0]).toBe("AI & ML");
  expect(byId.get(ids[1]!)!.interests[0]).toBe("Technology");
  expect(byId.get(ids[2]!)!.interests[0]).toBe("Science & Research");
});

test("only returns known bundle ids and honours the limit", async () => {
  const known = new Set(starterBundles.map((bundle) => bundle.id));
  const ids = await rankStarterBundleIds(["Sports", "Food & Travel", "Design & UX"], config, 4);
  expect(ids).toHaveLength(4);
  for (const id of ids) expect(known.has(id)).toBe(true);
});

test("falls back to catalog order without interests", async () => {
  expect(await rankStarterBundleIds([], config, 3)).toEqual(
    starterBundles.slice(0, 3).map((bundle) => bundle.id),
  );
});

test("rejects when the encoder fails so callers can fall back", async () => {
  await expect(
    rankStarterBundleIds(["Sports"], {
      encode: async () => {
        throw new Error("encoder unavailable");
      },
    }),
  ).rejects.toThrow("encoder unavailable");
});

const candidate = (
  title: string,
  url: string,
  confidence: number,
  subscriberCount = 0,
  description: string | null = null,
) => ({ title, url, siteUrl: new URL(url).origin, description, confidence, subscriberCount });

test("feed generation keeps one feed per publisher and prefers confident, relevant feeds", async () => {
  const feeds = await rankBundleFeeds(
    "Security & Privacy",
    [
      candidate("Security Weekly", "https://example.com/a.xml", 0.9, 10, "security privacy news"),
      candidate("Security Weekly Podcast", "https://www.example.com/b.xml", 0.8, 5),
      candidate("Garden Notes", "https://garden.test/feed", 0.2, 1, "plants and soil"),
      candidate("Privacy Digest", "https://digest.test/feed", 0.85, 3, "privacy security"),
    ],
    config,
    3,
  );
  expect(feeds.map((feed) => feed.url)).toEqual([
    "https://example.com/a.xml",
    "https://digest.test/feed",
    "https://garden.test/feed",
  ]);
});

test("feed generation is deterministic and returns nothing without candidates", async () => {
  expect(await rankBundleFeeds("Sports", [], config)).toEqual([]);
  const input = [
    candidate("A", "https://a.test/feed", 0.5),
    candidate("B", "https://b.test/feed", 0.5),
  ];
  expect(await rankBundleFeeds("Sports", input, config)).toEqual(
    await rankBundleFeeds("Sports", [...input].reverse(), config),
  );
});

test("onboarding accepts generated bundle ids but rejects unknown or malformed ones", async () => {
  const { patch } = await import("@modules/users/onboarding/schemas");
  expect(patch.safeParse({ bundleIds: ["gen-ai-ml", "science"] }).success).toBe(true);
  for (const bundleIds of [["gen-"], ["gen-AI"], ["custom"], ["gen-ai-ml", "gen-ai-ml"]]) {
    expect(patch.safeParse({ bundleIds }).success).toBe(false);
  }
});
