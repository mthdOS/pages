#!/usr/bin/env bash
# Prints `<area>=true|false` for every optional job of .github/workflows/ci.yml, from the files that
# HEAD changes against its first parent (on a pull request HEAD is the merge into main).
# With FULL_RUN=true every area is on.
#
# web-tests, api-tests and build-web name the paths they can ignore, so a new path runs them until
# someone shows it is irrelevant. The other areas name the paths they need.
set -euo pipefail

changed="$(git diff --no-renames --name-only HEAD^1 HEAD)"
printf 'Changed files:\n%s\n' "$changed" >&2

# No build or test reads documentation, agent notes or the other workflows.
files="$(grep -vE '^(docs|\.agents|\.pi)/|\.md$|^\.github/' <<<"$changed" || true)"
grep -qx '\.github/workflows/ci\.yml' <<<"$changed" && files+=$'\n.github/workflows/ci.yml'
# The gate itself, and what decides which tools and dependencies every job gets.
shared='^(\.github/workflows/ci\.yml$|scripts/ci/areas\.sh$|\.bun-version$|bun\.lock$|package\.json$|turbo\.json$)'

touches() { grep -qE "$shared|$1" <<<"$files"; }
touches_outside() { [ -n "$files" ] && grep -qvE "$1" <<<"$files"; }

area() {
  local name="$1"
  shift
  if [ "${FULL_RUN:-false}" = true ] || "$@"; then
    echo "$name=true"
  else
    echo "$name=false"
  fi
}

area web-tests touches_outside '^(apps/(ai-gateway|api|mobile|www)|docker|packages/catalog|tests/(api/integration|mobile))/'
area api-tests touches_outside '^(apps/(mobile|web|www)|packages/catalog|tests/(mobile|web))/'
area build-web touches_outside '^(apps/(ai-gateway|api|mobile)|packages/catalog|tests)/'
area build-mobile touches '^(apps/mobile|patches|packages/(db|ingest|reader|tsconfig|ui))/'
area build-ios touches '^(patches/|apps/mobile/(ios|scripts|modules)/|apps/mobile/(app|package)\.json$|packages/reader/(native/|(Package\.swift|nitro\.json|package\.json)$))|\.nitro\.ts$'
area docker touches '^(\.dockerignore$|apps/(api|web)/Dockerfile$|packages/ingest/encoders/|(apps|packages)/[^/]+/package\.json$|tests/package\.json$)'
area catalog touches '^packages/catalog/'
