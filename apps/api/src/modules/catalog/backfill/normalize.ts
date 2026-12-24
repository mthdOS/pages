import { Effect } from "effect";
import { eq, inArray, sql } from "drizzle-orm";
import {
  categories,
  feedCategoryAssignments,
  feedItemCategoryAssignments,
  mapCategoryLabelToCanonical,
  toCategorySlug,
} from "@kyomi/db";
import { canonicalWinsOnConflictSql } from "@kyomi/ingest";
import { Db, type DbShape } from "@adapters/db/service";
import type { DatabaseError } from "@shared/effect/errors";

export type AssignmentRewritePlan = {
  scanned: number;
  rewritten: number;
  droppedUnmapped: number;
};

type AssignmentRow = {
  id: string;
  subjectId: string;
  categoryId: string;
  provenance: string;
  /** Set on classifier rows only, together with the other classifier columns. */
  modelId: string | null;
  confidence: number | null;
  taxonomyVersion: string | null;
  classifierMethod: string | null;
  categoryLabel: string;
};

/**
 * The table-specific I/O for one assignment table (feed-level or item-level). The rewrite policy
 * is the same for both, so it lives once in `normalizeAssignments`.
 */
type AssignmentStore = {
  readonly rows: Effect.Effect<AssignmentRow[], DatabaseError>;
  /**
   * Moves the assignment to `categoryId`, which must differ from its current category: writes a new
   * row, then deletes the old one.
   */
  readonly retarget: (
    row: AssignmentRow,
    categoryId: string,
    now: Date,
  ) => Effect.Effect<void, DatabaseError>;
  readonly deleteMany: (ids: readonly string[]) => Effect.Effect<void, DatabaseError>;
};

// Retargeting a row's category id can collide with another assignment already on the canonical
// category, which a plain UPDATE would fail on, so each store upserts the new row and drops the
// old. Uniqueness comes from two partial indexes: (subject, category, provenance) for explicit
// rows and the same columns plus model id for classifier rows. The conflict target must name the
// matching index's columns and repeat its predicate, or Postgres rejects the statement (42P10).
const EXPLICIT_ROWS = sql`model_id IS NULL`;
const CLASSIFIER_ROWS = sql`model_id IS NOT NULL`;

const feedAssignmentStore = (db: DbShape): AssignmentStore => ({
  rows: db.use("catalog.backfill.feedAssignments", async (client) =>
    client
      .select({
        id: feedCategoryAssignments.id,
        subjectId: feedCategoryAssignments.feedId,
        categoryId: feedCategoryAssignments.categoryId,
        provenance: feedCategoryAssignments.provenance,
        modelId: feedCategoryAssignments.modelId,
        confidence: feedCategoryAssignments.confidence,
        taxonomyVersion: feedCategoryAssignments.taxonomyVersion,
        classifierMethod: feedCategoryAssignments.classifierMethod,
        categoryLabel: categories.label,
      })
      .from(feedCategoryAssignments)
      .innerJoin(categories, eq(categories.id, feedCategoryAssignments.categoryId)),
  ),
  retarget: (row, categoryId, now) =>
    db.use("catalog.backfill.retargetFeedAssignment", async (client) => {
      await client
        .insert(feedCategoryAssignments)
        .values({
          id: crypto.randomUUID(),
          feedId: row.subjectId,
          categoryId,
          provenance: row.provenance,
          modelId: row.modelId,
          confidence: row.confidence,
          taxonomyVersion: row.taxonomyVersion,
          classifierMethod: row.classifierMethod,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            feedCategoryAssignments.feedId,
            feedCategoryAssignments.categoryId,
            feedCategoryAssignments.provenance,
            ...(row.modelId === null ? [] : [feedCategoryAssignments.modelId]),
          ],
          targetWhere: row.modelId === null ? EXPLICIT_ROWS : CLASSIFIER_ROWS,
          set: { updatedAt: now },
        });
      await client.delete(feedCategoryAssignments).where(eq(feedCategoryAssignments.id, row.id));
    }),
  deleteMany: (ids) =>
    db.use("catalog.backfill.deleteFeedAssignments", async (client) => {
      await client
        .delete(feedCategoryAssignments)
        .where(inArray(feedCategoryAssignments.id, [...ids]));
    }),
});

const itemAssignmentStore = (db: DbShape): AssignmentStore => ({
  rows: db.use("catalog.backfill.itemAssignments", async (client) =>
    client
      .select({
        id: feedItemCategoryAssignments.id,
        subjectId: feedItemCategoryAssignments.feedItemId,
        categoryId: feedItemCategoryAssignments.categoryId,
        provenance: feedItemCategoryAssignments.provenance,
        modelId: feedItemCategoryAssignments.modelId,
        confidence: feedItemCategoryAssignments.confidence,
        taxonomyVersion: feedItemCategoryAssignments.taxonomyVersion,
        classifierMethod: feedItemCategoryAssignments.classifierMethod,
        categoryLabel: categories.label,
      })
      .from(feedItemCategoryAssignments)
      .innerJoin(categories, eq(categories.id, feedItemCategoryAssignments.categoryId)),
  ),
  retarget: (row, categoryId, now) =>
    db.use("catalog.backfill.retargetItemAssignment", async (client) => {
      await client
        .insert(feedItemCategoryAssignments)
        .values({
          id: crypto.randomUUID(),
          feedItemId: row.subjectId,
          categoryId,
          provenance: row.provenance,
          modelId: row.modelId,
          confidence: row.confidence,
          taxonomyVersion: row.taxonomyVersion,
          classifierMethod: row.classifierMethod,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            feedItemCategoryAssignments.feedItemId,
            feedItemCategoryAssignments.categoryId,
            feedItemCategoryAssignments.provenance,
            ...(row.modelId === null ? [] : [feedItemCategoryAssignments.modelId]),
          ],
          targetWhere: row.modelId === null ? EXPLICIT_ROWS : CLASSIFIER_ROWS,
          set: { updatedAt: now },
        });
      await client
        .delete(feedItemCategoryAssignments)
        .where(eq(feedItemCategoryAssignments.id, row.id));
    }),
  deleteMany: (ids) =>
    db.use("catalog.backfill.deleteItemAssignments", async (client) => {
      await client
        .delete(feedItemCategoryAssignments)
        .where(inArray(feedItemCategoryAssignments.id, [...ids]));
    }),
});

/** The category id for a canonical label, upserting the row once and caching the id. */
function resolveCanonicalCategoryId(
  db: DbShape,
  cache: Map<string, string>,
  canonicalLabel: string,
  now: Date,
): Effect.Effect<string, DatabaseError> {
  const cached = cache.get(canonicalLabel);
  if (cached) {
    return Effect.succeed(cached);
  }
  return db
    .use("catalog.backfill.upsertCanonicalCategory", async (client) => {
      const [upserted] = await client
        .insert(categories)
        .values({
          id: crypto.randomUUID(),
          slug: toCategorySlug(canonicalLabel),
          label: canonicalLabel,
          provenance: "feed",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: categories.slug,
          set: {
            label: canonicalWinsOnConflictSql(categories.label, sql`excluded.label`),
            provenance: canonicalWinsOnConflictSql(categories.provenance, sql`excluded.provenance`),
            updatedAt: now,
          },
        })
        .returning({ id: categories.id });
      return upserted!.id;
    })
    .pipe(Effect.tap((categoryId) => Effect.sync(() => cache.set(canonicalLabel, categoryId))));
}

const normalizeAssignments = Effect.fn("catalog.backfill.normalizeAssignments")(function* (
  db: DbShape,
  store: AssignmentStore,
  apply: boolean,
  now: Date,
  cache: Map<string, string>,
) {
  const rows = yield* store.rows;
  const plan: AssignmentRewritePlan = { scanned: rows.length, rewritten: 0, droppedUnmapped: 0 };
  const idsToDelete: string[] = [];
  for (const row of rows) {
    const canonical = mapCategoryLabelToCanonical(row.categoryLabel);
    if (!canonical) {
      plan.droppedUnmapped += 1;
      idsToDelete.push(row.id);
      continue;
    }
    if (canonical === row.categoryLabel) {
      continue;
    }
    plan.rewritten += 1;
    if (!apply) {
      continue;
    }
    const categoryId = yield* resolveCanonicalCategoryId(db, cache, canonical, now);
    // A raw label with the canonical label's slug ("TECHNOLOGY") shares its category row, which the
    // upsert above has just relabelled, so the assignment already points at the right category.
    if (categoryId !== row.categoryId) {
      yield* store.retarget(row, categoryId, now);
    }
  }
  if (apply && idsToDelete.length > 0) {
    yield* store.deleteMany(idsToDelete);
  }
  return plan;
});

/**
 * Rewrites existing feed and item assignments onto canonical categories and drops the ones that
 * map to none. With `apply` false it only counts what it would do.
 */
export const normalizeExistingAssignments = Effect.fn("catalog.backfill.normalizeExisting")(
  function* (apply: boolean, now: Date) {
    const db = yield* Db;
    const cache = new Map<string, string>();
    const feedPlan = yield* normalizeAssignments(db, feedAssignmentStore(db), apply, now, cache);
    const itemPlan = yield* normalizeAssignments(db, itemAssignmentStore(db), apply, now, cache);
    return {
      scanned: feedPlan.scanned + itemPlan.scanned,
      rewritten: feedPlan.rewritten + itemPlan.rewritten,
      droppedUnmapped: feedPlan.droppedUnmapped + itemPlan.droppedUnmapped,
    } satisfies AssignmentRewritePlan;
  },
);
