/* oxlint-disable react-doctor/only-export-components */
"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { Separator } from "./separator";
import { cn } from "../lib/utils";

export const groupVariants = cva(
  "flex w-fit *:focus-visible:z-1 has-[>[data-slot=group]]:gap-2 *:has-focus-visible:z-1 *:[[data-slot=button]:focus-visible,[data-slot=toggle]:focus-visible]:z-3 dark:pointer-fine:*:[[data-slot=separator]:has(~button:hover):not(:has(~[data-slot=separator]~[data-slot]:hover))]:before:bg-input/64 dark:*:[[data-slot=separator]:has(~[data-slot][data-pressed]):not(:has(~[data-slot=separator]~[data-slot][data-pressed]))]:before:bg-input/64 dark:pointer-fine:*:[button:hover~[data-slot=separator]:not([data-slot]:hover~[data-slot=separator]~[data-slot=separator])]:before:bg-input/64 dark:*:[[data-slot][data-pressed]~[data-slot=separator]:not([data-slot][data-pressed]~[data-slot=separator]~[data-slot=separator])]:before:bg-input/64",
  {
    defaultVariants: {
      orientation: "horizontal",
    },
    variants: {
      orientation: {
        horizontal:
          "*:pointer-coarse:after:min-w-auto *:data-slot:has-[~[data-slot]]:rounded-e-none *:data-slot:has-[~[data-slot]]:border-e-0 *:data-slot:has-[~[data-slot]]:before:rounded-e-none *:[:not([data-slot=separator])+[data-slot]:not([data-slot=separator])]:before:-start-[var(--stroke-width)] *:[[data-slot]~[data-slot]]:rounded-s-none *:[[data-slot=separator]+[data-slot]]:border-s-0 *:[[data-slot]~[data-slot]]:before:rounded-s-none [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-group]]:rounded-e-none [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-group]]:border-e-0 [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-group]]:before:rounded-e-none [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-increment]]:rounded-e-none [&>[data-slot]~[data-slot=number-field]_[data-slot=number-field-group]]:rounded-s-none [&>[data-slot]~[data-slot=number-field]_[data-slot=number-field-group]]:before:rounded-s-none [&>[data-slot]~[data-slot=number-field]_[data-slot=number-field-decrement]]:rounded-s-none [&>[data-slot=separator]+[data-slot=number-field]_[data-slot=number-field-group]]:border-s-0 [&>:not([data-slot=separator])+[data-slot=number-field]_[data-slot=number-field-group]]:before:-start-[var(--stroke-width)] *:[:not([data-slot=separator]):has(+:is(:disabled,[data-disabled]))]:border-e! *:[:not([data-slot=separator])+:is(:disabled,[data-disabled])]:border-s-0! *:[:not([data-slot=separator])+:is(:disabled,[data-disabled])]:before:start-0!",
        vertical:
          "flex-col *:pointer-coarse:after:min-h-auto *:data-slot:has-[~[data-slot]]:rounded-b-none *:data-slot:has-[~[data-slot]]:border-b-0 *:data-slot:not-data-[slot=separator]:has-[~[data-slot]]:before:hidden *:data-slot:has-[~[data-slot]]:before:rounded-b-none *:[:not([data-slot=separator])+[data-slot]:not([data-slot=separator])]:before:-top-[var(--stroke-width)] *:[[data-slot]~[data-slot]]:rounded-t-none *:[[data-slot=separator]+[data-slot]]:border-t-0 *:[[data-slot]~[data-slot]]:before:rounded-t-none [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-group]]:rounded-b-none [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-group]]:border-b-0 [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-group]]:before:rounded-b-none [&>[data-slot=number-field]:has(~[data-slot])_[data-slot=number-field-increment]]:rounded-b-none [&>[data-slot]~[data-slot=number-field]_[data-slot=number-field-group]]:rounded-t-none [&>[data-slot]~[data-slot=number-field]_[data-slot=number-field-group]]:before:rounded-t-none [&>[data-slot]~[data-slot=number-field]_[data-slot=number-field-decrement]]:rounded-t-none [&>[data-slot=separator]+[data-slot=number-field]_[data-slot=number-field-group]]:border-t-0 [&>:not([data-slot=separator])+[data-slot=number-field]_[data-slot=number-field-group]]:before:-top-[var(--stroke-width)] *:[:not([data-slot=separator]):has(+:is(:disabled,[data-disabled]))]:border-b! *:[:not([data-slot=separator])+:is(:disabled,[data-disabled])]:border-t-0! *:[:not([data-slot=separator])+:is(:disabled,[data-disabled])]:before:top-0! dark:*:last:before:hidden dark:*:first:before:block",
      },
    },
  },
);

export function Group({
  className,
  orientation,
  children,
  ...props
}: {
  className?: string;
  orientation?: VariantProps<typeof groupVariants>["orientation"];
  children: React.ReactNode;
} & React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn(groupVariants({ orientation }), className)}
      data-orientation={orientation}
      data-slot="group"
      // oxlint-disable-next-line react-doctor/prefer-tag-over-role -- role="group" on div is correct ARIA; <address> is semantically contact info, not a grouping widget
      role="group"
      {...props}
    >
      {children}
    </div>
  );
}

export function GroupText({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">): React.ReactElement {
  const defaultProps = {
    className: cn(
      "relative inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-input bg-background not-dark:bg-clip-padding px-[calc(--spacing(3)-var(--stroke-width))] text-base text-muted-foreground shadow-xs/5 dark:before:shadow-(--shadow-edge-highlight) outline-none transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-var(--stroke-width))] before:shadow-[0_1px_--theme(--color-black/6%)] sm:text-sm dark:bg-input/32 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:-mx-0.5 [&_svg]:shrink-0",
      className,
    ),
    "data-slot": "group-text",
  };
  return useRender({
    defaultTagName: "div",
    props: mergeProps(defaultProps, props),
    render,
  });
}

export function GroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: {
  className?: string;
} & React.ComponentProps<typeof Separator>): React.ReactElement {
  return (
    <Separator
      className={cn(
        "pointer-events-none relative z-2 bg-input before:absolute before:inset-0 ltr:has-[+[data-slot=input-control]:focus-within,+[data-slot=input-group]:focus-within,+[data-slot=select-trigger]:focus-visible+*,+[data-slot=number-field]:focus-within]:translate-x-px rtl:has-[+[data-slot=input-control]:focus-within,+[data-slot=input-group]:focus-within,+[data-slot=select-trigger]:focus-visible+*,+[data-slot=number-field]:focus-within]:-translate-x-px has-[+[data-slot=input-control]:focus-within,+[data-slot=input-group]:focus-within,+[data-slot=select-trigger]:focus-visible+*,+[data-slot=number-field]:focus-within]:bg-ring dark:before:bg-input/32 [[data-slot=input-control]:focus-within+&,[data-slot=input-group]:focus-within+&,[data-slot=select-trigger]:focus-visible+*+&,[data-slot=number-field]:focus-within+&,[data-slot=number-field]:focus-within+input+&]:bg-ring ltr:[[data-slot=input-control]:focus-within+&,[data-slot=input-group]:focus-within+&,[data-slot=select-trigger]:focus-visible+*+&,[data-slot=number-field]:focus-within+input+&]:-translate-x-px rtl:[[data-slot=input-control]:focus-within+&,[data-slot=input-group]:focus-within+&,[data-slot=select-trigger]:focus-visible+*+&,[data-slot=number-field]:focus-within+input+&]:translate-x-px",
        className,
      )}
      orientation={orientation}
      {...props}
    />
  );
}
