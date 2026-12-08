import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Toggle } from "effect/ui/kit/Toggle";
import { cva } from "class-variance-authority";
import { Schema } from "effect";
import { SLOT_ATTRIBUTE } from "../lib/slot";
import { cn } from "../lib/utils";

// Shared with components/toggle.tsx and ./toggle-group so every path carries identical classes.
export const toggleVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border font-medium text-base text-foreground outline-none transition-colors duration-(--duration-control) pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) pointer-fine:hover:bg-accent focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-(--opacity-disabled) data-pressed:bg-input/64 data-pressed:text-accent-foreground sm:text-sm [&_svg:not([class*='opacity-'])]:opacity-(--opacity-icon) [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg:not([class*='mx-'])]:-mx-0.5 [&_svg]:shrink-0 [&_svg]:[stroke-width:var(--icon-stroke)]",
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
          "border-transparent shadow-raised bg-background not-dark:bg-clip-padding dark:bg-input/32 dark:data-pressed:bg-input dark:pointer-fine:hover:bg-input/64",
      },
    },
  },
);

export const toggleClass = (
  variant?: "default" | "outline" | null,
  size?: "default" | "lg" | "sm" | null,
  className?: string,
): string => cn(toggleVariants({ className, size, variant }));

export const ToggleMessage = UiSchema.TaggedEnum({
  ToggledToggle: { pressed: Schema.Boolean },
});

/** `Toggled` carries the value the user asked for; the owner stores it and passes it back as `pressed`. */
export const ToggleEvents = UiSchema.TaggedEnum({
  Toggled: { pressed: Schema.Boolean },
});

/**
 * The toggle button. Its React children (icon, text) render in the `children` slot, which is the
 * button itself: no wrapper node, so `gap` and `[&_svg]` rules apply as on Base UI.
 */
export const PagesToggle = Html.component({
  name: "PagesToggle",
  props: Schema.Struct({
    pressed: Schema.Boolean,
    disabled: Schema.optional(Schema.Boolean),
    id: Schema.optional(Schema.String),
    className: Schema.optional(Schema.String),
    variant: Schema.optional(Schema.Literals(["default", "outline"])),
    size: Schema.optional(Schema.Literals(["default", "lg", "sm"])),
    ariaLabel: Schema.optional(Schema.String),
    ariaLabelledby: Schema.optional(Schema.String),
    ariaDescribedby: Schema.optional(Schema.String),
  }),
  model: Schema.Null,
  message: ToggleMessage,
  events: ToggleEvents,
}).make({
  init: () => null,
  update: {
    ToggledToggle: ($, { pressed }) => $.emit(ToggleEvents.Toggled({ pressed })),
  },
  view: (h) => {
    const props = h.props;
    return Toggle(h, {
      props: { pressed: props.pressed, disabled: props.disabled },
      onToggle: ({ pressed }) => ToggleMessage.ToggledToggle({ pressed }),
      element: h.button.class(toggleClass(props.variant, props.size, props.className)).attrs({
        "data-slot": "toggle",
        id: props.id,
        "aria-label": props.ariaLabel,
        "aria-labelledby": props.ariaLabelledby,
        "aria-describedby": props.ariaDescribedby,
        [SLOT_ATTRIBUTE]: "children",
      }),
    });
  },
});
