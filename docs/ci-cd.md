# CI/CD

Kyomi's PR and `main` CI runs on [Avrea CI](https://docs.avrea.com/avrea-ci/), which uses GitHub Actions syntax and schedules the workflows in `.avrea/workflows/` itself. GitHub Actions keeps only the react-doctor PR comment: posting it needs a GitHub token that can write, and Avrea has none.

## Pipelines

| Where          | File                      | Trigger                                                    | Purpose                        |
| -------------- | ------------------------- | ---------------------------------------------------------- | ------------------------------ |
| Avrea CI       | `.avrea/workflows/ci.yml` | Every pull request and push to `main`                      | The monorepo quality gate.     |
| GitHub Actions | `rd.check.yml`            | Pull requests and `main`, except docs/catalog-only changes | react-doctor report on the PR. |

## What runs for a change

On `main` every job runs. On a pull request the `changes` job runs `scripts/ci/areas.sh`, which compares the merge commit with its base and turns on only the jobs that the change can affect. `static-quality` is not part of this: it always runs, because its secret scan must see every change, docs included.

| Job                 | Runs on a pull request when it changes                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `static-quality`    | Anything.                                                                                                                      |
| `web-tests`         | Anything outside `apps/{ai-gateway,api,mobile,www}`, `docker`, `packages/catalog`, `tests/mobile` and `tests/api/integration`. |
| `api-tests`         | Anything outside `apps/{mobile,web,www}`, `packages/catalog` and `tests/{mobile,web}`.                                         |
| `build-web`         | Anything outside `apps/{ai-gateway,api,mobile}`, `packages/catalog` and `tests`.                                               |
| `build-mobile`      | `apps/mobile` or a shared package.                                                                                             |
| `docker-build`      | A Dockerfile, `.dockerignore`, a workspace `package.json` or the encoder sources.                                              |
| `catalog-typecheck` | `packages/catalog`.                                                                                                            |

Changes to `.avrea/`, `bun.lock`, the root `package.json`, `turbo.json` or `.bun-version` turn on every job. Docs, Markdown, `.agents/`, `.pi/` and `.github/` turn on none of the optional ones.

When a test starts to read files from a path its job ignores, update `scripts/ci/areas.sh` in the same change.

## Required Branch Check

Avrea reports the whole workflow as one check named `ci`. Use it as the single required check. It is reported on every pull request: jobs that are not needed are skipped inside the workflow, and the workflow has no path filter. It fails when any job fails.

## Caches

- Bun, Cargo and PyPI downloads come from mirrors beside the runners, so no package store is archived.
- Turbo uses Avrea's remote cache, shared by all branches: packages whose inputs did not change replay their format, lint, typecheck and build results.
- `packages/ingest/encoders/dist` is cached by the encoder sources and the Rust version. Rust is installed only when they change.
- Docker layers are cached per image.

A pull request reads what `main` and its own earlier runs saved, never another pull request's caches.

## Limits

Each job has a `timeout-minutes` of two to three times its normal duration. When a job gets close to it, make the job faster; only a maintainer may raise it.

The organization can use 64 vCPUs at once across its repositories, so a job may wait for capacity before it starts. The gate itself uses at most 32.

## Job Ownership

| Job                 | Owns                                                                                               | Local equivalent                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `static-quality`    | Env encryption, formatting, linting, import boundaries, app typechecking, Drizzle migration drift. | `bun run ci:static`                                                                |
| `web-tests`         | Web integration tests under `tests/web`.                                                           | `bun run ci:test:web`                                                              |
| `api-tests`         | API integration tests under `tests/api`.                                                           | `bun run ci:test:api`                                                              |
| `build-web`         | Web and www builds, breakpoint CSS check, bundle budget.                                           | `bun run ci:build:web`                                                             |
| `build-mobile`      | Expo export (iOS on PRs, all platforms on `main`).                                                 | `bun run ci:build:mobile` (`MOBILE_PLATFORM=all` for every platform)               |
| `docker-build`      | Local API and Web image build smoke.                                                               | `bun run ci:docker:build`                                                          |
| `catalog-typecheck` | Catalog dependency sync and `ty` typecheck.                                                        | `bun run --cwd packages/catalog setup && bun run --cwd packages/catalog typecheck` |

## Runtime Versions

- Bun is pinned by `.bun-version` and `packageManager` to `1.3.14`; CI installs exactly that version.
- Docker builds accept `BUN_VERSION` and default to `1.3.14`.
- The encoder is compiled with the Rust version set in `ci.yml`, the same as in `apps/api/Dockerfile`.
- Catalog CI uses Python `3.13` with `uv`.

## Services and secrets

No job starts Postgres, Redis or Meilisearch: the API tests replace them with the Layers in `tests/api/integration/support/layers.ts`. Tests that do need a service are skipped unless their own variable is set, for example `RETENTION_TEST_DATABASE_URL`.

No secrets are required for CI. The helper script `scripts/ci/prepare-env.ts` resets env files from checked-in examples under `CI=true`, creates missing local env files from those examples, and preserves existing local env files unless `KYOMI_FORCE_PREPARE_ENV=1` is set.

## Package publishing

`@kyomi/ui`, `@kyomi/reader` and the other workspace packages are `private` and are consumed only through `workspace:*` links, so nothing is published to a registry. GitHub Packages scopes npm packages to the repository owner's account (`@enkyuan`), so publishing them would need either a scope rename or publish-time renaming, plus a published `@kyomi/ingest` for `@kyomi/reader`.

## Debugging Failures

### Static Quality

Run:

```bash
bun run ci:static
```

Common causes:

- Formatting drift: run `bun run fmt`.
- Import boundary drift: inspect `scripts/check-boundaries.ts` output.
- Type errors: run `bun run typecheck:app`.
- Drizzle drift: run `bun run db:generate` and commit the generated migration files.

### Web Tests

Run:

```bash
bun run ci:test:web
```

Failures usually point to `tests/web/integration` or the web module imported by the failing test.

### API Tests

The tests load the compiled embedding model, so build it once first:

```bash
bun run --cwd packages/ingest embeddings:build
bun run ci:test:api
```

CI adds `--parallel`, which gives each CPU its own test process. A test that passes alone and fails there shares a file, port or other machine-wide state with another test.

### Build

Run:

```bash
bun run ci:build
```

For web build issues, check `apps/web/.env` and the TanStack Start/Nitro output under `apps/web/.output`.

### Docker Build

Run:

```bash
bun run ci:docker:build
```

If dependency installation fails inside Docker, check `.dockerignore`, `.bun-version`, `bun.lock`, and workspace `package.json` files.

### Catalog

Run:

```bash
bun run --cwd packages/catalog setup
bun run --cwd packages/catalog typecheck
```

Catalog work is intentionally separate from app CI so normal app contributors do not need Python tooling for unrelated changes.
