import { embedTexts, type EmbeddingClassifierConfig } from "./embeddings";
import { starterBundleLimit, starterBundles } from "./starter-bundles";

type Bundle = (typeof starterBundles)[number];

/**
 * Added to the cosine similarity when the curated catalog already ties a bundle to an interest.
 * The encoder is a small static model, so the editorial mapping breaks near-ties instead of being
 * discarded: a bundle written for an interest should beat a merely similar one.
 */
const CURATED_PRIMARY_BONUS = 0.12;
const CURATED_NEIGHBOUR_BONUS = 0.04;

function bundleText(bundle: Bundle): string {
  const sources = bundle.feeds.map((feed) => feed.title).join(", ");
  return `${bundle.title}. ${bundle.description}. ${sources}`;
}

function interestText(interest: string): string {
  return `Articles, essays and publications about ${interest}`;
}

function normalize(vector: readonly number[]): number[] {
  const length = Math.hypot(...vector);
  return length === 0 ? [...vector] : vector.map((value) => value / length);
}

function dot(a: readonly number[], b: readonly number[]): number {
  let total = 0;
  for (let index = 0; index < a.length; index += 1) {
    total += a[index]! * b[index]!;
  }
  return total;
}

// The catalog is static, so its vectors only change with the encoder. Keep them for the process.
let catalogVectors: Promise<number[][]> | undefined;

function embedCatalog(config: EmbeddingClassifierConfig): Promise<number[][]> {
  if (config.encode) {
    return embedTexts(starterBundles.map(bundleText), config).then((vectors) =>
      vectors.map(normalize),
    );
  }
  catalogVectors ??= embedTexts(starterBundles.map(bundleText), config)
    .then((vectors) => vectors.map(normalize))
    .catch((cause: unknown) => {
      catalogVectors = undefined;
      throw cause;
    });
  return catalogVectors;
}

/**
 * Ranks the starter bundles for the chosen interests with the local encoder.
 *
 * Each interest and each bundle (title, description and source names) is embedded; a bundle's
 * score for an interest is cosine similarity plus a small bonus when the curated catalog maps the
 * two. The list then takes, in the order the reader chose them, the best unused bundle for each
 * interest, so every interest is represented, and fills the remaining slots with the bundles that
 * match any interest best. Returns bundle ids, best first. Rejects when the encoder is
 * unavailable; callers fall back to `recommendStarterBundles`.
 */
export async function rankStarterBundleIds(
  interests: readonly string[],
  config: EmbeddingClassifierConfig = {},
  limit = starterBundleLimit,
): Promise<string[]> {
  if (interests.length === 0) {
    return starterBundles.slice(0, limit).map((bundle) => bundle.id);
  }

  const [bundleVectors, interestVectors] = await Promise.all([
    embedCatalog(config),
    embedTexts(interests.map(interestText), config).then((vectors) => vectors.map(normalize)),
  ]);

  const scores = starterBundles.map((bundle, bundleIndex) =>
    interests.map((interest, interestIndex) => {
      const position = (bundle.interests as readonly string[]).indexOf(interest);
      const bonus =
        position === 0 ? CURATED_PRIMARY_BONUS : position > 0 ? CURATED_NEIGHBOUR_BONUS : 0;
      return dot(bundleVectors[bundleIndex]!, interestVectors[interestIndex]!) + bonus;
    }),
  );

  const picked: number[] = [];
  const taken = new Set<number>();
  function take(index: number) {
    picked.push(index);
    taken.add(index);
  }

  for (let interestIndex = 0; interestIndex < interests.length && picked.length < limit; ) {
    let best = -1;
    for (let bundleIndex = 0; bundleIndex < starterBundles.length; bundleIndex += 1) {
      if (taken.has(bundleIndex)) continue;
      if (best === -1 || scores[bundleIndex]![interestIndex]! > scores[best]![interestIndex]!) {
        best = bundleIndex;
      }
    }
    if (best === -1) break;
    take(best);
    interestIndex += 1;
  }

  const rest = starterBundles
    .map((_, index) => index)
    .filter((index) => !taken.has(index))
    .sort((a, b) => Math.max(...scores[b]!) - Math.max(...scores[a]!) || a - b);
  for (const index of rest) {
    if (picked.length >= limit) break;
    take(index);
  }

  return picked.map((index) => starterBundles[index]!.id);
}
