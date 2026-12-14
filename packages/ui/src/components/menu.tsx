/* oxlint-disable react-doctor/only-export-components */
"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { ChevronRightIcon } from "blode-icons-react";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../lib/utils";
import { popupSurface } from "./popover";
import { ScrollAreaPrimitive, ScrollBar } from "./scroll-area";

export const MenuCreateHandle: typeof MenuPrimitive.createHandle = MenuPrimitive.createHandle;

export const Menu: typeof MenuPrimitive.Root = MenuPrimitive.Root;

export const MenuPortal: typeof MenuPrimitive.Portal = MenuPrimitive.Portal;

export function MenuTrigger({
  className,
  children,
  ...props
}: MenuPrimitive.Trigger.Props): React.ReactElement {
  return (
    <MenuPrimitive.Trigger className={className} data-slot="menu-trigger" {...props}>
      {children}
    </MenuPrimitive.Trigger>
  );
}

/**
 * Menu geometry lives in CSS variables on the popup so items stay concentric:
 * popup radius = item radius + padding (4px) + border (1px).
 */
/** Row of every menu, listbox and combobox item: height, radius, highlight, disabled and icon sizing. */
export const menuItemRow =
  "min-h-[var(--menu-item-height,--spacing(8))] cursor-default select-none items-center gap-2 rounded-[var(--menu-item-radius,var(--popup-item-radius))] text-base outline-none data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled) data-highlighted:bg-accent data-highlighted:text-accent-foreground sm:min-h-[var(--menu-item-height,--spacing(7))] [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0";

/** An item with a leading indicator column (checkbox, radio, select and combobox options). */
export const menuItemOption = `${menuItemRow} grid in-data-[side=none]:min-w-[calc(var(--anchor-width)+1.25rem)] py-1 ps-2 pe-4`;

export const menuPopupVariants = cva("", {
  defaultVariants: {
    shape: "default",
    size: "default",
  },
  variants: {
    shape: {
      default: "[--menu-item-radius:var(--popup-item-radius)] [--menu-radius:var(--radius-lg)]",
      /** Fully rounded items, with the popup radius derived from the item height. */
      pill: "[--menu-item-radius:min(calc(var(--menu-item-height)/2),var(--corner-pill))] [--menu-radius:calc(var(--menu-item-radius)+(--spacing(1)+1px)*sign(var(--menu-item-radius)))]",
    },
    size: {
      /** 32px items, 28px from `sm`, and 44px on a coarse pointer at any width. */
      default:
        "[--menu-item-height:--spacing(8)] sm:[--menu-item-height:--spacing(7)] pointer-coarse:[--menu-item-height:--spacing(11)] pointer-coarse:sm:[--menu-item-height:--spacing(11)]",
      /** 36px items with 16px text at every breakpoint, 44px on a coarse pointer. */
      lg: "[--menu-item-height:--spacing(9)] pointer-coarse:[--menu-item-height:--spacing(11)]",
    },
  },
});

export interface MenuPopupProps extends MenuPrimitive.Popup.Props {
  align?: MenuPrimitive.Positioner.Props["align"];
  sideOffset?: MenuPrimitive.Positioner.Props["sideOffset"];
  alignOffset?: MenuPrimitive.Positioner.Props["alignOffset"];
  side?: MenuPrimitive.Positioner.Props["side"];
  anchor?: MenuPrimitive.Positioner.Props["anchor"];
  contentClassName?: string;
  shape?: VariantProps<typeof menuPopupVariants>["shape"];
  size?: VariantProps<typeof menuPopupVariants>["size"];
  /** Cap the visible rows and scroll the rest; the popup clips to its rounded corners. */
  maxVisibleItems?: number;
}

export function MenuPopup({
  children,
  className,
  contentClassName,
  sideOffset = 4,
  align = "center",
  alignOffset,
  side = "bottom",
  anchor,
  shape = "default",
  size = "default",
  maxVisibleItems,
  ...props
}: MenuPopupProps): React.ReactElement {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className="z-50"
        data-slot="menu-positioner"
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          className={cn(
            popupSurface,
            "relative flex not-[class*='w-']:min-w-32 origin-(--transform-origin) rounded-(--menu-radius) border outline-none transition-[scale,opacity] duration-(--duration-overlay) ease-out-quint data-ending-style:duration-(--duration-control) data-ending-style:scale-96 data-starting-style:scale-96 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none focus:outline-none",
            menuPopupVariants({ shape, size }),
            // A scrolling popup is concentric to its scrollbar: thumb radius (4px) plus the gap from
            // the popup's outer edge to the thumb (1px border + 3px track padding). Items (and so
            // the highlighted and checked states) stay concentric to that radius: radius − 4px
            // padding − 1px border.
            maxVisibleItems !== undefined &&
              "overflow-hidden [--menu-item-radius:calc(var(--menu-radius)-5px)] [--menu-radius:--spacing(2)]",
            className,
          )}
          data-menu-shape={shape}
          data-menu-size={size}
          data-slot="menu-popup"
          {...props}
        >
          <ScrollAreaPrimitive.Root
            className={cn(
              "relative max-h-(--available-height) min-h-0 w-full",
              maxVisibleItems !== undefined &&
                "max-h-[min(calc(var(--menu-item-height)*var(--menu-max-items)+--spacing(2)+1px),var(--available-height))]",
              contentClassName,
            )}
            data-slot="menu-popup-content"
            style={
              maxVisibleItems === undefined
                ? undefined
                : ({ "--menu-max-items": maxVisibleItems } as React.CSSProperties)
            }
          >
            <ScrollAreaPrimitive.Viewport
              className="max-h-[inherit] rounded-[inherit] outline-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden data-has-overflow-y:overscroll-y-contain"
              data-slot="scroll-area-viewport"
            >
              <div className="w-full p-1">{children}</div>
            </ScrollAreaPrimitive.Viewport>
            <ScrollBar
              className="absolute inset-y-0 end-0 z-10 m-0"
              orientation="vertical"
              track="none"
            />
            <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
          </ScrollAreaPrimitive.Root>
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export function MenuGroup(props: MenuPrimitive.Group.Props): React.ReactElement {
  return <MenuPrimitive.Group data-slot="menu-group" {...props} />;
}

export function MenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean;
  variant?: "default" | "destructive";
}): React.ReactElement {
  return (
    <MenuPrimitive.Item
      className={cn(
        menuItemRow,
        "flex px-2 py-1 text-foreground in-data-[menu-size=lg]:px-3 in-data-[menu-size=lg]:font-medium data-inset:ps-8 data-[variant=destructive]:text-destructive-foreground in-data-[menu-size=default]:sm:text-sm [&>svg:not([class*='opacity-'])]:opacity-(--opacity-icon) [&>svg]:-mx-0.5 [&>svg]:[stroke-width:var(--icon-stroke)]",
        className,
      )}
      data-inset={inset}
      data-slot="menu-item"
      data-variant={variant}
      {...props}
    />
  );
}

export function MenuCheckboxItem({
  className,
  children,
  checked,
  variant = "default",
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  variant?: "default" | "switch";
}): React.ReactElement {
  return (
    <MenuPrimitive.CheckboxItem
      checked={checked}
      className={cn(
        menuItemOption,
        "text-foreground in-data-[menu-size=default]:sm:text-sm",
        variant === "switch" ? "grid-cols-[1fr_auto] gap-4 pe-1.5" : "grid-cols-[.75rem_1fr] pe-4",
        className,
      )}
      data-slot="menu-checkbox-item"
      {...props}
    >
      {variant === "switch" ? (
        <>
          <span className="col-start-1">{children}</span>
          <MenuPrimitive.CheckboxItemIndicator
            className="inline-flex h-[calc(var(--thumb-size)+2px)] w-[calc(var(--thumb-size)*2-2px)] shrink-0 items-center rounded-(--corner-full) p-px outline-none transition-colors duration-(--duration-control) [--thumb-size:--spacing(4)] focus-visible:ring-(length:--focus-ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--focus-ring-offset) focus-visible:ring-offset-background data-checked:bg-primary data-unchecked:bg-input data-disabled:opacity-(--opacity-disabled) sm:[--thumb-size:--spacing(3)]"
            keepMounted
          >
            <span className="pointer-events-none block aspect-square h-full in-[[data-slot=menu-checkbox-item][data-checked]]:origin-[var(--thumb-size)_50%] origin-left in-[[data-slot=menu-checkbox-item][data-checked]]:translate-x-[calc(var(--thumb-size)-4px)] in-[[data-slot=menu-checkbox-item]:active]:not-data-disabled:scale-x-110 in-[[data-slot=menu-checkbox-item]:active]:rounded-[min(var(--thumb-size),var(--corner-full))/min(calc(var(--thumb-size)*1.10),var(--corner-full))] rounded-[min(var(--thumb-size),var(--corner-full))] bg-(--thumb) [transition:translate_var(--duration-control),border-radius_var(--duration-control),scale_.1s_.1s,transform-origin_var(--duration-control)]" />
          </MenuPrimitive.CheckboxItemIndicator>
        </>
      ) : (
        <>
          <MenuPrimitive.CheckboxItemIndicator className="col-start-1 -ms-0.5">
            <svg
              aria-hidden="true"
              fill="none"
              height="24"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M5.252 12.7 10.2 18.63 18.748 5.37" />
            </svg>
          </MenuPrimitive.CheckboxItemIndicator>
          <span className="col-start-2">{children}</span>
        </>
      )}
    </MenuPrimitive.CheckboxItem>
  );
}

export function MenuRadioGroup(props: MenuPrimitive.RadioGroup.Props): React.ReactElement {
  return <MenuPrimitive.RadioGroup data-slot="menu-radio-group" {...props} />;
}

export interface MenuRadioItemProps extends MenuPrimitive.RadioItem.Props {
  /**
   * `check` draws a leading check mark; `none` drops it so the checked item is styled through
   * `data-checked` instead, e.g. as a raised segment.
   */
  indicator?: "check" | "none";
}

export function MenuRadioItem({
  className,
  children,
  indicator = "check",
  ...props
}: MenuRadioItemProps): React.ReactElement {
  if (indicator === "none") {
    return (
      <MenuPrimitive.RadioItem
        className={cn(
          menuItemRow,
          "flex px-2 py-1 text-foreground in-data-[menu-size=default]:sm:text-sm in-data-[menu-size=lg]:px-3 in-data-[menu-size=lg]:font-medium",
          className,
        )}
        data-indicator="none"
        data-slot="menu-radio-item"
        {...props}
      >
        {children}
      </MenuPrimitive.RadioItem>
    );
  }

  return (
    <MenuPrimitive.RadioItem
      className={cn(
        menuItemOption,
        "grid-cols-[.75rem_1fr] text-foreground in-data-[menu-size=default]:sm:text-sm in-data-[menu-size=lg]:font-medium",
        className,
      )}
      data-slot="menu-radio-item"
      {...props}
    >
      <MenuPrimitive.RadioItemIndicator className="col-start-1 -ms-0.5">
        <svg
          aria-hidden="true"
          fill="none"
          height="24"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          width="24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M5.252 12.7 10.2 18.63 18.748 5.37" />
        </svg>
      </MenuPrimitive.RadioItemIndicator>
      <span className="col-start-2">{children}</span>
    </MenuPrimitive.RadioItem>
  );
}

export function MenuGroupLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean;
}): React.ReactElement {
  return (
    <MenuPrimitive.GroupLabel
      className={cn(
        "px-2 py-1.5 font-medium text-muted-foreground text-xs data-inset:ps-9 sm:data-inset:ps-8",
        className,
      )}
      data-inset={inset}
      data-slot="menu-label"
      {...props}
    />
  );
}

export function MenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props): React.ReactElement {
  return (
    <MenuPrimitive.Separator
      className={cn("mx-2 my-1 h-px bg-border", className)}
      data-slot="menu-separator"
      {...props}
    />
  );
}

export function MenuShortcut({
  className,
  ...props
}: React.ComponentProps<"kbd">): React.ReactElement {
  return (
    <kbd
      className={cn(
        "ms-auto font-medium font-sans text-muted-subtle text-xs tracking-widest",
        className,
      )}
      data-slot="menu-shortcut"
      {...props}
    />
  );
}

export function MenuSub(props: MenuPrimitive.SubmenuRoot.Props): React.ReactElement {
  return <MenuPrimitive.SubmenuRoot data-slot="menu-sub" {...props} />;
}

export function MenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean;
}): React.ReactElement {
  return (
    <MenuPrimitive.SubmenuTrigger
      className={cn(
        menuItemRow,
        "flex px-2 py-1 text-foreground data-popup-open:bg-accent data-inset:ps-8 data-popup-open:text-accent-foreground in-data-[menu-size=default]:sm:text-sm [&>svg:not(:last-child)]:-mx-0.5 [&_svg]:[stroke-width:var(--icon-stroke)]",
        className,
      )}
      data-inset={inset}
      data-slot="menu-sub-trigger"
      {...props}
    >
      {children}
      <ChevronRightIcon className="ms-auto -me-0.5 opacity-(--opacity-icon)" />
    </MenuPrimitive.SubmenuTrigger>
  );
}

export function MenuSubPopup({
  className,
  sideOffset = 0,
  alignOffset,
  align = "start",
  ...props
}: MenuPrimitive.Popup.Props & {
  align?: MenuPrimitive.Positioner.Props["align"];
  sideOffset?: MenuPrimitive.Positioner.Props["sideOffset"];
  alignOffset?: MenuPrimitive.Positioner.Props["alignOffset"];
}): React.ReactElement {
  const defaultAlignOffset = align !== "center" ? -5 : undefined;

  return (
    <MenuPopup
      align={align}
      alignOffset={alignOffset ?? defaultAlignOffset}
      className={className}
      data-slot="menu-sub-content"
      side="inline-end"
      sideOffset={sideOffset}
      {...props}
    />
  );
}

export { MenuPrimitive };
