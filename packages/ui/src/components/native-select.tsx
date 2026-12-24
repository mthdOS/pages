import type { ComponentProps } from "react";
import { ChevronDownIcon } from "../icons/blode";
import { cn } from "../lib/utils";

type NativeSelectProps = Omit<ComponentProps<"select">, "multiple" | "size"> & {
  size?: "default" | "xl";
};

export function NativeSelect({ className, size = "default", ...props }: NativeSelectProps) {
  return (
    <span className={cn("relative inline-flex min-w-0", className)}>
      <select
        {...props}
        data-slot="native-select"
        className={cn(
          "w-full min-w-0 appearance-none truncate rounded-lg border border-(--field-edge) bg-field ps-[calc(--spacing(3)-var(--stroke-width))] pe-8 text-base text-foreground outline-none transition-[background-color] duration-(--duration-control) ease-out-quint focus-visible:bg-field-focus aria-invalid:bg-destructive/8 aria-invalid:focus-visible:bg-destructive/12 disabled:pointer-events-none disabled:opacity-(--opacity-disabled) motion-reduce:transition-none sm:text-sm forced-colors:appearance-auto forced-colors:pe-3 forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid",
          size === "xl" ? "h-(--control-xl)" : "h-(--control-md) sm:h-(--control-sm)",
        )}
      />
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute end-2 top-1/2 size-4.5 -translate-y-1/2 sm:size-4 text-muted-foreground forced-colors:hidden [&_path]:[stroke-width:var(--icon-stroke)]"
      />
    </span>
  );
}
