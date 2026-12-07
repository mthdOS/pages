import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Checkbox } from "@effect/ui-kit/Checkbox";
import { Schema } from "effect";
import { cn } from "../lib/utils";

// Class strings are copied verbatim from components/checkbox.tsx so both paths look identical.
const ROOT =
  "relative inline-flex size-4.5 shrink-0 items-center justify-center rounded-sm border border-input bg-background not-dark:bg-clip-padding shadow-xs/5 dark:not-data-disabled:not-data-checked:not-aria-invalid:before:shadow-(--shadow-edge-highlight) outline-none ring-ring transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-sm)-var(--stroke-width))] pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) not-data-disabled:not-data-checked:not-aria-invalid:before:shadow-(--shadow-edge-raised) focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background aria-invalid:border-destructive/36 focus-visible:aria-invalid:border-destructive/64 focus-visible:aria-invalid:ring-destructive/16 data-disabled:cursor-not-allowed data-disabled:opacity-(--opacity-disabled) sm:size-4 dark:not-data-checked:bg-input/32 dark:aria-invalid:ring-destructive/24 [[data-disabled],[data-checked],[aria-invalid]]:shadow-none";

const INDICATOR =
  "absolute -inset-px flex items-center justify-center rounded-sm text-primary-foreground data-unchecked:hidden data-checked:bg-primary data-indeterminate:text-foreground";

const GLYPH = "size-3.5 sm:size-3";
const CHECK_PATH = "M5.252 12.7 10.2 18.63 18.748 5.37";
const DASH_PATH = "M5.252 12h13.496";

export const rootClass = (className?: string): string => cn(ROOT, className);
export const indicatorClass: string = INDICATOR;

export const CheckboxMessage = UiSchema.TaggedEnum({
  ToggledCheckbox: { checked: Schema.Boolean },
});

/** `Toggled` carries the value the user asked for; the owner stores it and passes it back as `checked`. */
export const CheckboxEvents = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
});

export const PagesCheckbox = Html.component({
  name: "PagesCheckbox",
  props: Schema.Struct({
    checked: Schema.Boolean,
    indeterminate: Schema.optional(Schema.Boolean),
    disabled: Schema.optional(Schema.Boolean),
    readOnly: Schema.optional(Schema.Boolean),
    required: Schema.optional(Schema.Boolean),
    name: Schema.optional(Schema.String),
    value: Schema.optional(Schema.String),
    uncheckedValue: Schema.optional(Schema.String),
    id: Schema.optional(Schema.String),
    className: Schema.optional(Schema.String),
    ariaLabel: Schema.optional(Schema.String),
    ariaLabelledby: Schema.optional(Schema.String),
    ariaDescribedby: Schema.optional(Schema.String),
    ariaInvalid: Schema.optional(Schema.Literals(["true", "false", "grammar", "spelling"])),
  }),
  model: Schema.Null,
  message: CheckboxMessage,
  events: CheckboxEvents,
}).make({
  init: () => null,
  update: {
    ToggledCheckbox: ($, { checked }) => $.emit(CheckboxEvents.Toggled({ checked })),
  },
  view: (h) => {
    const props = h.props;
    return Checkbox(h, {
      props: {
        checked: props.checked,
        indeterminate: props.indeterminate,
        disabled: props.disabled,
        readOnly: props.readOnly,
        required: props.required,
        name: props.name,
        value: props.value,
        uncheckedValue: props.uncheckedValue,
        id: props.id,
      },
      onEmit: { Toggled: ({ checked }) => CheckboxMessage.ToggledCheckbox({ checked }) },
      view: (checkbox) =>
        checkbox
          .root(
            h.button.class(rootClass(props.className)).attrs({
              "data-slot": "checkbox",
              "aria-label": props.ariaLabel,
              "aria-labelledby": props.ariaLabelledby,
              "aria-describedby": props.ariaDescribedby,
              "aria-invalid": props.ariaInvalid,
            }),
          )
          .children(
            // Mounted only while ticked or mixed, as Base UI's Checkbox.Indicator is.
            checkbox.checked || checkbox.indeterminate
              ? checkbox
                  .indicator(h.span.class(INDICATOR).attr("data-slot", "checkbox-indicator"))
                  .children(
                    h.svg
                      .class(GLYPH)
                      .attrs({
                        "aria-hidden": "true",
                        fill: "none",
                        height: "24",
                        stroke: "currentColor",
                        "stroke-linecap": "round",
                        "stroke-linejoin": "round",
                        "stroke-width": "3",
                        viewBox: "0 0 24 24",
                        width: "24",
                        xmlns: "http://www.w3.org/2000/svg",
                      })
                      .children(h.path.attr("d", checkbox.indeterminate ? DASH_PATH : CHECK_PATH)),
                  )
              : null,
          ),
    });
  },
});
