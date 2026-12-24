"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type React from "react";
import { defineSwitchElement, SWITCH_TAG } from "../effect/elements";
import { EffectToggle, useEffectPath } from "../lib/effect-toggle";
import { cn } from "../lib/utils";

type SwitchProps = SwitchPrimitive.Root.Props;

/** The Base UI switch: the server render, and every call the Effect element cannot carry. */
function SwitchReact({ className, ...props }: SwitchProps): React.ReactElement {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "relative inline-flex h-[calc(var(--thumb-size)+2px)] w-[calc(var(--thumb-size)*2-2px)] shrink-0 items-center rounded-full p-px outline-none pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) transition-[background-color,box-shadow] duration-(--duration-overlay) [--thumb-size:--spacing(5)] focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background data-disabled:cursor-not-allowed data-checked:bg-primary data-unchecked:bg-input data-disabled:opacity-(--opacity-disabled) sm:[--thumb-size:--spacing(4)]",
        className,
      )}
      data-slot="switch"
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pointer-events-none block h-full w-[calc(var(--thumb-size)+var(--thumb-grow,0px))] origin-left pointer-fine:in-[[role=switch]:hover,[data-slot=label]:hover,[data-slot=field-label]:hover]:not-data-disabled:[--thumb-grow:2px] in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:scale-x-110 in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:rounded-[var(--thumb-size)/calc(var(--thumb-size)*1.1)] rounded-(--thumb-size) bg-(--thumb) shadow-control will-change-transform [transition:translate_.15s,border-radius_.15s,scale_.1s_.1s,transform-origin_.15s,width_.15s] motion-reduce:transition-none data-checked:origin-right data-checked:translate-x-[calc(var(--thumb-size)-4px-var(--thumb-grow,0px))]",
        )}
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
}

// The props the Effect element can carry. Any other prop (render, ref, inputRef, data-*, handlers,
// style, ...) cannot cross into an Effect view, so the call keeps the Base UI implementation instead
// of dropping it. `useEffectPath` adds the rules shared with Checkbox (Field scope, `required`, ...).
const FORWARDED = new Set([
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
]);

function SwitchEffect(props: SwitchProps): React.ReactElement {
  return (
    <EffectToggle
      tag={SWITCH_TAG}
      checked={props.checked}
      defaultChecked={props.defaultChecked}
      // The one-argument contract was checked in `useEffectPath`.
      onCheckedChange={props.onCheckedChange as ((checked: boolean) => void) | undefined}
      submitOnEnter={false}
      properties={{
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
      }}
    />
  );
}

/**
 * Switch. Renders the Effect UI component (`<pages-switch>`) once the page has hydrated and the
 * call only uses props the Effect element can carry; otherwise renders the Base UI implementation
 * (server render, first client render, inside a `Field`, and any call with `render`, `ref`,
 * `required`, `data-*`, ...).
 */
export function Switch(props: SwitchProps): React.ReactElement {
  const forward = useEffectPath(props, FORWARDED);
  if (forward) defineSwitchElement();
  return forward ? <SwitchEffect {...props} /> : <SwitchReact {...props} />;
}

export { SwitchPrimitive, SwitchReact };
