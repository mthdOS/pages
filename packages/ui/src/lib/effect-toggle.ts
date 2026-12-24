"use client";

import type React from "react";
import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/**
 * True below a Base UI container that wires its controls through React context: `Field` (label
 * association, description, validity, disabled) and `CheckboxGroup` (which decides `checked`).
 * A custom element cannot read React context, so a Switch or Checkbox below one keeps its Base UI
 * implementation. Provided by the `Field` and `CheckboxGroup` wrappers in this package; a bare
 * `FieldPrimitive.Root` or `CheckboxGroupPrimitive` does not set it.
 */
export const BaseUiControlScope = createContext(false);

const noopSubscribe = () => () => {};

type ToggleControlProps = {
  readonly className?: unknown;
  readonly onCheckedChange?: ((checked: boolean, details: never) => void) | undefined;
  readonly required?: boolean | undefined;
};

/**
 * Whether this render can use the Effect element: the page has hydrated, the control is not inside
 * a Base UI `Field` or `CheckboxGroup`, and every defined prop is one the element carries.
 *
 * Also routed to Base UI: a function `className` (needs Base UI's state), an `onCheckedChange` that
 * declares a second parameter (Base UI's event details), and `required` (Base UI's hidden checkbox
 * input blocks form submission while unchecked; Effect UI only sets `aria-required`).
 */
export function useEffectPath(props: ToggleControlProps, forwarded: ReadonlySet<string>): boolean {
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const scoped = useContext(BaseUiControlScope);
  if (!hydrated || scoped) return false;
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (!forwarded.has(key)) return false;
  }
  if (typeof props.className === "function") return false;
  if (props.onCheckedChange !== undefined && props.onCheckedChange.length > 1) return false;
  if (props.required === true) return false;
  return true;
}

// Same rule as the browser's implicit submission (and Base UI's `getDefaultFormSubmitter`): the
// first submit button among the form's controls, including ones associated by `form`.
function defaultSubmitter(form: HTMLFormElement | null): HTMLElement | null {
  if (form === null) return null;
  for (const candidate of form.elements) {
    if (
      (candidate instanceof HTMLButtonElement || candidate instanceof HTMLInputElement) &&
      candidate.type === "submit"
    ) {
      return candidate;
    }
  }
  return null;
}

type ToggledEvent = CustomEvent<{ readonly checked: boolean }>;

export type EffectToggleProps = {
  /** The registered custom element tag. */
  readonly tag: string;
  readonly checked: boolean | undefined;
  readonly defaultChecked: boolean | undefined;
  readonly onCheckedChange: ((checked: boolean) => void) | undefined;
  /** Element properties besides `checked`, written on every render (`undefined` clears one). */
  readonly properties: Readonly<Record<string, unknown>>;
  /** Enter submits the owning form, as on Base UI's Checkbox. Base UI's Switch does not. */
  readonly submitOnEnter: boolean;
};

/**
 * Renders a toggle custom element (`<pages-switch>`, `<pages-checkbox>`) and bridges it to React's
 * controlled/uncontrolled `checked` contract. React props become element properties; the element's
 * `toggled` DOM event becomes `onCheckedChange`.
 */
export function EffectToggle(props: EffectToggleProps): React.ReactElement {
  const [local, setLocal] = useState(props.defaultChecked ?? false);
  const checked = props.checked ?? local;
  const ref = useRef<HTMLElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const onToggled = (event: Event) => {
      const next = (event as ToggledEvent).detail.checked;
      if (latest.current.checked === undefined) setLocal(next);
      latest.current.onCheckedChange?.(next);
    };
    // Base UI keeps the value in a hidden checkbox input, which a native form reset puts back to
    // its initial state. The Effect control's hidden input holds the current value, so an
    // uncontrolled control returns to `defaultChecked` here instead.
    const onReset = (event: Event) => {
      if (latest.current.checked !== undefined) return;
      if (event.target instanceof Node && event.target.contains(element)) {
        setLocal(latest.current.defaultChecked ?? false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!latest.current.submitOnEnter || event.key !== "Enter") return;
      const form = event.target instanceof HTMLButtonElement ? event.target.form : null;
      defaultSubmitter(form)?.click();
    };
    const document = element.ownerDocument;
    element.addEventListener("toggled", onToggled);
    element.addEventListener("keydown", onKeyDown);
    document.addEventListener("reset", onReset);
    return () => {
      element.removeEventListener("toggled", onToggled);
      element.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("reset", onReset);
    };
  }, []);

  // Properties, not attributes: the element writes them into the component's props.
  useEffect(() => {
    const element = ref.current as unknown as Record<string, unknown> | null;
    if (element === null) return;
    element.checked = checked;
    for (const [key, value] of Object.entries(props.properties)) element[key] = value;
  });

  // `display: contents` keeps the button the layout box, as when Base UI rendered it directly.
  return createElement(props.tag, { ref, style: { display: "contents" } });
}
