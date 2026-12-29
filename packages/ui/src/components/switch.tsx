"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type React from "react";
import { elements } from "../effect/elements";
import { bridge } from "../lib/toggle";
import { cn } from "../lib/utils";

type SwitchProps = SwitchPrimitive.Root.Props;

/** The Base UI switch: the server render, and every call the Effect element cannot carry. */
function SwitchReact({ className, ...props }: SwitchProps): React.ReactElement {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "relative inline-flex h-[calc(var(--thumb-size)+2px)] w-[calc(var(--thumb-size)*2-2px)] shrink-0 items-center rounded-(--corner-full) p-px outline-none pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) transition-colors duration-(--duration-overlay) [--thumb-size:--spacing(5)] focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background data-disabled:cursor-not-allowed data-checked:bg-primary data-unchecked:bg-input data-disabled:opacity-(--opacity-disabled) sm:[--thumb-size:--spacing(4)]",
        className,
      )}
      data-slot="switch"
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pointer-events-none block h-full w-[calc(var(--thumb-size)+var(--thumb-grow,0px))] pointer-fine:in-[[role=switch]:hover,[data-slot=label]:hover,[data-slot=field-label]:hover]:not-data-disabled:[--thumb-grow:2px] in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:[--thumb-grow:4px]! rounded-[min(var(--thumb-size),var(--corner-full))] bg-(--thumb) [transition:margin_.15s,width_.15s] motion-reduce:transition-none data-checked:ms-[calc(var(--thumb-size)-4px-var(--thumb-grow,0px))]",
        )}
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
}

// The props the Effect element can carry. Any other prop (render, ref, inputRef, data-*, handlers,
// style, ...) cannot cross into an Effect view, so the call keeps the Base UI implementation instead
// of dropping it. `bridge` adds the shared rules (Field scope, function className, event details).
/**
 * Switch. Renders the Effect UI component (`<pages-switch>`) once the page has hydrated and the
 * call only uses props the Effect element can carry; otherwise renders the Base UI implementation
 * (server render, first client render, inside a `Field`, and any call with `render`, `ref`,
 * `required`, `data-*`, ...).
 */
export const Switch = bridge<SwitchProps>({
  element: elements.switch,
  fallback: SwitchReact,
  forwarded: new Set([
    "id",
    "className",
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "disabled",
    "readOnly",
    "required",
    "name",
    "value",
    "uncheckedValue",
    "aria-label",
    "aria-labelledby",
    "aria-describedby",
  ]),
  // Base UI's hidden checkbox blocks submission while unchecked; Effect UI only sets `aria-required`.
  accepts: (props) => props.required !== true,
  value: {
    prop: "checked",
    defaultProp: "defaultChecked",
    initial: false,
    event: "toggled",
    read: (detail: { readonly checked: boolean }) => detail.checked,
    onChange: "onCheckedChange",
  },
  properties: (props) => ({
    disabled: props.disabled,
    readOnly: props.readOnly,
    name: props.name,
    value: typeof props.value === "string" ? props.value : undefined,
    uncheckedValue: props.uncheckedValue,
    id: props.id,
    className: props.className,
    ariaLabel: props["aria-label"],
    ariaLabelledby: props["aria-labelledby"],
    ariaDescribedby: props["aria-describedby"],
  }),
});

export { SwitchPrimitive, SwitchReact };
