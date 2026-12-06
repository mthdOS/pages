"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type React from "react";
import { createElement, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { defineSwitchElement, SWITCH_TAG } from "../effect/elements";
import { cn } from "../lib/utils";

type SwitchProps = SwitchPrimitive.Root.Props;

function SwitchReact({ className, ...props }: SwitchProps): React.ReactElement {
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
          "pointer-events-none block h-full w-[calc(var(--thumb-size)+var(--thumb-grow,0px))] origin-left pointer-fine:in-[[role=switch]:hover,[data-slot=label]:hover,[data-slot=field-label]:hover]:not-data-disabled:[--thumb-grow:2px] in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:scale-x-110 in-[[role=switch]:active,[data-slot=label]:active,[data-slot=field-label]:active]:not-data-disabled:rounded-[var(--thumb-size)/calc(var(--thumb-size)*1.1)] rounded-(--thumb-size) bg-(--thumb) shadow-control will-change-transform [transition:translate_.15s,border-radius_.15s,scale_.1s_.1s,transform-origin_.15s,width_.15s] motion-reduce:transition-none data-checked:origin-right data-checked:translate-x-[calc(var(--thumb-size)-4px-var(--thumb-grow,0px))]",
        )}
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
}

// The props the Effect element can carry. Any other prop (render, ref, inputRef, data-*, handlers,
// style, Field wiring through context, ...) cannot cross into an Effect view, so the call keeps the
// Base UI implementation instead of dropping it.
const FORWARDED = new Set([
  "id",
  "className",
  "checked",
  "defaultChecked",
  "onCheckedChange",
  "disabled",
  "readOnly",
  "required",
  "name",
  "value",
  "uncheckedValue",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
]);

function canForward(props: SwitchProps): boolean {
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (!FORWARDED.has(key)) return false;
  }
  // A string className only: a state function needs Base UI's state object.
  if (typeof props.className === "function") return false;
  // A second parameter means the caller reads Base UI's event details, which Effect UI doesn't send.
  if (props.onCheckedChange !== undefined && props.onCheckedChange.length > 1) return false;
  return true;
}

const noopSubscribe = () => () => {};

type ToggledEvent = CustomEvent<{ readonly checked: boolean }>;

function SwitchEffect(props: SwitchProps): React.ReactElement {
  const [local, setLocal] = useState(props.defaultChecked ?? false);
  const checked = props.checked ?? local;
  const ref = useRef<HTMLElement>(null);
  const latest = useRef({
    controlled: props.checked !== undefined,
    onCheckedChange: props.onCheckedChange,
  });
  latest.current = {
    controlled: props.checked !== undefined,
    onCheckedChange: props.onCheckedChange,
  };

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const onToggled = (event: Event) => {
      const next = (event as ToggledEvent).detail.checked;
      if (!latest.current.controlled) setLocal(next);
      // The one-argument contract was checked in `canForward`.
      (latest.current.onCheckedChange as ((checked: boolean) => void) | undefined)?.(next);
    };
    element.addEventListener("toggled", onToggled);
    return () => element.removeEventListener("toggled", onToggled);
  }, []);

  // Properties, not attributes: the element writes them into the component's props.
  useEffect(() => {
    const element = ref.current as unknown as Record<string, unknown> | null;
    if (element === null) return;
    element.checked = checked;
    element.disabled = props.disabled;
    element.readOnly = props.readOnly;
    element.required = props.required;
    element.name = props.name;
    element.value = typeof props.value === "string" ? props.value : undefined;
    element.uncheckedValue = props.uncheckedValue;
    element.id = props.id;
    element.className = props.className;
    element.ariaLabel = props["aria-label"];
    element.ariaLabelledby = props["aria-labelledby"];
    element.ariaDescribedby = props["aria-describedby"];
  });

  // `display: contents` keeps the button the layout box, as when Base UI rendered it directly.
  return createElement(SWITCH_TAG, { ref, style: { display: "contents" } });
}

/**
 * Switch. Renders the Effect UI component (`<pages-switch>`) once the page has hydrated and the
 * call only uses props the Effect element can carry; otherwise renders the Base UI implementation
 * (server render, first client render, and any call with `render`, `ref`, `data-*`, ...).
 */
export function Switch(props: SwitchProps): React.ReactElement {
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const forward = hydrated && canForward(props);
  if (forward) defineSwitchElement();
  return forward ? <SwitchEffect {...props} /> : <SwitchReact {...props} />;
}

export { SwitchPrimitive };
