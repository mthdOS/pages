import { Html, BrowserHost } from "effect/ui/html";
import { Progress } from "effect/ui/kit/Progress";
import { Effect, Layer, Schema } from "effect";
import type { ClassValue } from "clsx";
import { cn } from "../lib/utils";
import type { ElementEntry } from "./elements";

// Shared with components/progress.tsx so both paths carry identical classes.
const ROOT = "flex w-full flex-col gap-2";
const TRACK = "block h-1.5 w-full overflow-hidden rounded-(--corner-full) bg-input";
const INDICATOR = "bg-primary transition-[width] duration-(--duration-layer-exit)";

export const rootClass = (className?: ClassValue): string => cn(ROOT, className);
export const trackClass = (className?: ClassValue): string => cn(TRACK, className);
export const indicatorClass = (className?: ClassValue): string => cn(INDICATOR, className);

export const PagesProgress = Html.component({
  name: "PagesProgress",
  props: Schema.Struct({
    value: Schema.NullOr(Schema.Number),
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
    return Progress(h, {
      props: { value: props.value, min: props.min, max: props.max },
      view: (progress) =>
        progress
          .root(
            h.div.class(rootClass(props.className)).attrs({
              "data-slot": "progress",
              "aria-label": props.ariaLabel,
            }),
          )
          .children(
            progress
              .track(h.div.class(trackClass()).attr("data-slot", "progress-track"))
              .children(
                progress.indicator(
                  h.div.class(indicatorClass()).attr("data-slot", "progress-indicator"),
                ),
              ),
          ),
    });
  },
});

/** The registry entry for `<pages-progress>`. */
export const progressElement: ElementEntry = {
  tag: "pages-progress",
  define: () => {
    if (customElements.get("pages-progress") !== undefined) return;
    Effect.runFork(
      Layer.launch(
        BrowserHost.defineElement("pages-progress", PagesProgress, {
          props: {
            value: null,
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
