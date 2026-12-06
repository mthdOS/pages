export type SegmentedControlSize = "default" | "lg" | "sm";

export const segmentedControlItemSizeClassNames: Record<SegmentedControlSize, string> = {
  default:
    "h-[calc(var(--control-md)-2*--spacing(0.5))] px-[calc(--spacing(2.5)-var(--stroke-width))] sm:h-[calc(var(--control-sm)-2*--spacing(0.5))]",
  lg: "h-[calc(var(--control-lg)-2*--spacing(0.5))] px-[calc(--spacing(3)-var(--stroke-width))] sm:h-[calc(var(--control-md)-2*--spacing(0.5))]",
  sm: "h-[calc(var(--control-sm)-2*--spacing(0.5))] px-[calc(--spacing(2)-var(--stroke-width))] sm:h-[calc(var(--control-xs)-2*--spacing(0.5))]",
};

export const segmentedControlItemLayoutClassName =
  "gap-1.5 [&_svg:not([class*='opacity-'])]:opacity-(--opacity-icon) [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg:not([class*='mx-'])]:-mx-0.5 [&_svg]:shrink-0 [&_svg]:[stroke-width:var(--icon-stroke)]";
