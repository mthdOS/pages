"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import type React from "react";
import { CHECKBOX_TAG, defineCheckboxElement } from "../effect/elements";
import { EffectToggle, useEffectPath } from "../lib/effect-toggle";
import { cn } from "../lib/utils";

type CheckboxProps = CheckboxPrimitive.Root.Props;

/** The Base UI checkbox: the server render, and every call the Effect element cannot carry. */
function CheckboxReact({ className, ...props }: CheckboxProps): React.ReactElement {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "relative inline-flex size-4.5 shrink-0 items-center justify-center rounded-sm border border-input bg-background not-dark:bg-clip-padding shadow-xs/5 dark:not-data-disabled:not-data-checked:not-aria-invalid:before:shadow-(--shadow-edge-highlight) outline-none ring-ring transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-sm)-var(--stroke-width))] pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) not-data-disabled:not-data-checked:not-aria-invalid:before:shadow-(--shadow-edge-raised) focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background aria-invalid:border-destructive/36 focus-visible:aria-invalid:border-destructive/64 focus-visible:aria-invalid:ring-destructive/16 data-disabled:cursor-not-allowed data-disabled:opacity-(--opacity-disabled) sm:size-4 dark:not-data-checked:bg-input/32 dark:aria-invalid:ring-destructive/24 [[data-disabled],[data-checked],[aria-invalid]]:shadow-none",
        className,
      )}
      data-slot="checkbox"
      {...props}
    >
      <CheckboxPrimitive.Indicator
        className="absolute -inset-px flex items-center justify-center rounded-sm text-primary-foreground data-unchecked:hidden data-checked:bg-primary data-indeterminate:text-foreground"
        data-slot="checkbox-indicator"
        render={(props: React.ComponentProps<"span">, state: CheckboxPrimitive.Indicator.State) => (
          <span {...props}>
            {state.indeterminate ? (
              <svg
                aria-hidden="true"
                className="size-3.5 sm:size-3"
                fill="none"
                height="24"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
                viewBox="0 0 24 24"
                width="24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M5.252 12h13.496" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                className="size-3.5 sm:size-3"
                fill="none"
                height="24"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
                viewBox="0 0 24 24"
                width="24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M5.252 12.7 10.2 18.63 18.748 5.37" />
              </svg>
            )}
          </span>
        )}
      />
    </CheckboxPrimitive.Root>
  );
}

// The props the Effect element can carry. Any other prop (render, ref, inputRef, parent, form,
// nativeButton, data-*, handlers, style, ...) keeps the Base UI implementation instead of being
// dropped. `useEffectPath` adds the rules shared with Switch (Field scope, `required`, ...).
const FORWARDED = new Set([
  "id",
  "className",
  "checked",
  "defaultChecked",
  "onCheckedChange",
  "indeterminate",
  "disabled",
  "readOnly",
  "required",
  "name",
  "value",
  "uncheckedValue",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "aria-invalid",
]);

function CheckboxEffect(props: CheckboxProps): React.ReactElement {
  const invalid = props["aria-invalid"];
  return (
    <EffectToggle
      tag={CHECKBOX_TAG}
      checked={props.checked}
      defaultChecked={props.defaultChecked}
      // The one-argument contract was checked in `useEffectPath`.
      onCheckedChange={props.onCheckedChange as ((checked: boolean) => void) | undefined}
      submitOnEnter
      properties={{
        indeterminate: props.indeterminate,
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
        ariaInvalid: invalid === undefined ? undefined : String(invalid),
      }}
    />
  );
}

/**
 * Checkbox. Renders the Effect UI component (`<pages-checkbox>`) once the page has hydrated and
 * the call only uses props the Effect element can carry; otherwise renders the Base UI
 * implementation (server render, first client render, inside a `Field` or `CheckboxGroup`, and any
 * call with `render`, `ref`, `required`, `parent`, `data-*`, ...).
 */
export function Checkbox(props: CheckboxProps): React.ReactElement {
  const forward = useEffectPath(props, FORWARDED);
  if (forward) defineCheckboxElement();
  return forward ? <CheckboxEffect {...props} /> : <CheckboxReact {...props} />;
}

export { CheckboxPrimitive, CheckboxReact };
