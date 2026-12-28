import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { expect, it } from "vitest";

const require = createRequire(import.meta.url);
const repoRoot = resolve(import.meta.dirname, "../../../../../..");
const composeRoot = dirname(require.resolve("@mthd/compose/package.json"));
const pagesStyles = join(repoRoot, "packages/ui/src/styles");

const read = (root: string, files: string[]) =>
  files.map((file) => readFileSync(join(root, file), "utf8")).join("\n");

const declared = (css: string) =>
  new Set([...css.matchAll(/(?:^|[\s;{])(--[a-z][\w-]*)\s*:/g)].map((match) => match[1]));

const scripts = (folder: string) =>
  readdirSync(join(composeRoot, folder))
    .filter((file) => file.endsWith(".js"))
    .map((file) => `${folder}/${file}`);

// Compose's own tokens are not loaded, so a name it starts reading in an upgrade would silently resolve to
// nothing until packages/ui/src/styles/compose.css maps it to a Pages token.
it("Pages defines every design token that Compose reads", () => {
  const composeTokens = declared(
    read(composeRoot, ["styles/tokens.css", "styles/theme.css", "styles/base.css"]),
  );
  const composeSource = read(composeRoot, [
    ...scripts("dist/components"),
    ...scripts("dist/lib"),
    "styles/command.css",
    "styles/scrollbar.css",
    "styles/scroll-mask.css",
  ]);
  const pagesTokens = declared(
    read(pagesStyles, ["tokens.css", "theme.css", "base.css", "compose.css"]),
  );

  const readByCompose = new Set(composeSource.match(/--[a-z][\w-]*/g));
  const missing = [...readByCompose].filter(
    (name) => composeTokens.has(name) && !pagesTokens.has(name),
  );

  expect(readByCompose.size).toBeGreaterThan(50);
  expect(missing).toEqual([]);
});

it("Pages names every Tailwind theme value that Compose names", () => {
  const theme = (root: string, files: string[]) => declared(read(root, files));
  const pagesTheme = theme(pagesStyles, ["theme.css", "compose.css"]);
  const missing = [...theme(composeRoot, ["styles/theme.css"])].filter(
    // Compose draws no serif text in a component; Pages' reader sets its own face.
    (name) => name !== "--font-serif" && !pagesTheme.has(name),
  );

  expect(missing).toEqual([]);
});
