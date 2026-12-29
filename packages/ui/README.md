# @pages/ui

Pages' tokens, themes, icons, reader styles and native UI contracts. Components, hooks, motion and
utilities come from [`@mthd/compose`](https://www.npmjs.com/package/@mthd/compose), which draws with
the tokens in this package.

React uses Tailwind v4 over the shared CSS tokens. The SvelteKit landing page loads the CSS
directly. Mobile loads the Uniwind theme from this package. Native code can use the platform-safe
theme and motion entrypoints.

```text
src/
  icons/     Pages artwork + Blode           @pages/ui/icons, @pages/ui/icons/<name>
  native/    Native-safe contracts           @pages/ui/native/theme | motion | text | pressable
  styles/    globals.css + token modules     @pages/ui/globals.css, @pages/ui/styles/<file>.css
```

Import concrete subpaths; there is no root barrel. Web resolves `@pages/ui` through the export map
in `package.json`, so a file that is not exported is private.

## Compose

| Need                 | Import                                             |
| -------------------- | -------------------------------------------------- |
| Components           | `@mthd/compose/button`, `@mthd/compose/dialog`     |
| Hooks                | `@mthd/compose/hooks/use-media`                    |
| Motion and utilities | `@mthd/compose/lib/motion`, `@mthd/compose/lib/utils` |

Pages keeps its own tokens. `apps/web/src/styles.css` loads only the Compose stylesheets that hold
component rules (`scrollbar.css`, `command.css`, `scroll-mask.css`) and points Tailwind at the
package's compiled components. Never import Compose's `globals.css`, `tokens.css`, `theme.css`,
`base.css`, `palette.css`, `flavours` or fonts: they would replace the values below.

`styles/compose.css` gives a Pages value to each token that Compose reads and Pages does not
otherwise use, such as `--focus-wash` and `--elevation-toast`. When an upgrade adds one,
`tests/web/integration/src/packages/ui/compose-tokens.test.ts` fails with its name; map it there.

## Tokens

Import `@pages/ui/styles/tokens.css` for plain CSS custom properties and
`@pages/ui/styles/base.css` for the page canvas and default text. The tokens include the light/dark
palette, spacing, corners, control heights, stroke, focus, opacity, touch target, and motion roles.
Tailwind apps import `@pages/ui/globals.css` for the Tailwind theme bridge and existing UI CSS.
`@pages/ui/styles/native.css` supplies the native palette and
typography through Uniwind's light and dark variants. [Uniwind theming](https://docs.uniwind.dev/theming/basics)

| Token                 | Utility                          | Use                                                      |
| --------------------- | -------------------------------- | -------------------------------------------------------- |
| `--highlight`         | `bg-highlight`, `text-highlight` | Current-position indicators (scrubber preview tick)      |
| `--field`, `--field-focus` | `bg-field`, `bg-field-focus` | Text-entry fill (6%, 10% on focus), the cmd+k search field's look; no border or ring |
| `--reader-ink`        | (reader CSS only)                | Warm sumi ink for article text; headings use `-strong`   |
| `--bar-blur-dim`      | (`BarBlur` only)                 | Backdrop brightness behind blurred bars; dark mode only  |
| `--glass*`            | (toast surfaces only)            | Frosted glass: tint, sheen, edge, blur, saturation, lift |
| `--muted-solid`       | `bg-muted-solid`                 | Opaque muted chrome that floats over content             |
| `--muted-subtle`      | `text-muted-subtle`              | Placeholders, shortcuts, inactive tabs (muted at 72%)    |
| `--tracking-title`    | `tracking-title`                 | Tight list and article titles (−0.012em)                 |
| `--ease-out-quint`    | `ease-out-quint`                 | Default UI ease-out: control colour changes, popovers, label swaps      |
| `--ease-in-out-quart` | `ease-in-out-quart`              | On-screen movement between two positions                 |
| `--ease-standard`     | `ease-standard`                  | Crossfades and blur reveals                              |
| `--ease-drawer`       | `ease-drawer`                    | Sheets and drawers (iOS curve)                           |

### Palette (iro)

`styles/palette.css` holds eight eleven-step ramps named for traditional Japanese dyes, so any
component can reach for `bg-akane-100`, `text-ai-700`, `border-fuji-300`. Steps share one lightness
ladder across families (700 is 5.6:1 or better on the paper background, 300 is 10:1 or better on the
dark one) and each family keeps a constant hue.

| Family     | Hue | Reads as                  | Default role                  |
| ---------- | --- | ------------------------- | ----------------------------- |
| `sakura`   | 8   | cherry blossom, soft pink | favourite, gentle emphasis    |
| `akane`    | 27  | madder red                | `destructive`                 |
| `kaki`     | 50  | persimmon, autumn orange  | energy, unread                |
| `yamabuki` | 76  | kerria gold               | `warning`, `highlight`        |
| `matcha`   | 131 | young leaf                | `success`, brand (`--matcha`) |
| `mizu`     | 211 | water                     | saved (`--mizu`)              |
| `ai`       | 255 | indigo                    | `info`                        |
| `fuji`     | 310 | wisteria                  | special, AI, tags             |

Greys and blacks (sumi) are untouched. Use the semantic token (`bg-destructive`, `text-info-foreground`)
when the colour carries meaning, and a ramp step when it only decorates (charts, tags, folders).

Motion in JavaScript uses `springTransition(kind, prefersReducedMotion)` from
`@mthd/compose/lib/motion`: bounce-free springs (`quick` 0.24s, `standard` 0.28s, `emphasized` 0.3s)
that become instant under reduced motion. `EASE_OUT_QUINT` mirrors the CSS curve for WAAPI.
