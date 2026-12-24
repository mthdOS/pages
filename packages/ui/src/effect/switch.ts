import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Switch } from "@effect/ui-kit/Switch";
import { Schema } from "effect";
import { cn } from "../lib/utils";

// Class strings are copied verbatim from components/switch.tsx so both paths look identical.
const ROOT =
  "relative inline-flex h-[calc(var(--thumb-size)+2px)] w-[calc(var(--thumb-size)*2-2px)] shrink-0 items-center rounded-full p-px outline-none pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) transition-[background-color,box-shadow] duration-(--duration-overlay) [--thumb-size:--spacing(5)] focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background data-disabled:cursor-not-allowed data-checked:bg-primary data-unchecked:bg-input data-disabled:opacity-(--opacity-disabled) sm:[--thumb-size:--spacing(4)]";

const THUMB =
  "pointer-events-none block h-full w-[calc(var(--thumb-size)+var(--thumb-grow,0px))] origin-left pointer-fine:in-[[role=switch]:hover,[data-slot=label]:hover,[data-slot=field-label]:hover]:not-data-disabled:[--thumb-grow:2px] in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:scale-x-110 in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:rounded-[var(--thumb-size)/calc(var(--thumb-size)*1.1)] rounded-(--thumb-size) bg-(--thumb) shadow-control will-change-transform [transition:translate_.15s,border-radius_.15s,scale_.1s_.1s,transform-origin_.15s,width_.15s] motion-reduce:transition-none data-checked:origin-right data-checked:translate-x-[calc(var(--thumb-size)-4px-var(--thumb-grow,0px))]";

export const rootClass = (className?: string): string => cn(ROOT, className);
export const thumbClass: string = cn(THUMB);

export const SwitchMessage = UiSchema.TaggedEnum({
  ToggledSwitch: { checked: Schema.Boolean },
});

/** `Toggled` carries the value the user asked for; the owner stores it and passes it back as `checked`. */
export const SwitchEvents = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
});

export const PagesSwitch = Html.component({
  name: "PagesSwitch",
  props: Schema.Struct({
    checked: Schema.Boolean,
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
  }),
  model: Schema.Null,
  message: SwitchMessage,
  events: SwitchEvents,
}).make({
  init: () => null,
  update: {
    ToggledSwitch: ($, { checked }) => $.emit(SwitchEvents.Toggled({ checked })),
  },
  view: (h) => {
    const props = h.props;
    return Switch(h, {
      props,
      onToggle: ({ checked }) => SwitchMessage.ToggledSwitch({ checked }),
      view: (parts) =>
        parts
          .root(
            h.button.class(rootClass(props.className)).attrs({
              "data-slot": "switch",
              id: props.id,
              "aria-label": props.ariaLabel,
              "aria-labelledby": props.ariaLabelledby,
              "aria-describedby": props.ariaDescribedby,
            }),
          )
          .children(parts.thumb(h.span.class(thumbClass).attr("data-slot", "switch-thumb"))),
    });
  },
});
