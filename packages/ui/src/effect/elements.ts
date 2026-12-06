import { BrowserHost } from "@effect/ui/html";
import { Effect, Layer } from "effect";
import { PagesSwitch } from "./switch";

export const SWITCH_TAG = "pages-switch";

// Every key must be listed: only the keys of `props` become element properties.
const switchProps = {
  checked: false,
  disabled: undefined,
  readOnly: undefined,
  required: undefined,
  name: undefined,
  value: undefined,
  uncheckedValue: undefined,
  id: undefined,
  className: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  ariaDescribedby: undefined,
};

/**
 * Registers `<pages-switch>` once per document. Safe to call from every render path:
 * a second call is a no-op. Browser only (needs `customElements`).
 */
export function defineSwitchElement(): void {
  if (customElements.get(SWITCH_TAG) !== undefined) return;
  Effect.runFork(
    Layer.launch(BrowserHost.defineElement(SWITCH_TAG, PagesSwitch, { props: switchProps })),
  );
}
