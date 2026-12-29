"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import type { ReactNode } from "react";
import type React from "react";
import { cn } from "../lib/utils";
import { Field, FieldItem, FieldLabel } from "./field";

export function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props): React.ReactElement {
  return (
    <RadioGroupPrimitive
      className={cn("flex flex-col gap-3", className)}
      data-slot="radio-group"
      {...props}
    />
  );
}

export function Radio({ className, ...props }: RadioPrimitive.Root.Props): React.ReactElement {
  return (
    <RadioPrimitive.Root
      className={cn(
        "relative inline-flex size-4.5 shrink-0 items-center justify-center rounded-(--corner-full) border border-transparent shadow-raised bg-raised not-dark:bg-clip-padding outline-none transition-colors pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-(--touch-target-min) pointer-coarse:after:min-w-(--touch-target-min) focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background aria-invalid:border-destructive/36 focus-visible:aria-invalid:border-destructive/64 focus-visible:aria-invalid:ring-destructive/16 data-disabled:cursor-not-allowed data-disabled:opacity-(--opacity-disabled) sm:size-4 dark:not-data-checked:bg-input/32 dark:aria-invalid:ring-destructive/24",
        className,
      )}
      data-slot="radio"
      {...props}
    >
      <RadioPrimitive.Indicator
        className="absolute -inset-px flex size-4.5 items-center justify-center rounded-(--corner-full) before:size-2 before:rounded-(--corner-full) before:bg-primary-foreground data-unchecked:hidden data-checked:bg-primary sm:size-4 sm:before:size-1.5"
        data-slot="radio-indicator"
      />
    </RadioPrimitive.Root>
  );
}

export { RadioGroupPrimitive, RadioPrimitive, Radio as RadioGroupItem };

export type PreviewRadioItem<T extends string> = {
  label: string;
  /** A small picture of the option (an 88 by 70 SVG fits the frame). */
  preview: ReactNode;
  value: T;
};

/**
 * A radio group whose options are drawn: each shows a preview in a rounded frame with its label
 * below, and the chosen one gets a ring. Unchosen previews sit back at 80% opacity.
 */
export function PreviewRadioGroup<T extends string>({
  "aria-label": ariaLabel,
  className,
  items,
  onValueChange,
  value,
}: {
  "aria-label"?: string;
  className?: string;
  items: readonly PreviewRadioItem<T>[];
  onValueChange: (value: T) => void;
  value: T;
}) {
  return (
    <Field name={ariaLabel}>
      <RadioGroup
        aria-label={ariaLabel}
        className={cn("flex-row gap-4", className)}
        value={value}
        onValueChange={(next) => {
          const item = items.find((candidate) => candidate.value === next);
          if (item) {
            onValueChange(item.value);
          }
        }}
      >
        {items.map((item) => (
          <FieldItem key={item.value}>
            <FieldLabel className="cursor-pointer flex-col">
              <Radio className="peer absolute sr-only" value={item.value} />
              <span className="relative block h-17.5 w-22 overflow-hidden rounded-lg transition-shadow peer-data-disabled:cursor-not-allowed peer-data-disabled:opacity-(--opacity-disabled) peer-data-checked:ring-(length:--focus-ring-width) peer-data-checked:ring-primary/48 peer-data-checked:ring-offset-(length:--focus-ring-offset) peer-data-checked:ring-offset-background peer-focus-visible:ring-(length:--focus-ring-width) peer-focus-visible:ring-ring peer-focus-visible:peer-data-checked:ring-ring peer-focus-visible:ring-offset-(length:--focus-ring-offset) peer-focus-visible:ring-offset-background not-peer-data-checked:opacity-80">
                {item.preview}
              </span>
              <span className="text-sm not-peer-data-checked:text-muted-foreground/70">
                {item.label}
              </span>
            </FieldLabel>
          </FieldItem>
        ))}
      </RadioGroup>
    </Field>
  );
}
