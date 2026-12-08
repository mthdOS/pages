"use client";

import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area";
import type React from "react";
import { useLayoutEffect, useRef } from "react";
import { cn } from "../lib/utils";
import { ScrollBar } from "./scroll-bar";

/**
 * Publishes the root's own inner corner radius (outer radius minus its border) as `--scroll-radius`,
 * so the scrollbar thumb follows whatever corner it is inset in. A root with square corners leaves
 * the variable to the surface around it (a dialog sets it for its panel).
 */
function useConcentricScrollRadius(
  ref: React.RefObject<HTMLDivElement | null>,
  className?: unknown,
) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const style = getComputedStyle(root);
    const radius = Number.parseFloat(style.borderTopRightRadius) || 0;
    const border = Number.parseFloat(style.borderRightWidth) || 0;
    if (radius > 0) root.style.setProperty("--scroll-radius", `${Math.max(0, radius - border)}px`);
    else root.style.removeProperty("--scroll-radius");
  }, [ref, className]);
}

export function ScrollArea({
  className,
  children,
  scrollFade = false,
  scrollFadeClassName,
  scrollbarGutter = false,
  scrollbarPlacement = "container",
  ...props
}: ScrollAreaPrimitive.Root.Props & {
  scrollFade?: boolean;
  scrollFadeClassName?: string;
  scrollbarGutter?: boolean;
  /** `viewport` pins the vertical scrollbar to the window edge; see `ScrollBar`. */
  scrollbarPlacement?: "container" | "viewport";
}): React.ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  useConcentricScrollRadius(rootRef, className);
  return (
    <ScrollAreaPrimitive.Root
      className={cn("size-full min-h-0", className)}
      ref={rootRef}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        className={cn(
          "h-full rounded-[inherit] outline-none transition-colors focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background data-has-overflow-y:overscroll-y-contain data-has-overflow-x:overscroll-x-contain",
          scrollFade &&
            (scrollFadeClassName ??
              "data-has-overflow-y:scroll-mask-y-edge-6 data-has-overflow-x:scroll-mask-x-edge-6"),
          scrollbarGutter && "data-has-overflow-y:pe-2.5 data-has-overflow-x:pb-2.5",
        )}
        data-slot="scroll-area-viewport"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar
        className={scrollbarPlacement === "viewport" ? "z-50" : undefined}
        orientation="vertical"
        placement={scrollbarPlacement}
      />
      <ScrollBar orientation="horizontal" />
      <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
    </ScrollAreaPrimitive.Root>
  );
}

export { ScrollAreaPrimitive };
export { ScrollBar } from "./scroll-bar";
