import { expect, test } from "bun:test";
import { rankStarterBundleIds } from "@pages/ingest";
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
