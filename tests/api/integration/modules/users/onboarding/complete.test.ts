import { expect, test } from "bun:test";
import { Effect, Exit, Layer } from "effect";
import { save } from "@modules/users/onboarding/operations";
import { CurrentUser } from "@shared/effect/request";
import { fakeDb } from "@api-tests/support/layers";

/** A draft ready to complete, over a database whose catalog query fails. */
function complete(bundleIds: string[]) {
  const row = {
    userId: "u",
    completedAt: null,
    draft: {
      username: "reader_1",
      categories: ["AI & ML", "Technology", "Design & UX"],
      language: "en",
      bundleIds,
    },
  };
  let transactions = 0;
  const db = {
    query: { userOnboarding: { findFirst: async () => row } },
    select: () => {
      throw new Error("catalog unavailable");
    },
    transaction: async () => {
      transactions += 1;
      throw new Error("reached the transaction");
    },
  };
  const layer = Layer.mergeAll(
    fakeDb(db as never),
    Layer.succeed(CurrentUser, { userId: "u" } as never),
  );
  const exit = Effect.runPromiseExit(
    save({ type: "complete" }).pipe(Effect.provide(layer)) as Effect.Effect<unknown, unknown>,
  );
  return exit.then((result) => ({ result, transactions }));
}

test("completion fails, writing nothing, when a chosen generated bundle cannot be loaded", async () => {
  const { result, transactions } = await complete(["gen-ai-ml"]);

  expect(Exit.isFailure(result)).toBe(true);
  expect(JSON.stringify(result)).toContain("ONBOARDING_BUNDLES_UNAVAILABLE");
  expect(transactions).toBe(0);
});

test("a draft with only curated bundles does not need the catalog to complete", async () => {
  const { transactions } = await complete(["design"]);

  expect(transactions).toBe(1);
});
