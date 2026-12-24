import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { categories, feedCategoryAssignments, feeds } from "@pages/db";
import { rankBundleFeeds, rankStarterBundleIds, type BundleFeed } from "@pages/ingest";
import {
  recommendStarterBundles,
  starterBundleLimit,
  starterBundles,
} from "@pages/ingest/ingestion/starter-bundles";
import { Effect } from "effect";
import { activeEmbeddingModelId } from "@config/embeddings";
import { Db } from "@adapters/db/service";

/** Ids of generated bundles start with this; curated ids never do. */
export const GENERATED_BUNDLE_PREFIX = "gen-";

export type OnboardingBundle = {
  id: string;
  title: string;
  description: string;
  interests: readonly string[];
  feeds: readonly BundleFeed[];
};

const CANDIDATES_PER_INTEREST = 60;
const FEEDS_PER_BUNDLE = 5;
/** Fewer feeds than this is not a bundle worth showing; the curated bundle covers the interest. */
const MIN_FEEDS_PER_BUNDLE = 3;
// Generation embeds dozens of feeds per interest; the catalog moves slowly, so reuse the result.
// The same window keeps a bundle stable between the step that shows it and the completion that
// subscribes to it.
const CACHE_TTL_MS = 10 * 60 * 1000;

const cache = new Map<string, { at: number; feeds: BundleFeed[] }>();

/** `AI & ML` becomes `gen-ai-ml`. */
export function generatedBundleIdFor(interest: string): string {
  const slug = interest
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${GENERATED_BUNDLE_PREFIX}${slug}`;
}

const interestFeeds = (interest: string) =>
  Effect.gen(function* () {
    const now = Date.now();
    const cached = cache.get(interest);
    if (cached && now - cached.at < CACHE_TTL_MS) return cached.feeds;

    const db = yield* Db;
    const candidates = yield* db.use("onboarding.bundle-candidates", (client) =>
      client
        .select({
          title: feeds.title,
          url: feeds.url,
          siteUrl: feeds.siteUrl,
          description: feeds.description,
          confidence: feedCategoryAssignments.confidence,
          subscriberCount: feeds.subscriberCount,
        })
        .from(feedCategoryAssignments)
        .innerJoin(categories, eq(categories.id, feedCategoryAssignments.categoryId))
        .innerJoin(feeds, eq(feeds.id, feedCategoryAssignments.feedId))
        .where(
          and(
            eq(categories.label, interest),
            eq(feedCategoryAssignments.provenance, "classifier"),
            eq(feedCategoryAssignments.classifierMethod, "embedding"),
            eq(feedCategoryAssignments.modelId, activeEmbeddingModelId()),
            eq(feeds.sourceKind, "rss"),
            // Only feeds that fetched successfully and have not failed since.
            isNotNull(feeds.lastRefreshSucceededAt),
            sql`(${feeds.lastRefreshFailedAt} IS NULL OR ${feeds.lastRefreshSucceededAt} >= ${feeds.lastRefreshFailedAt})`,
          ),
        )
        .orderBy(desc(feedCategoryAssignments.confidence), desc(feeds.subscriberCount), feeds.url)
        .limit(CANDIDATES_PER_INTEREST),
    );

    const ranked = yield* Effect.tryPromise(() =>
      rankBundleFeeds(
        interest,
        candidates.map((candidate) => ({
          ...candidate,
          confidence: candidate.confidence ?? 0,
        })),
        {},
        FEEDS_PER_BUNDLE,
      ),
    );
    cache.set(interest, { at: now, feeds: ranked });
    return ranked;
  });

/**
 * Bundles for the chosen interests, best first: one generated from the catalog per interest that
 * has enough healthy feeds, then curated bundles ranked by the encoder to fill the list. A
 * curated bundle whose own interest already has a generated bundle is skipped.
 */
const bundlesFrom = <E, R>(
  interests: readonly string[],
  feedsFor: (interest: string) => Effect.Effect<BundleFeed[], E, R>,
) =>
  Effect.gen(function* () {
    if (interests.length === 0) return [] as OnboardingBundle[];

    const generated: OnboardingBundle[] = [];
    for (const interest of interests) {
      const picked = yield* feedsFor(interest);
      if (picked.length < MIN_FEEDS_PER_BUNDLE) continue;
      generated.push({
        id: generatedBundleIdFor(interest),
        title: interest,
        description: `Top sources for ${interest}`,
        interests: [interest],
        feeds: picked,
      });
    }

    const covered = new Set(generated.flatMap((bundle) => bundle.interests));
    const curatedIds = yield* Effect.tryPromise(() => rankStarterBundleIds(interests)).pipe(
      Effect.catch(() =>
        Effect.succeed(recommendStarterBundles(interests).map((bundle) => bundle.id)),
      ),
    );
    const byId = new Map<string, (typeof starterBundles)[number]>(
      starterBundles.map((bundle) => [bundle.id, bundle]),
    );
    const curated = curatedIds
      .flatMap((id) => byId.get(id) ?? [])
      .filter((bundle) => !covered.has(bundle.interests[0]));

    return [...generated, ...curated].slice(0, starterBundleLimit) as OnboardingBundle[];
  });

/** The bundles to offer. A catalog or encoder failure leaves the curated ones. */
export const generateBundles = (interests: readonly string[]) =>
  bundlesFrom(interests, (interest) =>
    interestFeeds(interest).pipe(Effect.orElseSucceed(() => [] as BundleFeed[])),
  );

/** The bundles to subscribe to. Fails when the catalog or encoder does, so none goes missing. */
export const generateChosenBundles = (interests: readonly string[]) =>
  bundlesFrom(interests, interestFeeds);
