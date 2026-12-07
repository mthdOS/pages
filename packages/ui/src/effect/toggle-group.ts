import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { ToggleGroup, ToggleGroupOrientation } from "@effect/ui-kit/ToggleGroup";
import { cva } from "class-variance-authority";
import { Schema } from "effect";
import { cn } from "../lib/utils";

// Class strings are copied verbatim from components/toggle.tsx, toggle-group.tsx and separator.tsx
// so the Effect and React paths look identical.
export const toggleVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border font-medium text-base text-foreground outline-none transition-[box-shadow,color,background-color] duration-(--duration-control) before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-var(--stroke-width))] pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) pointer-fine:hover:bg-accent focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-(--opacity-disabled) data-pressed:bg-input/64 data-pressed:text-accent-foreground sm:text-sm [&_svg:not([class*='opacity-'])]:opacity-(--opacity-icon) [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg:not([class*='mx-'])]:-mx-0.5 [&_svg]:shrink-0 [&_svg]:[stroke-width:var(--icon-stroke)]",
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: {
        default:
          "h-(--control-md) min-w-(--control-md) px-[calc(--spacing(2)-var(--stroke-width))] sm:h-(--control-sm) sm:min-w-(--control-sm)",
        lg: "h-(--control-lg) min-w-(--control-lg) px-[calc(--spacing(2.5)-var(--stroke-width))] sm:h-(--control-md) sm:min-w-(--control-md)",
        sm: "h-(--control-sm) min-w-(--control-sm) px-[calc(--spacing(1.5)-var(--stroke-width))] sm:h-(--control-xs) sm:min-w-(--control-xs)",
      },
      variant: {
        default: "border-transparent",
        outline:
          "border-input bg-background not-dark:bg-clip-padding shadow-xs/5 not-disabled:not-active:not-data-pressed:before:shadow-(--shadow-edge-raised) dark:bg-input/32 dark:data-pressed:bg-input dark:pointer-fine:hover:bg-input/64 dark:not-disabled:not-active:not-data-pressed:before:shadow-(--shadow-edge-highlight) dark:not-disabled:not-data-pressed:before:shadow-[0_-1px_--theme(--color-white/2%)] [:disabled,:active,[data-pressed]]:shadow-none",
      },
    },
  },
);

type Variant = "default" | "outline";
type Size = "default" | "lg" | "sm";
type Orientation = "horizontal" | "vertical";

export const groupClass = (
  variant: Variant,
  orientation: Orientation,
  className?: string,
): string =>
  cn(
    "flex w-fit *:focus-visible:z-10 dark:*:[[data-slot=separator]:has(+[data-slot=toggle]:hover)]:before:bg-input/64 dark:*:[[data-slot=separator]:has(+[data-slot=toggle][data-pressed])]:before:bg-input dark:*:[[data-slot=toggle]:hover+[data-slot=separator]]:before:bg-input/64 dark:*:[[data-slot=toggle][data-pressed]+[data-slot=separator]]:before:bg-input",
    orientation === "horizontal"
      ? "*:pointer-coarse:after:min-w-auto"
      : "*:pointer-coarse:after:min-h-auto",
    variant === "default"
      ? "gap-0.5"
      : orientation === "horizontal"
        ? "*:not-first:rounded-s-none *:not-last:rounded-e-none *:[[data-slot=separator]+*]:border-s-0 *:not-last:border-e-0 *:[:not([data-slot=separator])+[data-slot=toggle]]:before:-start-[var(--stroke-width)] *:not-first:before:rounded-s-none *:not-last:before:rounded-e-none"
        : "flex-col *:not-first:rounded-t-none *:not-last:rounded-b-none *:[[data-slot=separator]+*]:border-t-0 *:not-last:border-b-0 *:[:not([data-slot=separator])+[data-slot=toggle]]:before:-top-[var(--stroke-width)] *:not-first:before:rounded-t-none *:not-last:before:rounded-b-none *:data-[slot=toggle]:not-last:before:hidden dark:*:last:before:hidden dark:*:first:before:block",
    className,
  );

// ToggleGroupSeparator: Separator's base classes merged with the group-specific ones.
export const separatorClass = (className?: string): string =>
  cn(
    "shrink-0 bg-border data-[orientation=horizontal]:h-(--stroke-width) data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-(--stroke-width) data-[orientation=vertical]:not-[[class^='h-']]:not-[[class*='_h-']]:self-stretch",
    "pointer-events-none relative bg-input before:absolute before:inset-0 dark:before:bg-input/32",
    className,
  );

export const ToggleGroupMessage = UiSchema.TaggedEnum({
  ToggledGroup: { value: Schema.Array(Schema.String) },
});

/** `Toggled` carries the value the user asked for; the owner stores it and passes it back as `value`. */
export const ToggleGroupEvents = UiSchema.TaggedEnum({
  Toggled: { value: Schema.Array(Schema.String) },
});

/**
 * Items carry text only: an Effect view cannot embed React children (icons, arbitrary nodes).
 * `separatorBefore` draws the equivalent of React's `ToggleGroupSeparator` before the item.
 */
export const ToggleGroupItemSchema = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  ariaLabel: Schema.optional(Schema.String),
  disabled: Schema.optional(Schema.Boolean),
  separatorBefore: Schema.optional(Schema.Boolean),
});

export const PagesToggleGroup = Html.component({
  name: "PagesToggleGroup",
  props: Schema.Struct({
    value: Schema.Array(Schema.String),
    items: Schema.Array(ToggleGroupItemSchema),
    multiple: Schema.optional(Schema.Boolean),
    disabled: Schema.optional(Schema.Boolean),
    loopFocus: Schema.optional(Schema.Boolean),
    orientation: Schema.optional(ToggleGroupOrientation),
    variant: Schema.optional(Schema.Literals(["default", "outline"])),
    size: Schema.optional(Schema.Literals(["default", "lg", "sm"])),
    className: Schema.optional(Schema.String),
    ariaLabel: Schema.optional(Schema.String),
  }),
  model: Schema.Null,
  message: ToggleGroupMessage,
  events: ToggleGroupEvents,
}).make({
  init: () => null,
  update: {
    ToggledGroup: ($, { value }) => $.emit(ToggleGroupEvents.Toggled({ value })),
  },
  view: (h) => {
    const props = h.props;
    const variant: Variant = props.variant ?? "default";
    const size: Size = props.size ?? "default";
    const orientation: Orientation = props.orientation ?? "horizontal";
    return ToggleGroup(h, {
      props: {
        value: props.value,
        items: props.items.map(({ value, disabled }) => ({ value, disabled })),
        multiple: props.multiple,
        disabled: props.disabled,
        orientation,
        loopFocus: props.loopFocus,
      },
      onEmit: ({ value }) => ToggleGroupMessage.ToggledGroup({ value }),
      view: (toggleGroup) =>
        toggleGroup
          .root(
            h.div.class(groupClass(variant, orientation, props.className)).attrs({
              "data-slot": "toggle-group",
              "data-size": size,
              "data-variant": variant,
              "aria-label": props.ariaLabel,
            }),
          )
          .children(
            props.items.flatMap((item) => {
              const button = toggleGroup
                .item({
                  element: h.button.class(cn(toggleVariants({ size, variant }))).attrs({
                    "data-slot": "toggle",
                    "data-size": size,
                    "data-variant": variant,
                    "aria-label": item.ariaLabel,
                  }),
                  value: item.value,
                })
                .children(item.label);
              return item.separatorBefore === true
                ? [
                    h.div.class(separatorClass()).attrs({
                      "data-slot": "separator",
                      role: "separator",
                      "data-orientation": orientation === "horizontal" ? "vertical" : "horizontal",
                      "aria-orientation": orientation === "horizontal" ? "vertical" : "horizontal",
                    }),
                    button,
                  ]
                : [button];
            }),
          ),
    });
  },
});
