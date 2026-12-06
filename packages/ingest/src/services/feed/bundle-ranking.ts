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

export type BundleFeedCandidate = {
  title: string;
  url: string;
  siteUrl: string | null;
  description: string | null;
  /** The classifier's probability for the interest, 0 to 1. */
  confidence: number;
  subscriberCount: number;
};

export type BundleFeed = { title: string; url: string; siteUrl: string };

const FEED_TEXT_CHARS = 400;
// Confidence says the feed is about the interest, similarity re-reads its own words against the
// interest, popularity keeps obscure feeds out of a first-run list.
const CONFIDENCE_WEIGHT = 0.45;
const SIMILARITY_WEIGHT = 0.35;
const POPULARITY_WEIGHT = 0.2;

function publisherKey(candidate: BundleFeedCandidate): string {
  try {
    return new URL(candidate.siteUrl || candidate.url).hostname.replace(/^www\./, "");
  } catch {
    return candidate.url;
  }
}

function minMax(values: readonly number[]): (value: number) => number {
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  return (value) => (span === 0 ? 0.5 : (value - low) / span);
}

/**
 * Picks the feeds that best represent one interest from classifier-selected candidates.
 *
 * Candidates are scored on classifier confidence, cosine similarity between the interest and the
 * feed's title and description (local encoder), and subscriber count (log-scaled). One feed per
 * publisher is kept so a single site cannot fill the bundle. Returns fewer than `limit` when the
 * candidates run out. Ties break on URL so the same catalog always gives the same bundle.
 */
export async function rankBundleFeeds(
  interest: string,
  candidates: readonly BundleFeedCandidate[],
  config: EmbeddingClassifierConfig = {},
  limit = 5,
): Promise<BundleFeed[]> {
  if (candidates.length === 0) return [];

  const [interestVector, ...feedVectors] = (
    await embedTexts(
      [
        interestText(interest),
        ...candidates.map((candidate) =>
          `${candidate.title}. ${candidate.description ?? ""}`.slice(0, FEED_TEXT_CHARS),
        ),
      ],
      config,
    )
  ).map(normalize);

  const similarity = feedVectors.map((vector) => dot(vector, interestVector!));
  const scaleConfidence = minMax(candidates.map((candidate) => candidate.confidence));
  const scaleSimilarity = minMax(similarity);
  const scalePopularity = minMax(
    candidates.map((candidate) => Math.log1p(candidate.subscriberCount)),
  );

  const scored = candidates
    .map((candidate, index) => ({
      candidate,
      score:
        CONFIDENCE_WEIGHT * scaleConfidence(candidate.confidence) +
        SIMILARITY_WEIGHT * scaleSimilarity(similarity[index]!) +
        POPULARITY_WEIGHT * scalePopularity(Math.log1p(candidate.subscriberCount)),
    }))
    .sort((a, b) => b.score - a.score || a.candidate.url.localeCompare(b.candidate.url));

  const publishers = new Set<string>();
  const picked: BundleFeed[] = [];
  for (const { candidate } of scored) {
    if (picked.length >= limit) break;
    const publisher = publisherKey(candidate);
    if (publishers.has(publisher)) continue;
    publishers.add(publisher);
    picked.push({
      title: candidate.title,
      url: candidate.url,
      siteUrl: candidate.siteUrl || candidate.url,
    });
  }
  return picked;
}
