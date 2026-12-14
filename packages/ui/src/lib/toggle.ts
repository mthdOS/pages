"use client";

import type React from "react";
import {
  createContext,
  createElement,
  Fragment,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import type { ElementEntry } from "../effect/elements";
import { SLOT_ATTRIBUTE } from "./slot";

export { SLOT_ATTRIBUTE };

/**
 * True below a Base UI container that wires its controls through React context: `Field` (label
 * association, description, validity, disabled) and `CheckboxGroup` (which decides `checked`).
 * A custom element cannot read React context, so a Switch or Checkbox below one keeps its Base UI
 * implementation. Provided by the `Field` and `CheckboxGroup` wrappers in this package; a bare
 * `FieldPrimitive.Root` or `CheckboxGroupPrimitive` does not set it.
 */
export const BaseUiControlScope = createContext(false);

const noopSubscribe = () => () => {};

/** Per-primitive specifics of `bridge`. `Props` is the Base UI component's props. */
export type BridgeOptions<Props extends object> = {
  /** The registry entry (`elements.switch`): the tag and its idempotent `define`. */
  readonly element: ElementEntry;
  /** The Base UI implementation: the server render, the first client render, and every fallback. */
  readonly fallback: React.ComponentType<Props>;
  /** Prop names the element can carry. A call with any other defined prop keeps `fallback`. */
  readonly forwarded: ReadonlySet<string>;
  /** Extra rule: return false to keep `fallback` for this call (for example `required`). */
  readonly accepts?: (props: Props) => boolean;
  /** React props to element properties, written on every render (`undefined` clears one). */
  readonly properties: (props: Props) => Readonly<Record<string, unknown>>;
  /**
   * DOM events the element dispatches, mapped to React callbacks. The handler gets the event's
   * `detail` and the latest props.
   */
  readonly events?: Readonly<Record<string, (detail: never, props: Props) => void>>;
  /**
   * Controlled/uncontrolled value the element is driven by. The bridge keeps the uncontrolled value,
   * writes it to `property` every render, updates it on `event`, and resets it on a native form reset.
   */
  readonly value?: {
    /** Controlled prop and element property, such as `checked`. */
    readonly prop: string;
    /** Uncontrolled starting prop, such as `defaultChecked`. */
    readonly defaultProp: string;
    readonly initial: unknown;
    /** DOM event that reports a change, such as `toggled`. */
    readonly event: string;
    /** Reads the new value out of the event's `detail`. */
    readonly read: (detail: never) => unknown;
    /** Prop called with the new value, such as `onCheckedChange`. */
    readonly onChange: string;
  };
  /** Enter submits the owning form, as on Base UI's Checkbox. Base UI's Switch does not. */
  readonly submitOnEnter?: boolean;
  /**
   * React content drawn inside the element's own nodes. Each key names a slot; the Effect view marks
   * the node that holds it with `.attr(SLOT_ATTRIBUTE, name)` (empty, no children of its own), and the
   * bridge portals `slots[name](props)` into that node. The portal keeps React context, so hooks,
   * composition parts and `useContext` inside the content work as on Base UI. The node may come and go
   * (an Effect view that draws it conditionally): the content mounts and unmounts with it. Include the
   * prop the content comes from (usually `children`) in `forwarded`. `render` and `ref` still keep
   * `fallback`.
   */
  readonly slots?: Readonly<Record<string, (props: Props) => React.ReactNode>>;
};

// Names React treats specially on any element; they are written as properties after connecting.
const reserved: ReadonlySet<string> = new Set(["className", "style", "children", "ref", "key"]);
// camelCase ARIA prop names (`ariaLabel`, `ariaInvalid`): React rejects them on an element's props.
const ariaProp = /^aria[A-Z]/;

const noSlots: ReadonlyMap<string, Element> = new Map();

/**
 * Finds the element's slot nodes and follows them as the Effect view adds, replaces and removes
 * them. Only nodes that belong to this element count, so an element nested in slot content cannot
 * claim an outer slot.
 */
function useSlotNodes(
  ref: React.RefObject<HTMLElement | null>,
  names: readonly string[],
): ReadonlyMap<string, Element> {
  const [nodes, setNodes] = useState<ReadonlyMap<string, Element>>(noSlots);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null || names.length === 0) return;
    const scan = () => {
      const next = new Map<string, Element>();
      for (const node of element.querySelectorAll(`[${SLOT_ATTRIBUTE}]`)) {
        const name = node.getAttribute(SLOT_ATTRIBUTE);
        if (name === null || !names.includes(name) || next.has(name)) continue;
        if (node.closest(element.localName) === element) next.set(name, node);
      }
      setNodes((previous) =>
        previous.size === next.size && [...next].every(([k, v]) => previous.get(k) === v)
          ? previous
          : next,
      );
    };
    scan();
    const observer = new MutationObserver(scan);
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
    // `names` is fixed per primitive.
    // oxlint-disable-next-line react/exhaustive-deps
  }, []);
  return nodes;
}

/**
 * Whether this render can use the element: the page has hydrated, the control is not inside a Base UI
 * container (`BaseUiControlScope`), and every defined prop is one the element carries.
 *
 * Also routed to Base UI: a function `className` (needs Base UI's state), and any `on*` callback that
 * declares a second parameter (Base UI's event details, which the element cannot produce).
 */
export function useBridged(
  props: Record<string, unknown>,
  forwarded: ReadonlySet<string>,
): boolean {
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
    if (typeof value === "function" && key.startsWith("on") && value.length > 1) return false;
  }
  return typeof props.className !== "function";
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

type BridgeHostProps<Props extends object> = {
  readonly options: BridgeOptions<Props>;
  readonly props: Props;
};

function BridgeHost<Props extends object>({
  options,
  props,
}: BridgeHostProps<Props>): React.ReactElement {
  const bag = props as Record<string, unknown>;
  const spec = options.value;
  const [local, setLocal] = useState<unknown>(
    spec === undefined ? undefined : (bag[spec.defaultProp] ?? spec.initial),
  );
  const current = spec === undefined ? undefined : (bag[spec.prop] ?? local);
  const ref = useRef<HTMLElement>(null);
  const latest = useRef({ options, props });
  latest.current = { options, props };

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const listeners: Array<[string, EventListener]> = [];
    const listen = (name: string, listener: EventListener) => {
      element.addEventListener(name, listener);
      listeners.push([name, listener]);
    };
    for (const name of Object.keys(options.events ?? {})) {
      listen(name, (event) => {
        const { options: o, props: p } = latest.current;
        o.events?.[name]?.((event as CustomEvent).detail as never, p);
      });
    }
    const document = element.ownerDocument;
    const onReset = (event: Event) => {
      const { options: o, props: p } = latest.current;
      if (o.value === undefined) return;
      // Base UI keeps the value in a hidden input that a native form reset puts back to its initial
      // state. The element's hidden input holds the current value, so an uncontrolled control
      // returns to its default here instead. A controlled one is the owner's to reset.
      if ((p as Record<string, unknown>)[o.value.prop] !== undefined) return;
      if (event.target instanceof Node && event.target.contains(element)) {
        setLocal((p as Record<string, unknown>)[o.value.defaultProp] ?? o.value.initial);
      }
    };
    listen("keydown", (event) => {
      const key = event as KeyboardEvent;
      if (latest.current.options.submitOnEnter !== true || key.key !== "Enter") return;
      const form = key.target instanceof HTMLButtonElement ? key.target.form : null;
      defaultSubmitter(form)?.click();
    });
    if (spec !== undefined) {
      listen(spec.event, (event) => {
        const { options: o, props: p } = latest.current;
        const v = o.value;
        if (v === undefined) return;
        const next = v.read((event as CustomEvent).detail as never);
        if ((p as Record<string, unknown>)[v.prop] === undefined) setLocal(next);
        const handler = (p as Record<string, unknown>)[v.onChange];
        if (typeof handler === "function") handler(next);
      });
    }
    document.addEventListener("reset", onReset);
    return () => {
      for (const [name, listener] of listeners) element.removeEventListener(name, listener);
      document.removeEventListener("reset", onReset);
    };
    // Listeners read the latest options and props from the ref.
    // oxlint-disable-next-line react/exhaustive-deps
  }, []);

  // Properties, not attributes: the element writes them into the component's props.
  useEffect(() => {
    const element = ref.current as unknown as Record<string, unknown> | null;
    if (element === null) return;
    if (spec !== undefined) element[spec.prop] = current;
    for (const [key, value] of Object.entries(options.properties(props))) element[key] = value;
  });

  const slotNames = Object.keys(options.slots ?? {});
  const nodes = useSlotNodes(ref, slotNames);

  // The first values are given to the element as React creates it, before it connects: an Effect
  // component's `init` reads its props once (an avatar's `fallbackDelay`), and the writes below
  // arrive after that. React sets a property when the element has one, so these are properties.
  const [initial] = useState(() => {
    const first: Record<string, unknown> = {};
    if (customElements.get(options.element.tag) === undefined) return first;
    const written = {
      ...(spec === undefined ? {} : { [spec.prop]: current }),
      ...options.properties(props),
    };
    for (const [key, value] of Object.entries(written)) {
      // `ariaLabel` and its kin are the component's prop names, not DOM attributes. React reports them
      // as invalid ARIA attributes when they are given at creation; the effect below writes them.
      if (value !== undefined && !reserved.has(key) && !ariaProp.test(key)) first[key] = value;
    }
    return first;
  });

  // `display: contents` keeps the primitive's own box the layout box, as when Base UI rendered it.
  const host = createElement(options.element.tag, {
    ...initial,
    ref,
    style: { display: "contents" },
  });
  if (slotNames.length === 0) return host;
  return createElement(
    Fragment,
    null,
    host,
    ...slotNames.map((name) => {
      const node = nodes.get(name);
      const content = options.slots?.[name];
      return node === undefined || content === undefined
        ? null
        : createPortal(content(props), node, name);
    }),
  );
}

/**
 * The standard Base UI to Effect UI adapter for one primitive. Returns a component with the Base UI
 * component's props. Server render and the first client render use `fallback` (identical markup, so
 * hydration matches); after hydration, a call whose props are all in `forwarded` (and not inside
 * `BaseUiControlScope`) registers the custom element once and renders it instead. `slots` carries
 * React content into the element (see `BridgeOptions.slots`).
 */
export function bridge<Props extends object>(
  options: BridgeOptions<Props>,
): (props: Props) => React.ReactElement {
  const Fallback = options.fallback;
  return function Bridged(props: Props): React.ReactElement {
    const use =
      useBridged(props as Record<string, unknown>, options.forwarded) &&
      (options.accepts?.(props) ?? true);
    if (use) options.element.define();
    return use
      ? createElement(BridgeHost<Props>, { options, props })
      : createElement(Fallback, props);
  };
}
