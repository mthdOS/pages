"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type React from "react";
import { cn } from "../lib/utils";

export function Switch({ className, ...props }: SwitchPrimitive.Root.Props): React.ReactElement {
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
          "pointer-events-none block h-full w-[calc(var(--thumb-size)+var(--thumb-grow,0px))] origin-left pointer-fine:in-[[role=switch]:hover,[data-slot=label]:hover,[data-slot=field-label]:hover]:not-data-disabled:[--thumb-grow:2px] in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:scale-x-110 in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:rounded-[var(--thumb-size)/calc(var(--thumb-size)*1.1)] rounded-(--thumb-size) bg-(--thumb) shadow-control will-change-transform [transition:translate_.15s,border-radius_.15s,scale_.1s_.1s,transform-origin_.15s,width_.15s] motion-reduce:transition-none data-checked:origin-right data-checked:translate-x-[calc(var(--thumb-size)-4px-var(--thumb-grow,0px))]",
        )}
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
}

export { SwitchPrimitive };
