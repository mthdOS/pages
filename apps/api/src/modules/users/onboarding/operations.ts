import { eq, inArray } from "drizzle-orm";
import { feeds, userOnboarding, userPreferences, users } from "@pages/db";
import { Effect } from "effect";
import { Db, type Database } from "@adapters/db/service";
import { CurrentUser } from "@shared/effect/request";
import { currentDate } from "@shared/effect/clock";
import { inTransaction, subscribeUserToFeed } from "@modules/feeds/subscription/persistence";
import { getOrCreateFolderByName } from "@modules/folders/operations";
import { Conflict, Unavailable } from "@shared/effect/errors";
import {
  recommendStarterBundles,
  starterBundles as bundles,
} from "@pages/ingest/ingestion/starter-bundles";
import {
  GENERATED_BUNDLE_PREFIX,
  generateBundles,
  generateChosenBundles,
  type OnboardingBundle,
} from "./generation";
import { form, handle, invalidForm, patch } from "./schemas";
import type { TakenUsernames } from "./usernames";

type Draft = typeof userOnboarding.$inferSelect.draft;

function state(draft: Draft, completedAt: Date | null) {
  const fields = ["username", "categories", "language", "bundleIds"] as const;
  return {
    status: completedAt ? "complete" : "pending",
    draft,
    completedAt,
    nextField: completedAt
      ? null
      : (fields.find((field) => !form.shape[field].safeParse(draft[field]).success) ?? null),
  };
}

async function readState(database: Pick<Database, "query">, userId: string) {
  const row = await database.query.userOnboarding.findFirst({
    where: eq(userOnboarding.userId, userId),
  });
  // A legacy draft can still contain a real name. Only return the active onboarding fields.
  const { username, categories, language, bundleIds } = row?.draft ?? {};
  return state({ username, categories, language, bundleIds }, row?.completedAt ?? null);
}

const readCurrentState = Effect.gen(function* () {
  const { userId } = yield* CurrentUser;
  const db = yield* Db;
  return yield* db.use("onboarding.read", (client) => readState(client, userId));
});

export const getStatus = Effect.gen(function* () {
  const { userId } = yield* CurrentUser;
  const db = yield* Db;
  const row = yield* db.use("onboarding.status", (client) =>
    client.query.userOnboarding.findFirst({
      columns: { completedAt: true },
      where: eq(userOnboarding.userId, userId),
    }),
  );
  return { status: row?.completedAt ? "complete" : "pending" } as const;
});

export const availability = Effect.fn("onboarding.availability")(function* (
  input: unknown,
  cache: TakenUsernames,
) {
  const result = handle.safeParse(input);
  if (!result.success) return yield* invalidForm(result.error);
  const username = result.data;
  const now = (yield* currentDate).getTime();
  if (cache.has(username, now)) return { username, available: false };
  const db = yield* Db;
  const claimed = yield* db.use("onboarding.lookup", (client) =>
    client.query.userOnboarding.findFirst({
      columns: { username: true },
      where: eq(userOnboarding.username, username),
    }),
  );
  if (claimed) cache.add(username, now);
  return { username, available: !claimed };
});

const saveDraft = Effect.fn("onboarding.save")(function* (
  action: { type: "patch"; body: unknown } | { type: "complete" },
  generated: readonly OnboardingBundle[] = [],
) {
  const changes = action.type === "patch" ? patch.safeParse(action.body) : undefined;
  if (changes && !changes.success) return yield* invalidForm(changes.error);
  const { userId } = yield* CurrentUser;
  const now = yield* currentDate;
  return yield* inTransaction("onboarding.save", async (tx) => {
    // Lock a row that exists even on the first request from two different sessions.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const current = await readState(tx, userId);
    if (current.completedAt) {
      if (action.type === "complete") return current;
      throw new Conflict({
        message: "Onboarding is already complete.",
        code: "ONBOARDING_COMPLETE",
      });
    }
    const draft = { ...current.draft, ...changes?.data };
    if (action.type === "patch") {
      await tx
        .insert(userOnboarding)
        .values({ userId, draft })
        .onConflictDoUpdate({ target: userOnboarding.userId, set: { draft } });
      return state(draft, null);
    }
    const result = form.safeParse(draft);
    if (!result.success) throw invalidForm(result.error);
    const validated = result.data;
    const completedAt = now;
    await tx
      .update(userOnboarding)
      .set({ username: validated.username, draft: validated, completedAt })
      .where(eq(userOnboarding.userId, userId));
    await tx
      .insert(userPreferences)
      .values({ userId, language: validated.language })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { language: validated.language, updatedAt: now },
      });
    // A generated bundle was shown to the user by an earlier request; `generated` is the same list,
    // regenerated before this transaction. An id that no longer resolves is dropped.
    const known = new Map<string, OnboardingBundle>(
      [...bundles, ...generated].map((bundle) => [bundle.id, bundle]),
    );
    const chosen = validated.bundleIds.flatMap((id) => known.get(id) ?? []);
    const selected =
      chosen.length > 0 ? chosen : recommendStarterBundles(validated.categories).slice(0, 1);
    await tx
      .insert(feeds)
      .values(
        selected.flatMap((bundle) =>
          bundle.feeds.map((feed) => ({
            ...feed,
            canonicalFeedUrl: feed.url,
            id: crypto.randomUUID(),
          })),
        ),
      )
      .onConflictDoNothing({ target: feeds.url });
    for (const bundle of selected) {
      const folder = await getOrCreateFolderByName(tx, userId, bundle.title);
      const rows = await tx
        .select({ id: feeds.id })
        .from(feeds)
        .where(
          inArray(
            feeds.url,
            bundle.feeds.map((feed) => feed.url),
          ),
        );
      for (const feed of rows) {
        await subscribeUserToFeed(tx, userId, feed.id, now, { folderId: folder.id });
      }
    }
    return state(draft, completedAt);
  }).pipe(
    Effect.mapError((error) => {
      if (error._tag !== "DatabaseError") return error;
      const cause = error.cause instanceof Error ? error.cause.cause : null;
      if (
        cause &&
        typeof cause === "object" &&
        "constraint" in cause &&
        cause.constraint === "user_onboarding_username_key"
      ) {
        return new Conflict({
          message: "This username is taken.",
          code: "USERNAME_TAKEN",
          details: { field: "username" },
        });
      }
      return error;
    }),
  );
});

// Computed outside the transaction: generation reads the catalog and encodes text, and must not
// hold the onboarding row lock. Empty until interests are chosen.
const withRecommendations = <T extends { draft: Draft }>(result: T) =>
  generateBundles(result.draft.categories ?? []).pipe(
    Effect.map((recommendedBundles) => ({ ...result, recommendedBundles })),
  );

export const getState = readCurrentState.pipe(Effect.flatMap(withRecommendations));

/**
 * The generated bundles behind the ids in the saved draft. Onboarding completes once, so a failure
 * to load them fails the request, to be retried, instead of subscribing the user to other feeds.
 */
const chosenBundles = Effect.gen(function* () {
  const { completedAt, draft } = yield* readCurrentState;
  if (completedAt || !draft.bundleIds?.some((id) => id.startsWith(GENERATED_BUNDLE_PREFIX))) {
    return [];
  }
  return yield* generateChosenBundles(draft.categories ?? []).pipe(
    Effect.mapError(
      (cause) =>
        new Unavailable({
          message: "Your bundles could not be loaded. Try again.",
          code: "ONBOARDING_BUNDLES_UNAVAILABLE",
          cause,
        }),
    ),
  );
});

export const save = (action: { type: "patch"; body: unknown } | { type: "complete" }) =>
  Effect.gen(function* () {
    const generated = action.type === "complete" ? yield* chosenBundles : [];
    return yield* saveDraft(action, generated);
  }).pipe(Effect.flatMap(withRecommendations));
