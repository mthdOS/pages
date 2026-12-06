"use client";

import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";
import { cn } from "../lib/utils";

export type InputProps = Omit<
  InputPrimitive.Props & React.RefAttributes<HTMLInputElement>,
  "size"
> & {
  size?: "sm" | "default" | "lg" | number;
  unstyled?: boolean;
  nativeInput?: boolean;
};

export function Input({
  className,
  size = "default",
  unstyled = false,
  nativeInput = false,
  ...props
}: InputProps): React.ReactElement {
  const nativeProps = props as React.ComponentProps<"input">;
  const inputClassName = cn(
    "h-[calc(var(--control-md)-2*var(--stroke-width))] w-full min-w-0 rounded-[inherit] px-[calc(--spacing(3)-var(--stroke-width))] leading-[calc(var(--control-md)-2*var(--stroke-width))] outline-none [transition:background-color_5000000s_ease-in-out_0s] placeholder:text-muted-subtle sm:h-[calc(var(--control-sm)-2*var(--stroke-width))] sm:leading-[calc(var(--control-sm)-2*var(--stroke-width))]",
    size === "sm" &&
      "h-[calc(var(--control-sm)-2*var(--stroke-width))] px-[calc(--spacing(2.5)-var(--stroke-width))] leading-[calc(var(--control-sm)-2*var(--stroke-width))] sm:h-[calc(var(--control-xs)-2*var(--stroke-width))] sm:leading-[calc(var(--control-xs)-2*var(--stroke-width))]",
    size === "lg" &&
      "h-[calc(var(--control-lg)-2*var(--stroke-width))] leading-[calc(var(--control-lg)-2*var(--stroke-width))] sm:h-[calc(var(--control-md)-2*var(--stroke-width))] sm:leading-[calc(var(--control-md)-2*var(--stroke-width))]",
    props.type === "search" &&
      "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none [&::-webkit-search-results-decoration]:appearance-none",
    props.type === "file" &&
      "text-muted-foreground file:me-3 file:bg-transparent file:font-medium file:text-foreground file:text-sm",
  );

  return (
    <span
      className={
        cn(
          !unstyled &&
            "relative inline-flex w-full rounded-lg border border-transparent bg-(--field-fill) text-base text-foreground ring-ring/24 transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-var(--stroke-width))] has-focus-visible:has-aria-invalid:border-destructive/64 has-focus-visible:has-aria-invalid:ring-destructive/16 has-aria-invalid:border-destructive/36 has-focus-visible:border-ring has-autofill:bg-foreground/4 has-disabled:opacity-(--opacity-disabled) has-[:disabled,:focus-visible,[aria-invalid]]:shadow-none has-focus-visible:ring-(length:--field-ring-width) sm:text-sm dark:has-autofill:bg-foreground/8 dark:has-aria-invalid:ring-destructive/24",
          className,
        ) || undefined
      }
      data-size={size}
      data-slot="input-control"
    >
      {nativeInput ? (
        <input
          className={inputClassName}
          data-slot="input"
          size={typeof size === "number" ? size : undefined}
          {...nativeProps}
        />
      ) : (
        <InputPrimitive
          className={inputClassName}
          data-slot="input"
          size={typeof size === "number" ? size : undefined}
          {...props}
        />
      )}
    </span>
  );
}

export { InputPrimitive };
