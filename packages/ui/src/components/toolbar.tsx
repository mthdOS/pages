/* oxlint-disable react-doctor/only-export-components */
"use client";

import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { cva, type VariantProps } from "class-variance-authority";
import type React from "react";
import { BaseUiControlScope } from "../lib/toggle";
import { cn } from "../lib/utils";

export const toolbarVariants = cva("relative flex", {
  defaultVariants: {
    variant: "default",
  },
  variants: {
    variant: {
      default:
        "[--radius-lg:calc(var(--radius-xl)-var(--spacing)-var(--stroke-width))] gap-2 rounded-xl border border-transparent shadow-raised bg-raised not-dark:bg-clip-padding p-1 text-card-foreground",
      /** No surface: muted icon actions that sit inside another surface. */
      ghost: "gap-1 text-muted-foreground",
      /** 44px capsule on the opaque muted surface, for chrome over content. */
      pill: "h-11 items-center gap-1 rounded-(--corner-pill) bg-muted-solid p-1 text-muted-foreground",
      /** A raised bar that hovers over content. */
      floating:
        "items-center gap-1 rounded-xl border border-transparent bg-raised px-1.5 py-1 text-muted-foreground shadow-popup",
    },
  },
});

export function Toolbar({
  className,
  variant = "default",
  ...props
}: ToolbarPrimitive.Root.Props & VariantProps<typeof toolbarVariants>): React.ReactElement {
  return (
    <BaseUiControlScope.Provider value={true}>
      <ToolbarPrimitive.Root
        className={cn(toolbarVariants({ variant }), className)}
        data-slot="toolbar"
        data-variant={variant}
        {...props}
      />
    </BaseUiControlScope.Provider>
  );
}

export function ToolbarButton({
  className,
  ...props
}: ToolbarPrimitive.Button.Props): React.ReactElement {
  return (
    <ToolbarPrimitive.Button className={cn(className)} data-slot="toolbar-button" {...props} />
  );
}

export function ToolbarLink({
  className,
  ...props
}: ToolbarPrimitive.Link.Props): React.ReactElement {
  return <ToolbarPrimitive.Link className={cn(className)} data-slot="toolbar-link" {...props} />;
}

export function ToolbarInput({
  className,
  ...props
}: ToolbarPrimitive.Input.Props): React.ReactElement {
  return <ToolbarPrimitive.Input className={cn(className)} data-slot="toolbar-input" {...props} />;
}

export function ToolbarGroup({
  className,
  ...props
}: ToolbarPrimitive.Group.Props): React.ReactElement {
  return (
    <ToolbarPrimitive.Group
      className={cn(
        "flex items-center gap-1 pointer-coarse:gap-2 *:pointer-coarse:after:min-w-auto data-[orientation=vertical]:*:pointer-coarse:after:min-h-auto data-[orientation=vertical]:*:pointer-coarse:after:min-w-(--touch-target-min)",
        className,
      )}
      data-slot="toolbar-group"
      {...props}
    />
  );
}

export function ToolbarSeparator({
  className,
  inset = false,
  ...props
}: ToolbarPrimitive.Separator.Props & {
  /** A softer divider centred between groups instead of spanning the toolbar. */
  inset?: boolean;
}): React.ReactElement {
  return (
    <ToolbarPrimitive.Separator
      className={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:my-0.5 data-[orientation=vertical]:my-1.5 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:not-[[class^='h-']]:not-[[class*='_h-']]:self-stretch",
        inset && "mx-1 self-center bg-border/70 data-[orientation=vertical]:my-0",
        className,
      )}
      data-slot="toolbar-separator"
      {...props}
    />
  );
}

export { ToolbarPrimitive };
