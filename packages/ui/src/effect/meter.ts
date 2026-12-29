import { Html, BrowserHost } from "effect/ui/html";
import { Meter } from "effect/ui/kit/Meter";
import { Effect, Layer, Schema } from "effect";
import type { ClassValue } from "clsx";
import { cn } from "../lib/utils";
import type { ElementEntry } from "./elements";

// Shared with components/meter.tsx so both paths carry identical classes.
const ROOT = "flex w-full flex-col gap-2";
const TRACK = "block h-2 w-full overflow-hidden rounded-(--corner-full) bg-input";
const INDICATOR =
  "rounded-(--corner-full) bg-primary transition-[width] duration-(--duration-layer-exit)";

export const rootClass = (className?: ClassValue): string => cn(ROOT, className);
export const trackClass = (className?: ClassValue): string => cn(TRACK, className);
export const indicatorClass = (className?: ClassValue): string => cn(INDICATOR, className);

export const PagesMeter = Html.component({
  name: "PagesMeter",
  props: Schema.Struct({
    value: Schema.Number,
    min: Schema.optional(Schema.Number),
    max: Schema.optional(Schema.Number),
    className: Schema.optional(Schema.String),
    ariaLabel: Schema.optional(Schema.String),
  }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) => {
    const props = h.props;
    return Meter(h, {
      props: { value: props.value, min: props.min, max: props.max },
      view: (meter) =>
        meter
          .root(
            h.div.class(rootClass(props.className)).attrs({
              "aria-label": props.ariaLabel,
            }),
          )
          .children(
            meter
              .track(h.div.class(trackClass()).attr("data-slot", "meter-track"))
              .children(
                meter.indicator(h.div.class(indicatorClass()).attr("data-slot", "meter-indicator")),
              ),
          ),
    });
  },
});

/** The registry entry for `<pages-meter>`. */
export const meterElement: ElementEntry = {
  tag: "pages-meter",
  define: () => {
    if (customElements.get("pages-meter") !== undefined) return;
    Effect.runFork(
      Layer.launch(
        BrowserHost.defineElement("pages-meter", PagesMeter, {
          props: {
            value: 0,
            min: undefined,
            max: undefined,
            className: undefined,
            ariaLabel: undefined,
          },
        }) as never,
      ),
    );
  },
};
