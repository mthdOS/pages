"use client";

import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";
import { inputElement } from "../effect/input";
import { controlVariants, inputClass, inputControlClass } from "../lib/control";
import { bridge } from "../lib/toggle";

export { controlVariants };

export type InputProps = Omit<
  InputPrimitive.Props & React.RefAttributes<HTMLInputElement>,
  "size"
> & {
  size?: "sm" | "default" | "lg" | number;
  unstyled?: boolean;
  nativeInput?: boolean;
};

/** The Base UI input: the server render, and every call the Effect element cannot carry. */
export function InputReact({
  className,
  size = "default",
  unstyled = false,
  nativeInput = false,
  ...props
}: InputProps): React.ReactElement {
  const nativeProps = props as React.ComponentProps<"input">;
  const inputClassName = inputClass(size, props.type);

  return (
    <span
      className={inputControlClass(unstyled, className)}
      data-size={size}
      data-slot="input-control"
    >
      {nativeInput ? (
        <input
          className={inputClassName}
          data-slot="input"
          size={typeof size === "number" ? size : undefined}
          {...nativeProps}
        />
      ) : (
        <InputPrimitive
          className={inputClassName}
          data-slot="input"
          size={typeof size === "number" ? size : undefined}
          {...props}
        />
      )}
    </span>
  );
}

const stringOrUndefined = (value: unknown): value is string | undefined =>
  value === undefined || typeof value === "string";

/**
 * Input. Renders the Effect UI component (`<pages-input>`) once the page has hydrated and the
 * call only uses props the Effect element can carry; otherwise the Base UI implementation (server
 * render, first client render, inside a `Field`, and any call with `render`, `ref`, `onChange`,
 * `data-*`, a numeric `value`, ...).
 */
export const Input: (props: InputProps) => React.ReactElement = bridge<InputProps>({
  element: inputElement,
  fallback: InputReact,
  forwarded: new Set([
    "id",
    "className",
    "size",
    "unstyled",
    "nativeInput",
    "type",
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
    "readOnly",
    "required",
    "name",
    "placeholder",
    "autoComplete",
    "inputMode",
    "pattern",
    "maxLength",
    "minLength",
    "aria-label",
    "aria-labelledby",
    "aria-describedby",
    "aria-invalid",
  ]),
  // The element holds a string; Base UI also takes numbers and string arrays.
  accepts: (props) => stringOrUndefined(props.value) && stringOrUndefined(props.defaultValue),
  value: {
    prop: "value",
    defaultProp: "defaultValue",
    initial: "",
    event: "updated",
    read: (detail: { readonly value: string }) => detail.value,
    onChange: "onValueChange",
  },
  properties: (props) => ({
    disabled: props.disabled,
    readOnly: props.readOnly,
    required: props.required,
    unstyled: props.unstyled,
    name: props.name,
    id: props.id,
    className: props.className,
    type: props.type,
    placeholder: props.placeholder,
    autoComplete: props.autoComplete,
    inputMode: props.inputMode,
    pattern: props.pattern,
    maxLength: props.maxLength,
    minLength: props.minLength,
    size: typeof props.size === "string" ? props.size : undefined,
    htmlSize: typeof props.size === "number" ? props.size : undefined,
    ariaLabel: props["aria-label"],
    ariaLabelledby: props["aria-labelledby"],
    ariaDescribedby: props["aria-describedby"],
    ariaInvalid: props["aria-invalid"] === undefined ? undefined : String(props["aria-invalid"]),
  }),
});

export { InputPrimitive };
