import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, test } from "bun:test";
import { checkLayoutInvariants } from "../../../../scripts/check-layout";

const fixtures: string[] = [];

async function createFixture(paths: string[]): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "pages-layout-"));
  fixtures.push(root);

  for (const path of paths) {
    const target = join(root, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, "");
  }

  return root;
}

afterEach(async () => {
  await Promise.all(fixtures.splice(0).map((root) => rm(root, { force: true, recursive: true })));
});

const rules = (root: string) =>
  checkLayoutInvariants(root).map((violation) => `${violation.rule}: ${violation.path}`);

describe("check-layout: file names", () => {
  test("accepts one- and two-word names with hook, platform and test markers", async () => {
    const root = await createFixture([
      "apps/mobile/src/lib/storage.ts",
      "apps/mobile/src/lib/user-data.ts",
      "apps/mobile/src/hooks/use-keyboard.ts",
      "apps/mobile/src/components/tabs/index.ios.tsx",
      "apps/mobile/src/components/tabs/index.android.tsx",
      "apps/mobile/src/lib/user-data.test.ts",
      "apps/mobile/assets/icons/selector/fill@2x.png",
      "apps/web/src/lib/format-date.ts",
    ]);

    expect(rules(root)).toEqual([]);
  });

  test("rejects a name with more than two words", async () => {
    const root = await createFixture(["apps/mobile/src/lib/format-article-title.ts"]);

    expect(rules(root)).toEqual(["words: apps/mobile/src/lib/format-article-title.ts"]);
  });

  test("does not count a hook's use- marker towards the two words", async () => {
    const root = await createFixture([
      "apps/mobile/src/hooks/use-window-size.ts",
      "apps/mobile/src/hooks/use-window-size-class.ts",
    ]);

    expect(rules(root)).toEqual(["words: apps/mobile/src/hooks/use-window-size-class.ts"]);
  });

  test("rejects names that are not lowercase kebab-case", async () => {
    const root = await createFixture([
      "apps/mobile/src/lib/UserData.ts",
      "apps/mobile/assets/icons/add_fill.png",
    ]);

    expect(rules(root)).toEqual([
      "case: apps/mobile/assets/icons/add_fill.png",
      "case: apps/mobile/src/lib/UserData.ts",
    ]);
  });

  test("rejects siblings that share a leading word", async () => {
    const root = await createFixture([
      "apps/web/src/lib/progress-buffer.ts",
      "apps/web/src/lib/progress-cache.ts",
    ]);

    expect(rules(root)).toEqual(["prefix: apps/web/src/lib"]);
  });

  test("rejects a bare file that is also the prefix of a longer name", async () => {
    const root = await createFixture([
      "apps/web/src/lib/status.ts",
      "apps/web/src/lib/status-page.ts",
    ]);

    expect(rules(root)).toEqual(["prefix: apps/web/src/lib"]);
  });

  test("allows the same prefix once the files live in their own folder", async () => {
    const root = await createFixture([
      "apps/web/src/lib/progress/buffer.ts",
      "apps/web/src/lib/progress/cache.ts",
    ]);

    expect(rules(root)).toEqual([]);
  });

  test("does not treat a hook marker or a platform pair as a shared prefix", async () => {
    const root = await createFixture([
      "apps/mobile/src/hooks/use-keyboard.ts",
      "apps/mobile/src/hooks/use-motion.ts",
      "apps/mobile/src/components/surface.tsx",
      "apps/mobile/src/components/surface.ios.tsx",
      "apps/mobile/src/components/surface.android.tsx",
    ]);

    expect(rules(root)).toEqual([]);
  });

  test("accepts router file conventions", async () => {
    const root = await createFixture([
      "apps/mobile/src/app/_layout.tsx",
      "apps/mobile/src/app/+not-found.tsx",
      "apps/mobile/src/app/(protected)/folders/[folder].tsx",
      "apps/web/src/routes/-guards.ts",
      "apps/web/src/routes/api/auth/$.ts",
    ]);

    expect(rules(root)).toEqual([]);
  });

  test("skips generated and vendored assets", async () => {
    const root = await createFixture([
      "apps/mobile/src/components/icons/assets/blode/LockNativeIcon.svg",
      "apps/mobile/src/components/icons/assets/empty-state/sources-none-light@3x.png",
      "apps/web/src/routeTree.gen.ts",
    ]);

    expect(rules(root)).toEqual([]);
  });
});

describe("check-layout: mobile structure", () => {
  test("keeps src to its fixed top-level folders", async () => {
    const root = await createFixture([
      "apps/mobile/src/modules/inbox/screen.tsx",
      "apps/mobile/src/features/inbox/views/inbox.tsx",
    ]);

    expect(rules(root)).toEqual(["layout: apps/mobile/src/modules"]);
  });

  test("keeps each feature to its fixed sub-folders", async () => {
    const root = await createFixture([
      "apps/mobile/src/features/inbox/components/item.tsx",
      "apps/mobile/src/features/inbox/queries/keys.ts",
    ]);

    expect(rules(root)).toEqual(["layout: apps/mobile/src/features/inbox/queries"]);
  });

  test("lets one feature declare extra sub-folders", async () => {
    const root = await createFixture([
      "apps/mobile/src/features/reader/progress/store.ts",
      "apps/mobile/src/features/reader/browser/entry.tsx",
      "apps/mobile/src/features/inbox/progress/store.ts",
    ]);

    expect(rules(root)).toEqual(["layout: apps/mobile/src/features/inbox/progress"]);
  });

  test("ignores hidden tooling folders", async () => {
    const root = await createFixture([
      "apps/mobile/src/.claude/state.json",
      "apps/mobile/src/features/inbox/.cache/index.json",
      "apps/mobile/src/lib/storage.ts",
    ]);

    expect(rules(root)).toEqual([]);
  });

  test("applies no structure rules to web", async () => {
    const root = await createFixture(["apps/web/src/modules/inbox/page.tsx"]);

    expect(rules(root)).toEqual([]);
  });
});

describe("check-layout: repository", () => {
  test("the committed tree satisfies every invariant", () => {
    expect(checkLayoutInvariants(join(import.meta.dir, "../../../../.."))).toEqual([]);
  });
});
