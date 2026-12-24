import { UiSchema } from "effect/ui";
import { Html, BrowserHost } from "effect/ui/html";
import { Input } from "effect/ui/kit/Input";
import { Effect, Layer, Schema } from "effect";
import type { ElementEntry } from "./elements";
import { inputClass, inputControlClass } from "../lib/control";

export const InputMessage = UiSchema.TaggedEnum({
  UpdatedInput: { value: Schema.String },
});

/** `Updated` carries what the user typed; the owner stores it and passes it back as `value`. */
export const InputEvents = UiSchema.TaggedEnum({
  Updated: { value: Schema.String },
});

export { inputClass, inputControlClass };

export const PagesInput = Html.component({
  name: "PagesInput",
  props: Schema.Struct({
    value: Schema.String,
    disabled: Schema.optional(Schema.Boolean),
    readOnly: Schema.optional(Schema.Boolean),
    required: Schema.optional(Schema.Boolean),
    unstyled: Schema.optional(Schema.Boolean),
    name: Schema.optional(Schema.String),
    id: Schema.optional(Schema.String),
    className: Schema.optional(Schema.String),
    type: Schema.optional(Schema.String),
    placeholder: Schema.optional(Schema.String),
    autoComplete: Schema.optional(Schema.String),
    inputMode: Schema.optional(Schema.String),
    pattern: Schema.optional(Schema.String),
    maxLength: Schema.optional(Schema.Number),
    minLength: Schema.optional(Schema.Number),
    /** "sm" | "default" | "lg": the styling size. */
    size: Schema.optional(Schema.Literals(["sm", "default", "lg"])),
    /** The native `size` attribute, when the React `size` is a number. */
    htmlSize: Schema.optional(Schema.Number),
    ariaLabel: Schema.optional(Schema.String),
    ariaLabelledby: Schema.optional(Schema.String),
    ariaDescribedby: Schema.optional(Schema.String),
    ariaInvalid: Schema.optional(Schema.Literals(["true", "false", "grammar", "spelling"])),
  }),
  model: Schema.Null,
  message: InputMessage,
  events: InputEvents,
}).make({
  init: () => null,
  update: {
    UpdatedInput: ($, { value }) => $.emit(InputEvents.Updated({ value })),
  },
  view: (h) => {
    const props = h.props;
    const size = props.htmlSize ?? props.size ?? "default";
    const control = Input(h, {
      element: h.input.class(inputClass(size, props.type)).attrs({
        "data-slot": "input",
        id: props.id,
        name: props.name,
        type: props.type,
        placeholder: props.placeholder,
        autocomplete: props.autoComplete,
        inputmode: props.inputMode,
        pattern: props.pattern,
        maxlength: props.maxLength === undefined ? undefined : String(props.maxLength),
        minlength: props.minLength === undefined ? undefined : String(props.minLength),
        size: props.htmlSize === undefined ? undefined : String(props.htmlSize),
        readonly: props.readOnly === true ? "" : undefined,
        required: props.required === true ? "" : undefined,
        "aria-label": props.ariaLabel,
        "aria-labelledby": props.ariaLabelledby,
        "aria-describedby": props.ariaDescribedby,
        "aria-invalid": props.ariaInvalid,
      }),
      props: { value: props.value, disabled: props.disabled },
      onUpdate: ({ value }) => InputMessage.UpdatedInput({ value }),
    });
    return h.span
      .class(inputControlClass(props.unstyled === true, props.className))
      .attrs({ "data-size": String(size), "data-slot": "input-control" })
      .children(control);
  },
});

const defaults = {
  value: "",
  disabled: undefined,
  readOnly: undefined,
  required: undefined,
  unstyled: undefined,
  name: undefined,
  id: undefined,
  className: undefined,
  type: undefined,
  placeholder: undefined,
  autoComplete: undefined,
  inputMode: undefined,
  pattern: undefined,
  maxLength: undefined,
  minLength: undefined,
  size: undefined,
  htmlSize: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  ariaDescribedby: undefined,
  ariaInvalid: undefined,
};

/** The element entry for `elements.input`: same shape as the other registry entries. */
export const inputElement: ElementEntry = {
  tag: "pages-input",
  define: () => {
    if (customElements.get("pages-input") !== undefined) return;
    Effect.runFork(
      Layer.launch(
        BrowserHost.defineElement("pages-input", PagesInput, { props: defaults }) as never,
      ),
    );
  },
};
