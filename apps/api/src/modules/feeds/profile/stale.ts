import { Effect } from "effect";
import { and, eq, inArray, ne } from "drizzle-orm";
import { feedProfiles } from "@kyomi/db";
import { Db } from "@adapters/db/service";

// Keeps every statement well below PostgreSQL's 65,535-parameter limit.
const FEEDS_PER_STATEMENT = 1_000;

/**
 * Flag the profiles of feeds whose category labels changed, so the next profile refresh rebuilds
 * them.
 *
 * The caller names the feeds, because a feed that lost its last label has no
 * `feed_category_assignments` row left to find it by. Only `ready` profiles change: `pending`,
 * `stale` and `failed` rows are already waiting for work, and `manual` rows are never touched by
 * automation. `stale` rows are picked up by the work-queue index and by `profiles:backfill`.
 * Resolves to the number of profiles flagged.
 */
export const markFeedProfilesStale = Effect.fn("feeds.profile.markStale")(function* (
  feedIds: readonly string[],
) {
  const db = yield* Db;
  let flagged = 0;
  for (let start = 0; start < feedIds.length; start += FEEDS_PER_STATEMENT) {
    const batch = feedIds.slice(start, start + FEEDS_PER_STATEMENT);
    const rows = yield* db.use("feeds.profile.markStale", (client) =>
      client
        .update(feedProfiles)
        .set({ status: "stale", updatedAt: new Date() })
        .where(
          and(
            eq(feedProfiles.status, "ready"),
            ne(feedProfiles.source, "manual"),
            inArray(feedProfiles.feedId, batch),
          ),
        )
        .returning({ feedId: feedProfiles.feedId }),
    );
    flagged += rows.length;
  }
  return flagged;
});
