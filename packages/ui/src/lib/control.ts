import { cva } from "class-variance-authority";
import type { ClassValue } from "clsx";
import { cn } from "./utils";

/**
 * The control surface shared by Input, Textarea, Select, Combobox, Autocomplete, NumberField,
 * OTPField and InputGroup: a tinted fill with no visible outline. The 1px border stays, transparent,
 * so every `calc(... - var(--stroke-width))` inset and control height keeps its geometry (and
 * forced-colors mode still paints a border). Focus is a fill step (`--field` to `--field-focus`),
 * invalid a destructive-tinted fill, disabled the opacity token. `state` names where the focus,
 * invalid and disabled signals come from:
 * - `self`: the surface is the focusable element (select trigger, OTP cell)
 * - `child`: a descendant is (Input, Textarea)
 * - `within`: focus is anywhere inside (chips, number field)
 * - `group`: a nested input or textarea is (InputGroup)
 * Layout (height, padding, flex) stays with the component.
 */
export const controlVariants = cva(
  "relative inline-flex w-full rounded-lg border border-(--field-edge) bg-field text-base text-foreground transition-[background-color] duration-(--duration-control) ease-out-quint motion-reduce:transition-none sm:text-sm",
  {
    defaultVariants: { state: "child" },
    variants: {
      state: {
        child:
          "has-focus-visible:bg-field-focus has-aria-invalid:bg-destructive/8 has-focus-visible:has-aria-invalid:bg-destructive/12 has-disabled:opacity-(--opacity-disabled)",
        group:
          "has-[input:focus-visible,textarea:focus-visible]:bg-field-focus has-[input[aria-invalid],textarea[aria-invalid]]:bg-destructive/8 has-[input:focus-visible,textarea:focus-visible]:has-[input[aria-invalid],textarea[aria-invalid]]:bg-destructive/12 has-[input:disabled,textarea:disabled]:opacity-(--opacity-disabled)",
        self: "focus-visible:bg-field-focus aria-invalid:bg-destructive/8 focus-visible:aria-invalid:bg-destructive/12 data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
        within:
          "focus-within:bg-field-focus has-aria-invalid:bg-destructive/8 focus-within:has-aria-invalid:bg-destructive/12 has-disabled:pointer-events-none has-disabled:opacity-(--opacity-disabled) data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      },
    },
  },
);

export type InputSize = "sm" | "default" | "lg" | number;

/**
 * The classes of Input's native `<input>`. Shared by the React component and the Effect element so
 * both paths look identical.
 */
export function inputClass(size: InputSize = "default", type?: string): string {
  return cn(
    "h-[calc(var(--control-md)-2*var(--stroke-width))] w-full min-w-0 rounded-[inherit] px-[calc(--spacing(3)-var(--stroke-width))] leading-[calc(var(--control-md)-2*var(--stroke-width))] outline-none [transition:background-color_5000000s_ease-in-out_0s] placeholder:text-muted-subtle sm:h-[calc(var(--control-sm)-2*var(--stroke-width))] sm:leading-[calc(var(--control-sm)-2*var(--stroke-width))]",
    size === "sm" &&
      "h-[calc(var(--control-sm)-2*var(--stroke-width))] px-[calc(--spacing(2.5)-var(--stroke-width))] leading-[calc(var(--control-sm)-2*var(--stroke-width))] sm:h-[calc(var(--control-xs)-2*var(--stroke-width))] sm:leading-[calc(var(--control-xs)-2*var(--stroke-width))]",
    size === "lg" &&
      "h-[calc(var(--control-lg)-2*var(--stroke-width))] leading-[calc(var(--control-lg)-2*var(--stroke-width))] sm:h-[calc(var(--control-md)-2*var(--stroke-width))] sm:leading-[calc(var(--control-md)-2*var(--stroke-width))]",
    type === "search" &&
      "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none [&::-webkit-search-results-decoration]:appearance-none",
    type === "file" &&
      "text-muted-foreground file:me-3 file:bg-transparent file:font-medium file:text-foreground file:text-sm",
  );
}

/** The span around the input: the control surface unless `unstyled`, plus the caller's classes. */
export function inputControlClass(unstyled: boolean, className?: ClassValue): string | undefined {
  return cn(!unstyled && controlVariants({ state: "child" }), className) || undefined;
}
