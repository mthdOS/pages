/* oxlint-disable react-doctor/only-export-components */
"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import type { VariantProps } from "class-variance-authority";
import type React from "react";
import { toggleClass, toggleVariants } from "../effect/toggle";
import { elements } from "../effect/elements";
import { bridge } from "../lib/toggle";

export { toggleVariants };

type ToggleProps = TogglePrimitive.Props & VariantProps<typeof toggleVariants>;

/** The Base UI toggle: the server render, and every call the Effect element cannot carry. */
function ToggleReact({ className, variant, size, ...props }: ToggleProps): React.ReactElement {
  return (
    <TogglePrimitive
      className={toggleClass(variant, size, typeof className === "string" ? className : undefined)}
      data-slot="toggle"
      {...props}
    />
  );
}

/**
 * Toggle. Renders the Effect UI component (`<pages-toggle>`) after hydration when the call only
 * uses props the element carries; its `children` render inside the button through the bridge's
 * `children` slot (a React portal, so context and composition keep working). Otherwise renders the
 * Base UI implementation: server render, first client render, `render`, `ref`, `value`, `data-*`,
 * handlers other than `onPressedChange`, an `onPressedChange` that reads Base UI's event details, and
 * any toggle inside `ToggleGroup` or `Toolbar` (`BaseUiControlScope`).
 */
export const Toggle = bridge<ToggleProps>({
  element: elements.toggle,
  fallback: ToggleReact,
  forwarded: new Set([
    "id",
    "className",
    "variant",
    "size",
    "children",
    "pressed",
    "defaultPressed",
    "onPressedChange",
    "disabled",
    "aria-label",
    "aria-labelledby",
    "aria-describedby",
  ]),
  value: {
    prop: "pressed",
    defaultProp: "defaultPressed",
    initial: false,
    event: "toggled",
    read: (detail: { readonly pressed: boolean }) => detail.pressed,
    onChange: "onPressedChange",
  },
  slots: { children: (props) => props.children },
  properties: (props) => ({
    disabled: props.disabled,
    id: props.id,
    className: props.className,
    variant: props.variant ?? undefined,
    size: props.size ?? undefined,
    ariaLabel: props["aria-label"],
    ariaLabelledby: props["aria-labelledby"],
    ariaDescribedby: props["aria-describedby"],
  }),
});

export { TogglePrimitive, ToggleReact };
