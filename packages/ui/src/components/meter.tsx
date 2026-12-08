"use client";

import { Meter as MeterPrimitive } from "@base-ui/react/meter";
import type React from "react";
import { meterElement, indicatorClass, rootClass, trackClass } from "../effect/meter";
import { bridge } from "../lib/toggle";
import { cn } from "../lib/utils";

type MeterProps = MeterPrimitive.Root.Props;

/** The Base UI meter bar: the server render, and every call the Effect element cannot carry. */
function MeterReact({ className, children, ...props }: MeterProps): React.ReactElement {
  return (
    <MeterPrimitive.Root className={rootClass(className)} {...props}>
      {children ? (
        children
      ) : (
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      )}
    </MeterPrimitive.Root>
  );
}

/**
 * Meter. Renders the Effect UI component (`<pages-meter>`) after hydration when the call is the
 * bare bar (`value`, `min`, `max`, string `className`, `aria-label`, no children). Any other prop,
 * and every composed form (`MeterLabel`, `MeterValue`, custom track/indicator children, `render`,
 * `ref`, `format`, `getAriaValueText`) renders the Base UI implementation.
 */
export const Meter = bridge<MeterProps>({
  element: meterElement,
  fallback: MeterReact,
  forwarded: new Set(["className", "value", "min", "max", "aria-label"]),
  properties: (props) => ({
    value: props.value ?? 0,
    min: props.min,
    max: props.max,
    className: props.className,
    ariaLabel: props["aria-label"],
  }),
});

export function MeterLabel({
  className,
  ...props
}: MeterPrimitive.Label.Props): React.ReactElement {
  return (
    <MeterPrimitive.Label
      className={cn("font-medium text-foreground text-sm", className)}
      data-slot="meter-label"
      {...props}
    />
  );
}

export function MeterTrack({
  className,
  ...props
}: MeterPrimitive.Track.Props): React.ReactElement {
  return (
    <MeterPrimitive.Track className={trackClass(className)} data-slot="meter-track" {...props} />
  );
}

export function MeterIndicator({
  className,
  ...props
}: MeterPrimitive.Indicator.Props): React.ReactElement {
  return (
    <MeterPrimitive.Indicator
      className={indicatorClass(className)}
      data-slot="meter-indicator"
      {...props}
    />
  );
}

export function MeterValue({
  className,
  ...props
}: MeterPrimitive.Value.Props): React.ReactElement {
  return (
    <MeterPrimitive.Value
      className={cn("text-foreground text-sm tabular-nums", className)}
      data-slot="meter-value"
      {...props}
    />
  );
}

export { MeterPrimitive, MeterReact };
