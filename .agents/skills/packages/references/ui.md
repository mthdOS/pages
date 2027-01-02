# UI package

Use `packages/ui` for Pages' tokens, themes, icons, reader styles and native UI contracts. Components,
hooks, motion and utilities come from the npm package `@mthd/compose`.

## Structure

```text
src/
  icons/                   Pages artwork and the Blode export (`@pages/ui/icons/*`)
  native/                  Native-safe theme and motion contracts
  styles/                  `globals.css` entrypoint, `theme.css` tokens, CSS modules
```

Read `packages/ui/README.md` for the token set and how Compose is wired to it.

## Rules

- Use a component from `@mthd/compose/<name>` and an existing token before adding another abstraction.
- Never import Compose's `globals.css`, `tokens.css`, `theme.css`, `base.css`, `palette.css`, `flavours`
  or fonts. Map a token that Compose needs and Pages lacks in `src/styles/compose.css`.
- Keep app-specific compositions in their app.
- Export public files through `@pages/ui/*`; do not deep-import source.
- Keep package-local aliases `@icons/*` and `@styles/*` inside this package.
- Keep shared CSS modules in `src/styles` and export them through `@pages/ui/styles` subpaths.
- Let each app own its Tailwind or Uniwind entrypoint. Mobile opts into native-compatible modules
  rather than importing the whole web stylesheet.
- Import Blode icons through `@pages/ui/icons/blode`, and motion through `@mthd/compose/lib/motion`;
  keep app imports lazy.
- Express shape, size, and motion through the semantic tokens in `styles/tokens.css` (radius ramp,
  control heights, `--ease-*`, `--duration-*`, `--highlight`); avoid arbitrary values.
- Give interactive elements keyboard, focus, disabled, loading, error, and reduced-motion states.
- Read `src/icons/README.md` before adding product illustrations.

## Tests and checks

- Put token and native contracts under `tests/web/integration/src/packages/ui`. Component contracts
  are tested in Compose's own repository.
- Test app-specific composition under the owning web domain.
- Run `bun run --cwd packages/ui typecheck`, `lint`, and `fmt:check`, plus focused web tests and the
  affected app build.
