"use client";

import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import type React from "react";
import { useEffect, useRef } from "react";
import { rubberBand } from "../lib/scrubber";
import { cn } from "../lib/utils";

export type SliderValue = number;

export interface SliderProps extends Omit<
  React.ComponentProps<"div">,
  "onChange" | "defaultValue" | "children"
> {
  value: SliderValue;
  onChange: (value: SliderValue) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shown at the start of the row, and the handle's accessible name. */
  label?: string;
  /** Shows the value at the end of the row. Defaults to true. */
  showValue?: boolean;
  formatValue?: (value: number) => string;
  disabled?: boolean;
}

/**
 * How far past the row's end the handle may be pushed. A slider's value is clamped, so the resistance
 * shows on the handle alone: it presses into the end of its lane and stops short of the row's edge
 * (6px, inside the 8px gutter), and the label and value never move. The scrubber's 24px whole-field
 * drift would shift text under the reader's eye and push the row into its neighbours.
 */
const SLIDER_OVERSCROLL_LIMIT = 6;

/**
 * Edge resistance for a held drag, on the Scrubber's rubber-band curve scaled to the limit above: while
 * the pointer is past either end of the row, `--slider-overscroll` carries the handle that way, and it
 * eases back on release. Off for reduced motion and the still-motion surfaces (ink).
 */
function useEdgeResistance(ref: React.RefObject<HTMLDivElement | null>): {
  onPointerDown: () => void;
} {
  const dragging = useRef(false);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reset = (): void => {
      root.style.removeProperty("--slider-overscroll");
    };
    const move = (event: PointerEvent): void => {
      if (!dragging.current) return;
      const still =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        root.closest('[data-surface="ink"],[data-motion="still"]') !== null;
      if (still) return;
      const rect = root.getBoundingClientRect();
      const past =
        event.clientX < rect.left
          ? event.clientX - rect.left
          : Math.max(0, event.clientX - rect.right);
      if (past) {
        root.style.setProperty(
          "--slider-overscroll",
          `${rubberBand(past, SLIDER_OVERSCROLL_LIMIT).toFixed(2)}px`,
        );
      } else {
        reset();
      }
    };
    const release = (): void => {
      dragging.current = false;
      reset();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [ref]);

  return {
    onPointerDown: () => {
      dragging.current = true;
    },
  };
}

/**
 * Slider, drawn as a scrubber: one field-height row holding the label and the value, a fill that grows
 * under them and a thin handle that ends it. The label and value sit above the fill and the handle, at 80% foreground so they hold 4.5:1 on the field and on the fill in both themes (measured 6.1/9.2 dark, 4.8/5.9 light), and go to full foreground on hover and focus. The fill ends in a sharp edge one gutter past the handle,
 * and the row clips its start to the row's own corners. Pressing or dragging anywhere in the row sets the
 * value; the fill only eases when the value jumps (a press, a key), never while dragging.
 */
export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  showValue = true,
  formatValue = String,
  disabled = false,
  className,
  "aria-label": ariaLabel,
  ...props
}: SliderProps): React.ReactElement {
  const fraction = (value - min) / (max - min || 1);
  // One block per step on ink (see ink.css), up to 20; finer scales stay a continuous fill.
  const steps = Math.round((max - min) / step);
  const segmented = steps > 1 && steps <= 20;
  const rootRef = useRef<HTMLDivElement>(null);
  const resistance = useEdgeResistance(rootRef);

  return (
    <SliderPrimitive.Root
      className={cn(
        "group/slider relative isolate flex h-(--control-md) w-full cursor-ew-resize select-none touch-none items-center rounded-lg bg-field text-base border border-(--field-edge) transition-[background-color] duration-(--duration-control) ease-out-quint [--slider-gutter:calc(var(--space-unit)*2)] [--slider-thumb-width:0.125rem] has-focus-visible:ring-(length:--focus-ring-width) has-focus-visible:ring-ring has-focus-visible:ring-offset-(length:--focus-ring-offset) has-focus-visible:ring-offset-background pointer-coarse:h-(--touch-target-min) data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled) sm:text-sm",
        className,
      )}
      data-segmented={segmented ? "" : undefined}
      data-slot="slider"
      disabled={disabled}
      ref={rootRef}
      max={max}
      min={min}
      step={step}
      thumbAlignment="edge"
      value={value}
      onValueChange={(next) => onChange(next as number)}
      {...props}
      style={
        segmented
          ? ({ ...props.style, "--slider-steps": steps } as React.CSSProperties)
          : props.style
      }
      onPointerDown={(event) => {
        resistance.onPointerDown();
        props.onPointerDown?.(event);
      }}
    >
      {/* The fill. Clipped to the row so its start follows the row's corners; its end is a sharp edge. */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10 overflow-hidden rounded-[calc(var(--radius-lg)-var(--stroke-width))]"
      >
        <span
          className="absolute inset-y-0 start-0 bg-primary/16 transition-[width,opacity] duration-(--duration-overlay) ease-out-quint group-data-dragging/slider:transition-[opacity] motion-reduce:transition-none"
          data-slot="slider-indicator"
          style={{
            opacity: fraction > 0 ? 1 : 0,
            width: `calc(var(--slider-gutter) * 2 + var(--slider-thumb-width) + ${fraction} * (100% - var(--slider-gutter) * 2 - var(--slider-thumb-width)))`,
          }}
        />
      </span>
      {label ? (
        <span
          className="pointer-events-none relative z-10 ps-3 text-foreground/80 transition-colors duration-(--duration-control) group-has-focus-visible/slider:text-foreground pointer-fine:group-hover/slider:text-foreground"
          data-slot="slider-label"
        >
          {label}
        </span>
      ) : null}
      {showValue ? (
        <span
          className="pointer-events-none relative z-10 ms-auto pe-3 text-foreground/80 tabular-nums transition-colors duration-(--duration-control) group-has-focus-visible/slider:text-foreground pointer-fine:group-hover/slider:text-foreground"
          data-slot="slider-value"
        >
          {formatValue(value)}
        </span>
      ) : null}
      {/* The control is the handle's lane, inset by the gutter; the pseudo-element hands presses in the
          gutters back to it so the whole row is the target. */}
      <SliderPrimitive.Control
        className="absolute inset-y-0 inset-x-(--slider-gutter) before:absolute before:inset-y-0 before:-inset-x-(--slider-gutter) before:content-['']"
        data-slot="slider-control"
      >
        <SliderPrimitive.Track
          className="relative size-full translate-x-(--slider-overscroll,0px) transition-[translate] duration-(--duration-overlay) ease-out-quint group-data-dragging/slider:transition-none motion-reduce:transition-none"
          data-slot="slider-track"
        >
          <SliderPrimitive.Thumb
            aria-label={ariaLabel ?? label}
            getAriaValueText={(formatted, current) => formatValue(current ?? Number(formatted))}
            className="h-[calc(100%-var(--slider-gutter)*2)] w-(--slider-thumb-width) rounded-full bg-foreground/30 outline-none transition-[inset-inline-start,background-color] duration-(--duration-overlay) ease-out-quint group-has-focus-visible/slider:bg-foreground group-data-dragging/slider:bg-foreground group-data-dragging/slider:transition-[background-color] motion-reduce:transition-none pointer-fine:group-hover/slider:bg-foreground/50"
            data-slot="slider-thumb"
            index={0}
          />
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { SliderPrimitive };
