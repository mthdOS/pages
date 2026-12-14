import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Filesystem invariants for the app workspaces.
 *
 * - words:  a file name has at most two words (`use-` hook markers and platform or kind suffixes
 *           such as `.ios`, `.test` and `.nitro` do not count).
 * - prefix: siblings never share a leading word. `progress-buffer.ts` and `progress-cache.ts` move
 *           into `progress/buffer.ts` and `progress/cache.ts`; the folder carries the prefix.
 * - case:   file and folder names are lowercase kebab-case.
 * - layout: the mobile app keeps its top-level folders, and every feature folder keeps its
 *           sub-folders, within a fixed set.
 *
 * Native sources (Swift, Kotlin) are not scanned: Xcode and SwiftPM need unique basenames per
 * module, and Nitro binds their class names. Generated and vendored assets are exempt below.
 */

export type LayoutViolation = {
  path: string;
  rule: "words" | "prefix" | "case" | "layout";
  reason: string;
};

type Workspace = {
  root: string;
  /** Folders to scan, relative to `root`. `*` matches one folder level. */
  scan: string[];
  /** Paths (relative to the repository) that are generated or vendored. */
  exempt: RegExp[];
  layout?: {
    /** Entries allowed directly under `src`. */
    sourceEntries: string[];
    /** Sub-folders every `src/features/<name>` may contain. */
    featureFolders: string[];
    /** Additional sub-folders for one feature. */
    featureExtras?: Record<string, string[]>;
  };
};

const GENERATED = [
  /(^|\/)[^/]*\.gen\.[a-z]+$/,
  /\/assets\/blode\//,
  /\/assets\/empty-state\//,
  /\/assets\/empty-state-sources\//,
  /\/components\/icons\/empty-state-scenes\//,
];

export const WORKSPACES: Workspace[] = [
  {
    root: "apps/mobile",
    scan: ["src", "assets", "scripts", "modules/*/src"],
    exempt: GENERATED,
    layout: {
      sourceEntries: [
        "app",
        "components",
        "features",
        "hooks",
        "lib",
        "theme",
        "index.tsx",
        "root.tsx",
        "css.d.ts",
      ],
      featureFolders: ["components", "hooks", "lib", "views"],
      featureExtras: { reader: ["browser", "progress"] },
    },
  },
  { root: "apps/web", scan: ["src"], exempt: GENERATED },
];

const SKIP_DIRS = new Set(["node_modules", ".nitro", "build", "dist", ".output", ".turbo", ".git"]);
const KIND_SUFFIX = /\.(test|spec|ios|android|web|native|nitro|dom|d|gen|stories)(?=\.)/g;
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*(@[1-9]x)?$/;
// Router conventions: `+not-found`, `_layout`, `$param`, `[id]`, `(group)` and TanStack's `-ignored`.
const SPECIAL_PREFIX = /^[+_$[(-]+|[\])]+$/g;

function stemOf(name: string): string {
  const base = name.replace(KIND_SUFFIX, "").replace(/\.[A-Za-z0-9]+$/, "");
  return base.replace(/\.(test|spec|ios|android|nitro|dom|d)$/, "");
}

/** The words that count towards the limit: hook marker, route punctuation and `@2x` are dropped. */
function wordsOf(stem: string): string[] {
  const bare = stem
    .replace(/^use-/, "")
    .replace(/@[1-9]x$/, "")
    .replace(SPECIAL_PREFIX, "");
  return bare.split(/[-_.$]+/).filter(Boolean);
}

function childFolders(base: string, dir: string): string[] {
  const full = join(base, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !SKIP_DIRS.has(entry.name))
    .map((entry) => join(dir, entry.name));
}

function expand(base: string, pattern: string): string[] {
  const dirs = pattern
    .split("/")
    .reduce(
      (current, part) =>
        current.flatMap((dir) => (part === "*" ? childFolders(base, dir) : [join(dir, part)])),
      [""],
    );
  return dirs.filter((dir) => existsSync(join(base, dir)));
}

function walk(root: string, dir: string, files: string[], dirs: string[]): void {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) {
      dirs.push(rel);
      walk(root, rel, files, dirs);
    } else if (entry.isFile()) {
      files.push(rel);
    }
  }
}

function folderViolations(dirs: string[], exempt: RegExp[]): LayoutViolation[] {
  return dirs
    .filter((path) => !exempt.some((pattern) => pattern.test(`${path}/`)))
    .filter((path) => {
      const name = (path.split("/").pop() ?? "").replace(SPECIAL_PREFIX, "").replace(/\$/g, "");
      return !KEBAB.test(name);
    })
    .map((path) => ({
      path,
      rule: "case",
      reason: "folder names are lowercase kebab-case",
    }));
}

function fileViolations(path: string, stem: string): LayoutViolation[] {
  const violations: LayoutViolation[] = [];
  const words = wordsOf(stem);
  const caseStem = stem.replace(/^use-/, "").replace(SPECIAL_PREFIX, "").replace(/[.$]/g, "-");

  if (caseStem !== "" && !KEBAB.test(caseStem)) {
    violations.push({ path, rule: "case", reason: "file names are lowercase kebab-case" });
  }
  if (words.length > 2) {
    violations.push({
      path,
      rule: "words",
      reason: `file names have at most two words (found ${words.length}: ${words.join(" ")})`,
    });
  }
  return violations;
}

function prefixViolations(dir: string, stems: Map<string, number>): LayoutViolation[] {
  const groups = new Map<string, string[]>();
  for (const [stem, count] of stems) {
    const first = wordsOf(stem)[0];
    if (!first || stem === "index" || /^(use-|[+_$[(-])/.test(stem) || count === 0) continue;
    groups.set(first, [...(groups.get(first) ?? []), stem]);
  }
  return [...groups]
    .filter(([, members]) => members.length > 1)
    .filter(([, members]) => members.some((stem) => (stems.get(stem) ?? 0) > 1))
    .map(([first, members]) => ({
      path: dir,
      rule: "prefix",
      reason: `${members.sort().join(", ")} share the prefix "${first}"; move them into a "${first}" folder`,
    }));
}

function checkNames(files: string[], dirs: string[], exempt: RegExp[]): LayoutViolation[] {
  const violations = folderViolations(dirs, exempt);
  const byDir = new Map<string, Map<string, number>>();

  for (const path of files.filter((file) => !exempt.some((pattern) => pattern.test(file)))) {
    const slash = path.lastIndexOf("/");
    const dir = slash === -1 ? "" : path.slice(0, slash);
    const stem = stemOf(path.slice(slash + 1));
    violations.push(...fileViolations(path, stem));
    byDir.set(dir, (byDir.get(dir) ?? new Map()).set(stem, wordsOf(stem).length));
  }
  for (const [dir, stems] of byDir) violations.push(...prefixViolations(dir, stems));

  return violations;
}

function featureViolations(
  features: string,
  layout: NonNullable<Workspace["layout"]>,
  rel: (path: string) => string,
): LayoutViolation[] {
  if (!existsSync(features)) return [];
  const violations: LayoutViolation[] = [];
  for (const feature of readdirSync(features, { withFileTypes: true })) {
    if (!feature.isDirectory()) {
      violations.push({
        path: rel(join(features, feature.name)),
        rule: "layout",
        reason: "src/features holds one folder per domain",
      });
      continue;
    }
    const allowed = [...layout.featureFolders, ...(layout.featureExtras?.[feature.name] ?? [])];
    const stray = readdirSync(join(features, feature.name), { withFileTypes: true }).filter(
      (entry) =>
        entry.isDirectory() && !entry.name.startsWith(".") && !allowed.includes(entry.name),
    );
    for (const entry of stray) {
      violations.push({
        path: rel(join(features, feature.name, entry.name)),
        rule: "layout",
        reason: `a feature may contain only ${allowed.join(", ")}`,
      });
    }
  }
  return violations;
}

function checkLayout(workspace: Workspace, root: string): LayoutViolation[] {
  const layout = workspace.layout;
  if (!layout) return [];
  const violations: LayoutViolation[] = [];
  const src = join(root, workspace.root, "src");
  if (!existsSync(src)) return violations;
  const rel = (path: string) => relative(root, path);

  // Dot-entries are tooling state, not source, as in the file walk.
  for (const entry of readdirSync(src).filter((name) => !name.startsWith("."))) {
    if (!layout.sourceEntries.includes(entry)) {
      violations.push({
        path: rel(join(src, entry)),
        rule: "layout",
        reason: `src may contain only ${layout.sourceEntries.join(", ")}`,
      });
    }
  }

  violations.push(...featureViolations(join(src, "features"), layout, rel));
  return violations;
}

export function checkLayoutInvariants(root = process.cwd()): LayoutViolation[] {
  const violations: LayoutViolation[] = [];
  for (const workspace of WORKSPACES) {
    if (
      !existsSync(join(root, workspace.root)) ||
      !statSync(join(root, workspace.root)).isDirectory()
    ) {
      continue;
    }
    const base = join(root, workspace.root);
    const files: string[] = [];
    const dirs: string[] = [];
    for (const pattern of workspace.scan) {
      for (const dir of expand(base, pattern)) walk(base, dir, files, dirs);
    }
    const prefixed = (paths: string[]) => paths.map((path) => join(workspace.root, path));
    violations.push(...checkNames(prefixed(files), prefixed(dirs), workspace.exempt));
    violations.push(...checkLayout(workspace, root));
  }
  return violations.sort((a, b) => a.path.localeCompare(b.path) || a.rule.localeCompare(b.rule));
}

if (import.meta.main) {
  const violations = checkLayoutInvariants(process.cwd());

  if (violations.length > 0) {
    console.error("Filesystem layout violations:");
    for (const violation of violations) {
      console.error(`- ${violation.path}: [${violation.rule}] ${violation.reason}`);
    }
    process.exit(1);
  }

  console.log("Filesystem layout OK.");
}
