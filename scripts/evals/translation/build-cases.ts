// Builds cases.local.json from the articles in the local database, stratified like cases.json
// (which pins article ids from the author's database and so cannot resolve elsewhere).
//
//   bunx dotenvx run -f docker/.env -f apps/api/.env -- bun scripts/evals/translation/build-cases.ts
//
// Picks up to PER_STRATUM articles per stratum, at most one per feed, in a stable order.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { SQL } from "bun";

const PER_STRATUM = 3;
const LANGUAGES = ["ja", "es", "de", "zh-Hans"];

function databaseUrl(): string {
  const explicit = process.env.DATABASE_URL?.trim();
  if (explicit) return explicit;
  const user = encodeURIComponent(process.env.POSTGRES_USER ?? "");
  const password = encodeURIComponent(process.env.POSTGRES_PASSWORD ?? "");
  const host = process.env.POSTGRES_HOST?.trim() || "localhost";
  const port = process.env.POSTGRES_PORT?.trim() || "5432";
  return `postgresql://${user}:${password}@${host}:${port}/${process.env.POSTGRES_DB}`;
}

const sql = new SQL(databaseUrl());
const rows: { id: string; feed_id: string; html: string }[] = await sql`
  select id, feed_id,
    case when extracted_content_status = 'ready' and extracted_content_sanitizer_version is not null
      then extracted_content_html else content_html end as html
  from feed_items
  where coalesce(case when extracted_content_status = 'ready' and extracted_content_sanitizer_version is not null
      then extracted_content_html else content_html end, '') <> ''
  order by id`;
await sql.close();

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const words = (text: string) => text.split(" ").filter(Boolean).length;
const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

// First matching stratum wins, so the rarer shapes are claimed before plain prose.
const strata: [string, (html: string, text: string) => boolean][] = [
  ["code", (html) => /<pre[\s>]/i.test(html)],
  ["table", (html) => /<table[\s>]/i.test(html)],
  ["images", (html) => count(html, /<img[\s>]/gi) >= 2],
  ["lists", (html) => count(html, /<li[\s>]/gi) >= 4],
  ["long-prose", (_html, text) => words(text) >= 1_200],
  ["short-prose", (_html, text) => words(text) >= 40 && words(text) <= 250],
];

const picked = new Map<string, { id: string; stratum: string }[]>();
const usedFeeds = new Map<string, Set<string>>();
const usedIds = new Set<string>();
for (const [stratum, matches] of strata) {
  picked.set(stratum, []);
  usedFeeds.set(stratum, new Set());
  for (const row of rows) {
    const list = picked.get(stratum)!;
    if (list.length >= PER_STRATUM || usedIds.has(row.id)) continue;
    if (usedFeeds.get(stratum)!.has(row.feed_id)) continue;
    if (!matches(row.html, textOf(row.html))) continue;
    list.push({ id: row.id, stratum });
    usedFeeds.get(stratum)!.add(row.feed_id);
    usedIds.add(row.id);
  }
}

const articles = [...picked.values()].flat();
const spec = {
  description:
    "Article translation eval corpus built from the local database by build-cases.ts. Ids are local; the file is not portable.",
  languages: LANGUAGES,
  articles,
};
writeFileSync(join(import.meta.dir, "cases.local.json"), `${JSON.stringify(spec, null, 2)}\n`);
console.log(
  Object.fromEntries([...picked].map(([stratum, list]) => [stratum, list.length])),
  `articles=${articles.length} cases=${articles.length * LANGUAGES.length}`,
);
