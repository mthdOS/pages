"use client";

import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import type React from "react";
import { progressElement, indicatorClass, rootClass, trackClass } from "../effect/progress";
import { bridge } from "../lib/toggle";
import { cn } from "../lib/utils";

type ProgressProps = ProgressPrimitive.Root.Props;

/** The Base UI progress bar: the server render, and every call the Effect element cannot carry. */
function ProgressReact({ className, children, ...props }: ProgressProps): React.ReactElement {
  return (
    <ProgressPrimitive.Root className={rootClass(className)} data-slot="progress" {...props}>
      {children ? (
        children
      ) : (
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      )}
    </ProgressPrimitive.Root>
  );
}

/**
 * Progress. Renders the Effect UI component (`<pages-progress>`) after hydration when the call is the
 * bare bar (`value`, `min`, `max`, string `className`, `aria-label`, no children). Any other prop,
 * and every composed form (`ProgressLabel`, `ProgressValue`, custom track/indicator children, `render`,
 * `ref`, `format`, `getAriaValueText`) renders the Base UI implementation.
 */
export const Progress = bridge<ProgressProps>({
  element: progressElement,
  fallback: ProgressReact,
  forwarded: new Set(["className", "value", "min", "max", "aria-label"]),
  properties: (props) => ({
    value: props.value ?? null,
    min: props.min,
    max: props.max,
    className: props.className,
    ariaLabel: props["aria-label"],
  }),
});

export function ProgressLabel({
  className,
  ...props
}: ProgressPrimitive.Label.Props): React.ReactElement {
  return (
    <ProgressPrimitive.Label
      className={cn("font-medium text-sm", className)}
      data-slot="progress-label"
      {...props}
    />
  );
}

export function ProgressTrack({
  className,
  ...props
}: ProgressPrimitive.Track.Props): React.ReactElement {
  return (
    <ProgressPrimitive.Track
      className={trackClass(className)}
      data-slot="progress-track"
      {...props}
    />
  );
}

export function ProgressIndicator({
  className,
  ...props
}: ProgressPrimitive.Indicator.Props): React.ReactElement {
  return (
    <ProgressPrimitive.Indicator
      className={indicatorClass(className)}
      data-slot="progress-indicator"
      {...props}
    />
  );
}

export function ProgressValue({
  className,
  ...props
}: ProgressPrimitive.Value.Props): React.ReactElement {
  return (
    <ProgressPrimitive.Value
      className={cn("text-sm tabular-nums", className)}
      data-slot="progress-value"
      {...props}
    />
  );
}

export { ProgressPrimitive, ProgressReact };
