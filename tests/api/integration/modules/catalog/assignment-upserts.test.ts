import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { sql } from "drizzle-orm";
import { Db } from "@adapters/db/service";
import type { AppLogger } from "@adapters/logger/service";
import { FeedSearch } from "@adapters/search/service";
import { normalizeExistingAssignments } from "@modules/catalog/backfill/normalize";
import { normalizeImportRecord } from "@modules/catalog/import/records";
import { upsertCatalogFeeds } from "@modules/catalog/import/upsert";
import { rowsFromExecute } from "@shared/db/rows";
import { realDb, silentLogger } from "@api-tests/support/layers";

/**
 * Category assignment upserts against a real Postgres. Both assignment tables have only partial
 * unique indexes (explicit rows: `model_id IS NULL`; classifier rows: `model_id IS NOT NULL`), and
 * Postgres rejects an ON CONFLICT target that omits the predicate with error 42P10. Fakes accept
 * any target, so only a real database can check these statements.
 *
 * Opt in with CATALOG_TEST_DATABASE_URL, a database with migrations applied. Fixtures are TEMP
 * tables on one connection that shadow the real tables, so nothing is read from or left in them.
 * From apps/api:
 *   CATALOG_TEST_DATABASE_URL=postgresql://... bun test ../../tests/api/integration/modules/catalog/assignment-upserts.test.ts
 */
const url = process.env.CATALOG_TEST_DATABASE_URL;

const NOW = new Date("2026-05-01T00:00:00.000Z");

const search = Layer.succeed(
  FeedSearch,
  FeedSearch.of({
    isConfigured: () => false,
    search: () => Effect.succeed([]),
    upsert: () => Effect.void,
    remove: () => Effect.void,
  }),
);

const query = (statement: ReturnType<typeof sql>) =>
  Effect.gen(function* () {
    const db = yield* Db;
    const result = yield* db.use("catalog.test", (client) => client.execute(statement));
    return rowsFromExecute<Record<string, unknown>>(result);
  });

/** Runs `body` on a fresh connection whose TEMP tables copy the migrated tables and indexes. */
function withTables<A, E>(body: Effect.Effect<A, E, Db | FeedSearch | AppLogger>) {
  const program = Effect.gen(function* () {
    for (const table of [
      "feeds",
      "categories",
      "feed_category_assignments",
      "feed_item_category_assignments",
    ]) {
      yield* query(sql.raw(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING ALL)`));
    }
    return yield* body;
  });
  return Effect.runPromise(
    program.pipe(
      Effect.provide(
        Layer.mergeAll(
          realDb({ DATABASE_URL: url!, DATABASE_POOL_MAX: "1" }),
          search,
          silentLogger,
        ),
      ),
    ),
  );
}

const addCategory = (id: string, slug: string, label: string) =>
  query(
    sql`INSERT INTO categories(id, slug, label, provenance) VALUES (${id}, ${slug}, ${label}, 'feed')`,
  );

describe.skipIf(!url)("category assignment upserts on Postgres", () => {
  test("importing a catalog feed again keeps one catalog assignment", async () => {
    const records = [
      normalizeImportRecord({
        feed_url: "https://alpha.example.com/rss",
        title: "Alpha",
        category: "SaaS",
      }),
    ];

    const assignments = await withTables(
      Effect.gen(function* () {
        yield* upsertCatalogFeeds(records, new Map());
        yield* upsertCatalogFeeds(records, new Map());
        return yield* query(sql`
          SELECT c.label, a.provenance, a.model_id
          FROM feed_category_assignments a JOIN categories c ON c.id = a.category_id`);
      }),
    );

    expect(assignments).toEqual([
      { label: "Business & Startups", provenance: "catalog", model_id: null },
    ]);
  });

  for (const { table, subject } of [
    { table: "feed_category_assignments", subject: "feed_id" },
    { table: "feed_item_category_assignments", subject: "feed_item_id" },
  ]) {
    const addAssignment = (row: {
      id: string;
      subjectId: string;
      categoryId: string;
      modelId?: string;
      confidence?: number;
    }) =>
      query(sql`
        INSERT INTO ${sql.raw(table)}
          (id, ${sql.raw(subject)}, category_id, provenance, model_id, confidence, taxonomy_version, classifier_method)
        VALUES (${row.id}, ${row.subjectId}, ${row.categoryId}, ${row.modelId ? "classifier" : "feed"},
          ${row.modelId ?? null}, ${row.confidence ?? null}, ${row.modelId ? "v1" : null},
          ${row.modelId ? "keyword" : null})`);

    const normalizedAssignments = Effect.gen(function* () {
      yield* normalizeExistingAssignments(true, NOW);
      return yield* query(sql`
        SELECT a.${sql.raw(subject)} AS subject, c.label, a.provenance, a.model_id, a.confidence,
          a.taxonomy_version, a.classifier_method
        FROM ${sql.raw(table)} a JOIN categories c ON c.id = a.category_id
        ORDER BY subject, a.model_id`);
    });

    const explicit = (subjectId: string, label: string) => ({
      subject: subjectId,
      label,
      provenance: "feed",
      model_id: null,
      confidence: null,
      taxonomy_version: null,
      classifier_method: null,
    });
    const classified = (subjectId: string, label: string, modelId: string, confidence: number) => ({
      subject: subjectId,
      label,
      provenance: "classifier",
      model_id: modelId,
      confidence,
      taxonomy_version: "v1",
      classifier_method: "keyword",
    });

    describe(`normalizing ${table}`, () => {
      test("moves explicit rows to the canonical category, merging into an existing one", async () => {
        const rows = await withTables(
          Effect.gen(function* () {
            yield* addCategory("raw", "saas", "SaaS");
            yield* addCategory("canonical", "business-startups", "Business & Startups");
            yield* addAssignment({ id: "a1", subjectId: "alone", categoryId: "raw" });
            yield* addAssignment({ id: "a2", subjectId: "both", categoryId: "raw" });
            yield* addAssignment({ id: "a3", subjectId: "both", categoryId: "canonical" });
            return yield* normalizedAssignments;
          }),
        );

        expect(rows).toEqual([
          explicit("alone", "Business & Startups"),
          explicit("both", "Business & Startups"),
        ]);
      });

      test("keeps each classifier model's row and its metadata", async () => {
        const rows = await withTables(
          Effect.gen(function* () {
            yield* addCategory("raw", "saas", "SaaS");
            yield* addCategory("canonical", "business-startups", "Business & Startups");
            const row = { subjectId: "s1", categoryId: "raw" };
            yield* addAssignment({ ...row, id: "a1", modelId: "model-a", confidence: 0.5 });
            yield* addAssignment({ ...row, id: "a2", modelId: "model-b", confidence: 0.75 });
            yield* addAssignment({
              id: "a3",
              subjectId: "s1",
              categoryId: "canonical",
              modelId: "model-b",
              confidence: 0.25,
            });
            return yield* normalizedAssignments;
          }),
        );

        // model-b already had a canonical row, so that row stays as it was.
        expect(rows).toEqual([
          classified("s1", "Business & Startups", "model-a", 0.5),
          classified("s1", "Business & Startups", "model-b", 0.25),
        ]);
      });

      test("keeps an assignment whose raw label shares the canonical category's slug", async () => {
        const rows = await withTables(
          Effect.gen(function* () {
            yield* addCategory("raw", "technology", "TECHNOLOGY");
            yield* addAssignment({ id: "a1", subjectId: "s1", categoryId: "raw" });
            return yield* normalizedAssignments;
          }),
        );

        expect(rows).toEqual([explicit("s1", "Technology")]);
      });
    });
  }
});
