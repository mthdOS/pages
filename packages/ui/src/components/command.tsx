/* oxlint-disable react-doctor/only-export-components */
"use client";

import { Dialog as CommandDialogPrimitive } from "@base-ui/react/dialog";
import { SearchIcon } from "blode-icons-react";
import { Command as CommandPrimitive } from "cmdk";
import type * as React from "react";
import { useSquircle } from "../lib/squircle";
import { cn } from "../lib/utils";

// Concentric to the palette in command.css: 24px radius - 1px border - 8px inset.
export const CommandDialog: typeof CommandDialogPrimitive.Root = CommandDialogPrimitive.Root;

export const CommandDialogPortal: typeof CommandDialogPrimitive.Portal =
  CommandDialogPrimitive.Portal;

export const CommandCreateHandle: typeof CommandDialogPrimitive.createHandle =
  CommandDialogPrimitive.createHandle;

export function CommandDialogTrigger(
  props: CommandDialogPrimitive.Trigger.Props,
): React.ReactElement {
  return <CommandDialogPrimitive.Trigger data-slot="command-dialog-trigger" {...props} />;
}

export function CommandDialogBackdrop({
  className,
  ...props
}: CommandDialogPrimitive.Backdrop.Props): React.ReactElement {
  return (
    <CommandDialogPrimitive.Backdrop
      className={cn("pages-command-overlay", className)}
      data-slot="command-dialog-backdrop"
      {...props}
    />
  );
}

export function CommandDialogViewport({
  className,
  ...props
}: CommandDialogPrimitive.Viewport.Props): React.ReactElement {
  return (
    <CommandDialogPrimitive.Viewport
      className={cn(
        "fixed inset-0 z-(--layer-overlay) flex flex-col items-center px-4 py-[max(--spacing(4),4vh)] sm:py-[10vh]",
        className,
      )}
      data-slot="command-dialog-viewport"
      {...props}
    />
  );
}

export function CommandDialogPopup({
  className,
  ...props
}: CommandDialogPrimitive.Popup.Props): React.ReactElement {
  return (
    <CommandDialogPortal>
      <CommandDialogBackdrop />
      <CommandDialogPrimitive.Popup
        className={cn("pages-command-dialog", className)}
        data-slot="command-dialog-popup"
        {...props}
      />
    </CommandDialogPortal>
  );
}

export function Command({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof CommandPrimitive> & {
  /** `compact` is for plain destinations: 40px rows instead of rows sized for a thumbnail. */
  size?: "default" | "compact";
}): React.ReactElement {
  return (
    <CommandPrimitive
      className={cn("pages-command", size === "compact" && "pages-command-compact", className)}
      data-slot="command"
      {...props}
    />
  );
}

/** The filled squircle field at the top of a palette. `children` sit after the input. */
export function CommandSearch({
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>): React.ReactElement {
  const squircle = useSquircle<HTMLDivElement>(0.6);

  return (
    <div
      className="pages-command-search"
      data-slot="command-search"
      ref={squircle.ref}
      style={squircle.style}
    >
      <SearchIcon aria-hidden className="size-6 shrink-0 text-muted-subtle" />
      <CommandInput {...props} />
      {children}
    </div>
  );
}

export function CommandInput({
  className,
  placeholder = undefined,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>): React.ReactElement {
  return (
    <CommandPrimitive.Input
      className={className}
      data-slot="command-input"
      placeholder={placeholder}
      {...props}
    />
  );
}

export function CommandList({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>): React.ReactElement {
  return (
    <CommandPrimitive.List
      className={cn("min-h-0 overflow-y-auto not-empty:scroll-py-2 not-empty:p-2", className)}
      data-slot="command-list"
      {...props}
    />
  );
}

export function CommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty>): React.ReactElement {
  return <CommandPrimitive.Empty className={className} data-slot="command-empty" {...props} />;
}

export function CommandPanel({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn(
        "relative -mx-px not-has-[+[data-slot=command-footer]]:-mb-px min-h-0 rounded-t-xl not-has-[+[data-slot=command-footer]]:rounded-b-2xl border border-transparent border-b-0 bg-popover bg-clip-padding [clip-path:inset(0_1px)] not-has-[+[data-slot=command-footer]]:[clip-path:inset(0_1px_1px_1px_round_0_0_calc(var(--radius-2xl)-var(--stroke-width))_calc(var(--radius-2xl)-var(--stroke-width)))] **:data-[slot=scroll-area-scrollbar]:mt-2",
        className,
      )}
      {...props}
    />
  );
}

export function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>): React.ReactElement {
  return <CommandPrimitive.Group className={className} data-slot="command-group" {...props} />;
}

export function CommandGroupLabel({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn("pages-command-group-label", className)}
      data-slot="command-group-label"
      {...props}
    />
  );
}

export function CommandLoading({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Loading>): React.ReactElement {
  return <CommandPrimitive.Loading className={className} data-slot="command-loading" {...props} />;
}

export function CommandItem({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>): React.ReactElement {
  return <CommandPrimitive.Item className={className} data-slot="command-item" {...props} />;
}

export function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Separator>): React.ReactElement {
  return (
    <CommandPrimitive.Separator
      className={cn("my-2", className)}
      data-slot="command-separator"
      {...props}
    />
  );
}

export function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<"kbd">): React.ReactElement {
  return (
    <kbd
      className={cn(
        "ms-auto font-medium font-sans text-muted-subtle text-xs tracking-widest",
        className,
      )}
      data-slot="command-shortcut"
      {...props}
    />
  );
}

export function CommandFooter({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div className={cn("pages-command-footer", className)} data-slot="command-footer" {...props} />
  );
}

export { CommandDialogPrimitive, CommandPrimitive };
export { defaultFilter, useCommandState } from "cmdk";
