# @pages/ui

Pages's design system owns semantic tokens, Base UI primitives, icons, and motion. React uses
Tailwind v4 over the shared CSS tokens. The SvelteKit landing page loads the CSS
directly. Mobile loads the Uniwind theme from this package. Native code can use the platform-safe
theme and motion entrypoints.

```text
components.json            shadcn CLI config: installs land in src/components
src/
  components/<name>.tsx    One primitive per file          @pages/ui/components/<name>
  hooks/use-*.ts           Presentation hooks              @pages/ui/hooks/<name>
  icons/                   Pages artwork + Blode           @pages/ui/icons, @pages/ui/icons/<name>
  lib/                     Utilities and engines           @pages/ui/lib/utils | motion | squircle | scrubber
  native/                  Native-safe contracts           @pages/ui/native/theme | motion
  styles/                  globals.css + token modules     @pages/ui/globals.css, @pages/ui/styles/<file>.css
```

Import concrete subpaths; there is no root barrel. Web resolves `@pages/ui` through the export map
in `package.json`, so a file that is not exported is private.

## Tokens

Import `@pages/ui/styles/tokens.css` for plain CSS custom properties and
`@pages/ui/styles/base.css` for the page canvas and default text. The tokens include the light/dark
palette, spacing, corners, control heights, stroke, focus, opacity, touch target, and motion roles.
Tailwind apps import `@pages/ui/globals.css` for the Tailwind theme bridge and existing UI CSS.
`@pages/ui/styles/native.css` supplies the native palette and
typography through Uniwind's light and dark variants. [Uniwind theming](https://docs.uniwind.dev/theming/basics)

The [primitive catalog](primitives.md) records each family's variants, styling, tokens and context.
The [instance inventory](primitive-usage.md) records JSX composition and styling at its call sites.
Run `bun run --cwd packages/ui audit:primitives` after changing primitive JSX.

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
`@pages/ui/lib/motion`: bounce-free springs (`quick` 0.24s, `standard` 0.28s, `emphasized` 0.3s)
that become instant under reduced motion. `EASE_OUT_QUINT` mirrors the CSS curve for WAAPI.

## TextMorph

`TextMorph` (`@pages/ui/components/text-morph`) wraps [Torph](https://torph.lochie.me) 0.2: when its
text changes, shared letters glide to their new place, the rest fade, and numbers roll by place
value. It runs 240ms on the `--ease-out-quint` curve, skips the first render, and swaps instantly
under reduced motion. `ButtonLabel`, toast titles, the reader's font-size readout, and the feed
selection count use it. Torph lays labels out on one line. Use concise toast titles that fit beside
the status icon and end slot, including at narrow widths. Do not use it in long lists or for values
that change while dragging (the slider's value readout is a plain span).

Looks are plugins. The wrapper defaults `plugins` to `[classic()]` (numbers, grouped replacements,
fade; no scale), and a caller's `plugins` replaces that set. Pass a module-level constant, since
Torph reads `plugins` once per instance. `WHOLE_WORD_MORPH` (`[words()]`) swaps a changed word whole;
the onboarding heading and description use it because they wrap. Torph 0.2 removed the `scale` and
`numbers` props.

## Toast

`@pages/ui/components/toast` renders every toast as one line of frosted glass: a status icon, a
title, and an end slot. There is no description, and the managers are typed to refuse one
(`ToastLine`), so say the one thing in the title and log the detail.

- Status icons: filled `CheckCircle2FilledIcon` success, `CircleXFilledIcon` error,
  `ExclamationCircleFilledIcon` info, line `TriangleAlertIcon` warning, and a spinner for loading. A
  toast with `data.progress` draws a progress ring in place of the spinner.
- The end slot holds a count (`data.progress` renders `4/10`) or the
  toast's action (`actionProps`: undo, retry). Both sit on the end edge. A count insets 13px, the
  icon's own optical inset at the start; an action sits 6px from the top, bottom and end with a
  radius of the toast's 14px minus that 6px, so it stays concentric.
- The count is tabular (`tabular-nums`, one digit width), so a step never moves the title or the end
  edge; only a new digit place widens it. It morphs by place value on the progress ring's own 240ms
  `ease-out-quint`, so a step up or down moves the digits and the ring together.
- A state change (loading → success or error) updates the one toast in place, never a second one.
  The title morphs with Torph over 600ms on `cubic-bezier(0.41, 1.03, 0.6, 1.03)`. The icon swaps
  inside a single grid cell: the old glyph scales to 0.6 and fades out while the new one grows in
  from 0.6 after 0.1s, on one spring (`mass 4, stiffness 800, damping 80`). Reduced motion swaps
  instantly. While a progress ring is present, the title and count both use its 240ms curve.
- Loading titles carry no ellipsis (`Importing feeds`, not `Importing feeds...`); the spinner and
  the count say it is in progress.
- The body is a squircle (`useSquircle`, radius from `--radius-2xl`; `--radius-xl` for anchored tooltips). A clip path cuts a
  border and a shadow, so the 1px edge is stroked along the same measured path and the shadow sits on
  the toast root. The surface fades itself: an ancestor with `opacity` below 1 would make the blur
  sample nothing.
- The glass comes from `--glass`, `--glass-sheen`, `--glass-edge`, `--glass-highlight`,
  `--glass-blur`, `--glass-saturate` and `--glass-shadow` in `styles/theme.css`, derived from
  `--popover` and `--border` so both themes follow. `prefers-reduced-transparency` makes it solid,
  as do engines without `backdrop-filter`.

## Button

`Button` offers text and icon sizes with these additional behaviors:

- `shape="pill"`: capsule ends with a concentric inner highlight, at any size.
- Press feedback is colour only: each variant has hover, `data-pressed` and `:active` backgrounds. There
  is no scale, drop shadow or inner highlight on controls; only floating layers (popovers, dialogs,
  sheets, drawers, menus, tooltips, toasts) carry a shadow.
- `variant="ghost-muted"` for quiet toolbar icons and `variant="soft"` for tinted primary actions.

`ButtonGroup` (also in `button.tsx`) groups related buttons:

- `variant="attached"` (default) joins segments into one bordered control.
- `variant="split"` keeps each segment a separate pill: capsule outer ends, `rounded-sm` inner
  corners, and a gap and inner radius that scale with `--split-h` (`--split-gap` is 1/24 of it rounded to a whole pixel: 1px at 24, 28 and 32px segments, 2px at 36, 40 and 44px;
  `--split-inner` is 1/8), like a theme and language switcher.

```tsx
<ButtonGroup aria-label="Theme and language" variant="split">
  <Button onClick={toggleTheme} variant="secondary">
    <ButtonLabel>{theme === "dark" ? "Light" : "Dark"}</ButtonLabel>
  </Button>
  <Button onClick={toggleLanguage} variant="secondary">
    <ButtonLabel>{language === "en" ? "中文" : "English"}</ButtonLabel>
  </Button>
</ButtonGroup>
```

`ButtonLabel` crossfades a changed label through a 2px blur; the button's width snaps to the new
text rather than tweening a layout property. It never animates on first render and swaps instantly
under reduced motion. For arrow-key roving between segments, render the group as a toolbar:
`<ButtonGroup render={<ToolbarPrimitive.Root />}>` with `ToolbarButton` children.

## Menu

`MenuPopup` keeps its geometry in CSS variables so nested corners stay concentric (popup radius =
item radius + 4px padding + 1px border):

- `size="lg"`: 36px items with 16px text at every breakpoint (default items are 32px, 28px from
  `sm`).
- `shape="pill"`: fully rounded items, with the popup radius derived from the item height.
- `maxVisibleItems`: caps the visible rows, scrolls the rest, and clips to the rounded corners.

Use `MenuRadioGroup` with `MenuRadioItem` for single choice (it exposes `aria-checked`).
`indicator="none"` drops the check mark so the checked item can be styled through `data-checked`,
for example as a raised segment.

## Item

`Item` is a list row: `ItemMedia`, `ItemContent` (`ItemTitle`, `ItemDescription`), and
`ItemActions`. Wrap the row's main link or button in `ItemTarget`; its hit area stretches over the
whole row and its focus ring sits inside with a concentric radius, while `ItemActions` stays
clickable above it.

- `size="sm"` for compact rail rows (14px titles over 12px meta), `default` for full-width lists.
- `shape="squircle"` draws continuous corners with a measured clip path; `rounded` uses CSS.
  `useSquircle(smoothing)` reads the radius from the element's `rounded-*` class, so no radius is passed in. It also
  returns the measured `path` for drawing an edge outside the clip.
- `selected` keeps the hover surface on, e.g. while bulk-selecting.
- `ItemActions reveal` dims actions until the row is hovered or focused.

## Empty and Toolbar

`Empty size` picks the layout: `sm` inside a rail section, `md` filling a panel, `default`, and
`page` for full-viewport error states. Titles, header width, and media spacing follow the size.
`EmptyMedia variant="illustration"` sizes product illustrations (160px, 176px from `sm`).

`Toolbar variant`: `default` (card surface), `ghost` (no surface, muted icons inside another
surface), and `pill` (44px capsule on `bg-muted-solid`). `ToolbarSeparator inset` is the softer
divider between groups.

## Command

A palette in `styles/command.css` (part of `globals.css`): blurred scrim, `--corner-3xl` dialog corners,
a filled squircle search field (`--field`-style fill, clipped by `useSquircle`) and `--corner-xl` rows.
`Command size="compact"` is for plain destinations.

## Scrubber

`Scrubber` (`components/scrubber.tsx`) is a tick-mark timeline built on the Base UI slider, so it
inherits the slider's keyboard contract (arrows step one item, PageUp/PageDown move `largeStep`,
Home/End jump to the ends) and native range semantics.

- Ticks magnify around the pointer and spread their neighbours, then settle; the loop stops when
  nothing moves.
- Dragging past either end rubber-bands and springs back.
- `range` darkens the ticks currently visible in the paired view, so the dark run reads as a thumb.
- Lists denser than one tick per 6px share ticks; `groups` draws separators (e.g. months).
- `getLabel` shows a floating label above the hovered or keyboard-focused tick;
  `getAriaValueText` describes each index; `onPreviewChange` reports the item under the pointer
  (wire haptics or sound here).

Pair it with a native horizontal scroller whose scrollbar is hidden:

```tsx
const stripRef = useRef<HTMLDivElement>(null);
const scrub = useScrubberScroll(stripRef);

<div className="overflow-x-auto [scrollbar-width:none]" ref={stripRef}>
  {items.map((item) => (
    <figure data-scrubber-item key={item.id}>…</figure>
  ))}
</div>
<Scrubber
  aria-label="Check-in timeline"
  count={scrub.count}
  getAriaValueText={(index) => describe(items[index])}
  range={scrub.range}
  value={scrub.value}
  onValueChange={scrub.onValueChange}
/>
```

While a programmatic glide runs, `useScrubberScroll` holds `value` at the destination so assistive
technology hears one change instead of every item passed.

## Effect UI

Migration of the web primitives from Base UI to [Effect UI](https://github.com/Effect-TS/ui) is in
slices; the Base UI path stays until each slice lands. Slice 1 is Switch and ToggleGroup/Toggle.
Slice 2 is the form-control family: Checkbox, RadioGroup and Field, together with Switch.

<!-- Effect UI ships inside core `effect` (4.2.x): `effect/ui`, `effect/ui/html`, `effect/ui/kit/<Name>`,
     `effect/ui/testing`, `effect/ui/html/testing`. `effect` and `@effect/vitest` are pinned to the same
     version in package.json so the workspace has one copy. -->

- `src/effect/<name>.ts`: one Effect UI component per primitive (`PagesSwitch`, `PagesCheckbox`,
  `PagesToggleGroup`) over `effect/ui/kit/<Name>`, with the same Tailwind class strings as the React
  versions (class strings are copied, so edit both; the contract tests assert the Base UI and Effect
  elements carry identical classes).
- `src/effect/elements.ts`: the element registry. `elements.<name>` is `{ tag, define }`; `define()`
  registers the custom element once with `BrowserHost.defineElement`. A new primitive adds one entry:
  `name: entry("pages-name", PagesName, propDefaults)` (list every prop key, only those become
  element properties).
- `src/lib/toggle.ts`: the React side shared by every adapter. `bridge(options)` returns the adapter
  component (hydration gate, prop routing, element properties and events, controlled/uncontrolled
  value, form reset); `BaseUiControlScope` keeps a control below `Field` or `CheckboxGroup` on Base UI.
  A primitive is wired like this:

  ```tsx
  export const Switch = bridge<SwitchProps>({
    element: elements.switch, // registry entry
    fallback: SwitchReact, // Base UI implementation (server + first client render)
    forwarded: new Set(["id", "className", "checked", "defaultChecked", "onCheckedChange"]),
    accepts: (props) => props.required !== true, // optional extra rule
    value: {
      prop: "checked",
      defaultProp: "defaultChecked",
      initial: false,
      event: "toggled",
      read: (detail: { checked: boolean }) => detail.checked,
      onChange: "onCheckedChange",
    },
    properties: (props) => ({ disabled: props.disabled, ariaLabel: props["aria-label"] }),
    // slots: { children: (props) => props.children },  // React content inside the element (below)
    // events: { opened: (detail, props) => props.onOpenChange?.(true) },  // other DOM events
  });
  ```

- Slots (`slots` option, `SLOT_ATTRIBUTE` in `src/lib/slot.ts`): React children render inside an
  Effect element. The Effect view marks the node that holds the content and leaves it empty:
  `h.button.attrs({ [SLOT_ATTRIBUTE]: "children" })`. The bridge finds that node in the element's light
  DOM (`useLayoutEffect` plus a `MutationObserver`, so a node the view replaces or draws conditionally
  is followed) and `createPortal`s `slots.children(props)` into it. A portal keeps React context, so
  hooks, `useContext` and composition parts inside the content work as on Base UI, and events bubble
  as in the DOM. Put the slot attribute on the element that is the content's parent on the Base UI
  side (the button itself, not a wrapper), so `gap`, `[&_svg]` and direct-child selectors match both
  paths. A slot node belongs to the nearest enclosing element of its tag, so a bridged element inside
  slot content cannot claim an outer slot. `render` and `ref` still keep `fallback`.
- First properties: the bridge hands the element its first property values as React creates it,
  before it connects. An Effect component's `init` reads props once (an avatar's `fallbackDelay`), and
  later writes arrive after that.
- Parts that share state (`AvatarImage`, `AvatarFallback`): the Effect view draws them in a fixed
  layout, so the adapter reads the direct part elements out of `children` (`Children.toArray`) in
  `accepts` and `properties`, never renders them, and portals only the content (the fallback's
  children) into a slot. A part that is wrapped, repeated, or carries a prop the element cannot
  represent keeps the whole component on Base UI.

- `tsconfig.effect.json`: `src/effect` needs `exactOptionalPropertyTypes` (Effect UI requires it).
  The whole package cannot take it yet, so `bunx tsgo -p tsconfig.effect.json --noEmit` checks `src/effect` on its own.
- Tests: `tests/web/integration/src/packages/ui/effect/*.test.ts` (HtmlPlay, HtmlScene and Story with `@effect/vitest`) and
  `tests/web/integration/src/packages/ui/components/{switch,checkbox,toggle,avatar,input,progress,meter}.test.tsx` (the adapters). Those run one contract suite against
  both the Base UI component (`SwitchReact`, `CheckboxReact`) and the adapter's Effect path, and
  `tests/web/integration/src/packages/ui/lib/bridge.test.tsx` (the bridge's slots against a stub element).

### Switch and Checkbox adapters

`@pages/ui/components/switch` and `checkbox` keep their exports (`Switch`/`Checkbox`, the
`*Primitive` namespaces, Base UI's prop types) and add `SwitchReact`/`CheckboxReact`, the Base UI
implementations. Each call chooses its implementation per render:

- Server render and the first client render (hydration): Base UI, unchanged markup.
- After hydration, when every prop is one the element can carry: the custom element
  (`display: contents`, light DOM so `<label>` and global Tailwind still apply). Carried props: `id`,
  string `className`, `checked`, `defaultChecked`, `onCheckedChange`, `disabled`, `readOnly`,
  `name`, `value`, `uncheckedValue`, `aria-label`, `aria-labelledby`, `aria-describedby`; Checkbox
  also `indeterminate` and `aria-invalid`. React props become element properties, `Toggled` comes
  back as a DOM event.
- Otherwise Base UI: any other prop (`render`, `ref`, `inputRef`, `nativeButton`, `parent`, `form`,
  `data-*`, `style`, DOM handlers), a function `className`, an `onCheckedChange` that declares a
  second parameter (Base UI's event details), `required`, or a control inside `Field` or
  `CheckboxGroup`.

What does not cross into the Effect path, and why:

- `ref`, `inputRef`, `render`: the button lives in a view the custom element builds and replaces;
  React cannot hold a ref to it or substitute the element.
- Event details (`reason`, `event`, `cancel()`): Effect UI's `Toggled` event carries only `checked`.
- `Field` and `CheckboxGroup`: Base UI wires label association, description, validity, disabled
  and group `checked` through React context, which a custom element cannot read. The `Field` and
  `CheckboxGroup` wrappers set `BaseUiControlScope`, and a control below one keeps Base UI. A bare
  `FieldPrimitive.Root` or `CheckboxGroupPrimitive` does not set it.
- `required`: Base UI's hidden checkbox input blocks submission while unchecked; Effect UI only
  sets `aria-required`.
- SSR: the custom elements cannot render on the server (`defineElement` needs `customElements`;
  `HtmlServer.renderToHtml` is async and React's render is not). The server renders Base UI and the
  client swaps to the Effect element after hydration, which remounts the control (focus or an
  in-progress press during the hydration gap is lost).

Form behaviour on the Effect path, kept equal to Base UI's by `bridge`:

- Submitted value: Effect UI renders `<input type="hidden">` inside the button where Base UI renders
  a hidden checkbox beside it. `value`/`"on"` when on, `uncheckedValue` when off, nothing when
  disabled.
- Native form reset: Base UI's hidden checkbox goes back to its initial state. An uncontrolled
  Effect control returns to `defaultChecked`. Base UI leaves its visible state (`aria-checked`)
  unchanged while the submitted value resets; the Effect control resets both. A controlled control
  is the owner's to reset on either path.
- Enter on a Checkbox submits the form through its default button, as Base UI does. Enter on a
  Switch does not.

### Toggle and Avatar: slots

`@pages/ui/components/toggle` and `avatar` are the first adapters that carry React children.
Exports are unchanged (`Toggle`, `toggleVariants`, `TogglePrimitive`, `Avatar`, `AvatarImage`,
`AvatarFallback`, `AvatarPrimitive`) plus `ToggleReact` and `AvatarReact`, the Base UI versions.

- Toggle (`<pages-toggle>`): carries `id`, string `className`, `variant`, `size`, `children`,
  `pressed`, `defaultPressed`, `onPressedChange`, `disabled`, `aria-label`, `aria-labelledby`,
  `aria-describedby`. The button is the `children` slot, so icon and text are direct children of the
  button on both paths. Base UI instead for `render`, `ref`, `value`, `data-*`, other handlers, an
  `onPressedChange` that reads event details, and any toggle inside `ToggleGroup` or `Toolbar`: both
  set `BaseUiControlScope`, because Base UI's Toggle reads their context (group value, composite
  focus). A toggle inside a bare `ToggleGroupPrimitive` or `ToolbarPrimitive` is not detected and
  must use `ToggleReact`.
- Avatar (`<pages-avatar>`): the children must be direct `AvatarImage` and `AvatarFallback`
  elements (at most one each). Image props `src`, `srcSet`, `sizes`, `crossOrigin`, `referrerPolicy`,
  `alt`, `className` and fallback props `children`, `className`, `delay` go to the element; the
  fallback's children render in the `fallback` slot. Base UI instead for `render`, `ref`,
  `onLoadingStatusChange`, `data-*` on the root or a part, wrapped parts, or other children.
- Differences on the Effect path: the slot node carries `data-bridge-slot`; `Toggled` carries only
  `pressed`; the Effect `Avatar` loads the image itself, so the first frame can show the fallback
  while Base UI would show it only after its own load check.

### Migration status

| Status                                                                                                    | Primitives                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Effect path (Base UI fallback for `render`, `ref`, event details, `Field`, unsupported props or children) | Switch, Checkbox, Input, Progress, Meter, Toggle (slot), Avatar (slot, parts read from children)                                                                                                                                                                                                                               |
| Effect component only, no adapter                                                                         | ToggleGroup (data-driven, text only)                                                                                                                                                                                                                                                                                           |
| Base UI: parts must sit anywhere in the React tree, or need `render` or `ref`                             | ToggleGroup, Button, Separator, Field, Fieldset, Form, CheckboxGroup, RadioGroup, NumberField, OTPField, Menu, ContextMenu, Select, Combobox, Autocomplete, Dialog, AlertDialog, Sheet, Drawer, Popover, Tooltip, PreviewCard, Toast, Tabs, Accordion, Collapsible, Toolbar, ScrollArea, ScrollBar, Calendar, Slider, Scrubber |
| No kit module                                                                                             | Textarea, Sidebar, Command, NativeSelect, styling-only primitives                                                                                                                                                                                                                                                              |

What each remaining primitive needs from the bridge:

- Single node with children (Button, Separator, Badge-like): a slot, like Toggle. Button also needs
  `render` (very common) and `loading` handling, so most calls would still use Base UI.
- Compound parts at fixed positions (Collapsible, Accordion, Tabs, Toolbar, Fieldset): the parts sit
  anywhere in the React tree between arbitrary siblings (`CollapsibleTrigger` inside a header row,
  `CollapsiblePanel` elsewhere), but the Effect view draws trigger and panel in one fixed layout.
  Needs either a layout contract (root children = trigger then panel, nothing else, read like Avatar's
  parts) or one slot per part with the other React children portaled around them.
- Overlays (Dialog, Popover, Menu, Select, Tooltip, Toast): the popup belongs to the Effect view (top
  layer, focus trap, dismissal), the trigger and content are React. Needs slots for trigger and
  content plus `render` on the trigger; the open state, focus return and outside-press events must
  agree between Base UI parts and Effect parts, which is not proven.
- Form groups (RadioGroup, CheckboxGroup, Field, Form): need the context bridge in reverse (Effect
  state read by React parts), see below.

### Slot risks

- React context crosses the portal, but context does not cross from React into Effect: an Effect
  element cannot read React context itself (the reason `BaseUiControlScope` exists).
- Events: DOM events bubble through the slot node to the element, and React synthetic events bubble
  through the portal to React ancestors. A handler on slot content that calls `stopPropagation()`
  keeps the Effect click handler from toggling, as with Base UI.
- Focus: slot content that moves focus is plain DOM focus. Hydration still remounts the element, so
  focus or in-progress input inside slot content is lost during the hydration gap, and slot content
  state resets once at the swap (children mount fresh under the portal).
- Slot content mounts after the element's first layout (one layout effect after the element
  connects), before paint.
- If an Effect view re-creates a slot node, the content unmounts and mounts again (state lost). The
  Avatar fallback does this when the image loads; Base UI unmounts it too.

### RadioGroup and Field: Base UI

`@pages/ui/components/radio-group` and `field` stay on Base UI.

- RadioGroup: the Effect `RadioGroup` is one headless component that draws every radio in its own
  view from an `items` list, and owns roving focus across them. The React API is composition:
  `Radio` elements anywhere among React children (`PreviewRadioGroup` puts each inside a
  `FieldLabel` next to a React preview and styles it with `peer-*` sibling selectors). A custom
  element cannot render those children, and radios in separate elements cannot share one group.
- Field: the Effect `Field` hands out parts (`label`, `control`, `description`, `error`) that must be
  drawn in the same Effect view as the control. The React `Field` wraps arbitrary React children
  (`Input`, `OTPField`, lists of checkboxes, `FieldError match`, `FieldValidity` render props) and
  reaches them through context. It moves when its controls can live in one Effect view; until then
  it marks its subtree so the Switch and Checkbox inside keep Base UI (above).

### ToggleGroup: no adapter

`@pages/ui/components/toggle-group` stays on Base UI. The Effect `ToggleGroup` is data-driven
(`items` listed in props, text labels) and draws its own buttons, while the React API is composition:
arbitrary React children (icons, text) in `ToggleGroupItem`, `ToggleGroupSeparator` and a
`ToggleGroupContext` between them. Items cannot be derived from React children reliably, and the
group's direct-child selectors (`*:not-first:rounded-s-none`, `[data-slot=separator]+*`) need each item
as a direct child, so a `Toggle` inside a group stays on Base UI (`BaseUiControlScope`).
`PagesToggleGroup` is ready for text-only, data-driven use; an item-per-slot design is the next step.

## Shared styling

One source of truth per repeated surface; siblings import it instead of copying the string.

| Export                          | File          | Used by                                                                                                 |
| ------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------- |
| `controlVariants({ state })`    | `input.tsx`   | Input, Textarea, Select trigger, Combobox chips, NumberField, OTPField, InputGroup                      |
| `popupSurface`                  | `popover.tsx` | Popover, Tooltip, PreviewCard, Menu, Select, Combobox, Autocomplete, Dialog, AlertDialog, Sheet, Drawer |
| `menuItemRow`, `menuItemOption` | `menu.tsx`    | Menu, Select, Combobox and Autocomplete items                                                           |

`controlVariants` `state` says where focus, invalid and disabled come from: `self` (select trigger,
OTP cell), `child` (Input, Textarea), `within` (chips, number field) or `group` (InputGroup).
Variants of a cva carry only what differs; border width, focus ring, disabled, icon sizing and
transitions live in the base string.

## Adding a primitive

1. Add `src/components/<name>.tsx` using a Base UI part when one matches the behavior.
2. Give it `data-slot`, keyboard, focus, disabled, loading, and reduced-motion states.
3. Use Tailwind utilities backed by the shared values in `tokens.css`. Keep geometry specific to the component with its implementation.
4. Export a folder primitive explicitly in `package.json`; flat files are covered by
   `./components/*`.
5. Test the contract under `tests/web/integration/src/packages/ui/components/`.
