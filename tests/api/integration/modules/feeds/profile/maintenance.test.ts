import { describe, expect, test } from "bun:test";
import { Effect, Exit } from "effect";
import { sql } from "drizzle-orm";
import { Db } from "@adapters/db/service";
import { parseBackfillArgs } from "@modules/catalog/backfill/cli";
import { runCategoryBackfill } from "@modules/catalog/backfill/operations";
import { runProfileBackfill } from "@modules/feeds/profile/backfill";
import { refreshFeedProfile } from "@modules/feeds/profile/refresh";
import { markFeedProfilesStale } from "@modules/feeds/profile/stale";
import { DatabaseError } from "@shared/effect/errors";
import { fakeEmbeddings } from "../../catalog/fakes";
import { url, withTables, type Helpers } from "./db-fixtures";

/** Staleness flagging, the catalog backfill and the schema, against a real Postgres. See db-fixtures.ts to run it. */
describe.skipIf(!url)("staleness and backfill (real Postgres)", () => {
  /** Insert a profile row directly, so each status and source can be set up exactly. */
  const seedProfile = (t: Helpers, feedId: string, status: string, source = "feed_metadata") =>
    t.query(
      sql`INSERT INTO feed_profiles(feed_id,status,source,topics) VALUES (${feedId}, ${status}, ${source}, '{}')`,
    );

  test("only the named feeds' ready, non-manual profiles are flagged, and only once", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* seedProfile(t, "named", "ready");
        yield* seedProfile(t, "manual", "ready", "manual");
        yield* seedProfile(t, "failed", "failed");
        yield* seedProfile(t, "other", "ready");

        const named = ["named", "manual", "failed", "no-profile"];
        expect(yield* markFeedProfilesStale(named)).toBe(1);
        expect(yield* markFeedProfilesStale(named)).toBe(0);
        expect(yield* markFeedProfilesStale([])).toBe(0);

        const states = yield* t.query(sql`SELECT feed_id, status FROM feed_profiles`);
        expect(Object.fromEntries(states.map((row) => [row.feed_id, row.status]))).toEqual({
          failed: "failed",
          manual: "ready",
          named: "stale",
          other: "ready",
        });
      }),
    );
  });

  describe("a category backfill", () => {
    const categoryBackfill = (...flags: string[]) =>
      Effect.gen(function* () {
        const args = yield* parseBackfillArgs(["bun", "backfill", "--all", "--apply", ...flags]);
        return yield* runCategoryBackfill(args);
      }).pipe(Effect.provide(fakeEmbeddings()));

    /** A feed the keyword classifier labels "Software Engineering". */
    const softwareFeed = (t: Helpers, id: string) =>
      t
        .feed(id, "Software engineering and programming posts")
        .pipe(
          Effect.andThen(
            t.query(sql`UPDATE feeds SET title = 'Software engineering' WHERE id = ${id}`),
          ),
        );

    test("flags a feed it leaves with no labels", async () => {
      await withTables((t) =>
        Effect.gen(function* () {
          yield* softwareFeed(t, "f1");
          yield* categoryBackfill();
          yield* refreshFeedProfile("f1");
          expect((yield* t.profile("f1"))?.topics).toEqual(["Software Engineering"]);

          // On a mixed host with no signal of its own, the classifier writes no feed label.
          yield* t.query(
            sql`UPDATE feeds SET title = 'zzz', description = NULL, url = 'https://www.reddit.com/r/x/.rss'`,
          );
          yield* t.query(sql`DELETE FROM feed_category_backfill_status`);
          const stats = yield* categoryBackfill();

          expect(yield* t.query(sql`SELECT 1 FROM feed_category_assignments`)).toEqual([]);
          expect(stats.profilesMarkedStale).toBe(1);
          expect((yield* t.profile("f1"))?.status).toBe("stale");
        }),
      );
    });

    test("--normalize-existing flags a feed whose publisher label it drops", async () => {
      await withTables((t) =>
        Effect.gen(function* () {
          yield* t.feed("f1");
          yield* categoryBackfill();
          yield* t.label("f1", "Qwertyuiop");
          yield* refreshFeedProfile("f1");

          const stats = yield* categoryBackfill("--normalize-existing");

          expect(stats).toMatchObject({ assignmentsDroppedUnmapped: 1, profilesMarkedStale: 1 });
          expect((yield* t.profile("f1"))?.status).toBe("stale");
        }),
      );
    });

    test("interrupted between pages, has flagged every feed it relabelled", async () => {
      await withTables((t) =>
        Effect.gen(function* () {
          for (const id of ["a", "b"]) {
            yield* softwareFeed(t, id);
            yield* refreshFeedProfile(id);
          }
          const db = yield* Db;
          let pages = 0;
          const failsOnSecondPage = Db.of({
            ...db,
            use: (operation, run) =>
              operation === "catalog.backfill.loadFeeds" && ++pages === 2
                ? Effect.fail(new DatabaseError({ operation, cause: new Error("connection lost") }))
                : db.use(operation, run),
          });

          const interrupted = yield* Effect.exit(
            categoryBackfill("--batch-size", "1").pipe(
              Effect.provideService(Db, failsOnSecondPage),
            ),
          );
          expect(Exit.isFailure(interrupted)).toBe(true);
          expect((yield* t.profile("a"))?.status).toBe("stale");
          expect((yield* t.profile("b"))?.status).toBe("ready");

          yield* categoryBackfill("--batch-size", "1");
          expect((yield* t.profile("b"))?.status).toBe("stale");
        }),
      );
    });
  });

  const backfillArgs = {
    apply: true,
    pageSize: 2,
    concurrency: 1,
    limit: null,
    project: false,
    projectOnly: false,
  };

  test("the backfill builds missing, stale and failed profiles, leaves ready and manual ones alone, and resumes cleanly", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (const id of ["a-missing", "b-stale", "c-failed", "d-ready", "e-manual"]) {
          yield* t.feed(id);
        }
        yield* seedProfile(t, "b-stale", "stale");
        yield* seedProfile(t, "c-failed", "failed");
        yield* seedProfile(t, "d-ready", "ready");
        yield* seedProfile(t, "e-manual", "ready", "manual");
        const untouched = yield* t.query(
          sql`SELECT * FROM feed_profiles WHERE feed_id IN ('d-ready','e-manual') ORDER BY feed_id`,
        );

        const dry = yield* runProfileBackfill({ ...backfillArgs, apply: false });
        expect(dry).toMatchObject({ eligible: 3, written: 0 });
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toHaveLength(4);

        const applied = yield* runProfileBackfill(backfillArgs);
        expect(applied).toMatchObject({ eligible: 3, written: 3, skipped: 0, failed: 0 });

        const states = yield* t.query(
          sql`SELECT feed_id, status FROM feed_profiles ORDER BY feed_id`,
        );
        expect(states.map((row) => row.status)).toEqual([
          "ready",
          "ready",
          "ready",
          "ready",
          "ready",
        ]);
        expect(
          yield* t.query(
            sql`SELECT * FROM feed_profiles WHERE feed_id IN ('d-ready','e-manual') ORDER BY feed_id`,
          ),
        ).toEqual(untouched);

        expect(yield* runProfileBackfill(backfillArgs)).toMatchObject({ eligible: 0 });
      }),
    );
  });

  test("--limit stops after that many feeds and the next run continues from where it stopped", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (const id of ["a", "b", "c", "d", "e"]) {
          yield* t.feed(id);
        }

        const first = yield* runProfileBackfill({ ...backfillArgs, limit: 3 });
        const second = yield* runProfileBackfill(backfillArgs);

        expect(first).toMatchObject({ eligible: 3, written: 3 });
        expect(second).toMatchObject({ eligible: 2, written: 2 });
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toHaveLength(5);
      }),
    );
  });
});

describe.skipIf(!url)("schema guarantees (real Postgres)", () => {
  test.each([
    ["an unknown status", sql`INSERT INTO feed_profiles(feed_id,status) VALUES ('x','bogus')`],
    ["an unknown source", sql`INSERT INTO feed_profiles(feed_id,source) VALUES ('x','bogus')`],
    [
      "an unknown cadence",
      sql`INSERT INTO feed_profiles(feed_id,publishing_cadence) VALUES ('x','hourly')`,
    ],
  ])("the CHECK constraints reject %s", async (_name, statement) => {
    await withTables((t) =>
      Effect.gen(function* () {
        expect(Exit.isFailure(yield* t.attempt(statement))).toBe(true);
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toEqual([]);
      }),
    );
  });

  test("a row with only a feed id gets the safe defaults", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.query(sql`INSERT INTO feed_profiles(feed_id) VALUES ('x')`);

        expect(yield* t.profile("x")).toMatchObject({
          status: "pending",
          source: "feed_metadata",
          topics: [],
          publishing_cadence: null,
          summary: null,
        });
      }),
    );
  });

  test("a feed id can have only one profile", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.query(sql`INSERT INTO feed_profiles(feed_id) VALUES ('x')`);

        expect(
          Exit.isFailure(yield* t.attempt(sql`INSERT INTO feed_profiles(feed_id) VALUES ('x')`)),
        ).toBe(true);
      }),
    );
  });

  test("the work-queue query is served by an index, not a table scan", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (let n = 0; n < 50; n += 1) {
          yield* t.query(
            sql`INSERT INTO feed_profiles(feed_id,status) VALUES (${`f${n}`}, ${n % 10 === 0 ? "stale" : "ready"})`,
          );
        }
        yield* t.query(sql`ANALYZE feed_profiles`);
        yield* t.query(sql`SET enable_seqscan = off`);

        const plan = yield* t.query(
          sql`EXPLAIN SELECT feed_id FROM feed_profiles
              WHERE status IN ('pending','stale','failed') ORDER BY updated_at LIMIT 10`,
        );

        const text = plan.map((row) => Object.values(row)[0]).join("\n");
        expect(text).toMatch(/Index/);
        expect(text).not.toMatch(/Seq Scan/);
      }),
    );
  });
});
