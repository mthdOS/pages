import { Html } from "effect/ui/html";
import { Avatar } from "effect/ui/kit/Avatar";
import { Schema } from "effect";
import { SLOT_ATTRIBUTE } from "../lib/slot";
import { cn } from "../lib/utils";

// Shared with components/avatar.tsx so both paths carry identical classes.
const ROOT =
  "inline-flex size-8 shrink-0 select-none items-center justify-center overflow-hidden rounded-(--corner-full) bg-background align-middle font-medium text-xs";
const IMAGE = "size-full object-cover";
const FALLBACK = "flex size-full items-center justify-center rounded-(--corner-full) bg-muted";

export const rootClass = (className?: string): string => cn(ROOT, className);
export const imageClass = (className?: string): string => cn(IMAGE, className);
export const fallbackClass = (className?: string): string => cn(FALLBACK, className);

/**
 * The avatar: the root, the image once it has loaded, and the fallback until then. The image's
 * source is on the element (the Effect `Avatar` loads it); the React fallback content renders in the
 * `fallback` slot, which is the fallback node itself.
 */
export const PagesAvatar = Html.component({
  name: "PagesAvatar",
  props: Schema.Struct({
    src: Schema.optional(Schema.String),
    srcSet: Schema.optional(Schema.String),
    sizes: Schema.optional(Schema.String),
    crossOrigin: Schema.optional(Schema.Literals(["anonymous", "use-credentials"])),
    referrerPolicy: Schema.optional(Schema.String),
    fallbackDelay: Schema.optional(Schema.Number),
    className: Schema.optional(Schema.String),
    imageClassName: Schema.optional(Schema.String),
    imageAlt: Schema.optional(Schema.String),
    fallbackClassName: Schema.optional(Schema.String),
    hasFallback: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) => {
    const props = h.props;
    return Avatar(h, {
      props: {
        src: props.src,
        srcSet: props.srcSet,
        sizes: props.sizes,
        crossOrigin: props.crossOrigin,
        referrerPolicy: props.referrerPolicy,
        fallbackDelay: props.fallbackDelay,
      },
      view: (avatar) =>
        avatar
          .root(h.span.class(rootClass(props.className)).attr("data-slot", "avatar"))
          .children(
            avatar.image(
              h.img
                .class(imageClass(props.imageClassName))
                .attrs({ "data-slot": "avatar-image", alt: props.imageAlt }),
            ),
            props.hasFallback === true
              ? avatar.fallback(
                  h.span
                    .class(fallbackClass(props.fallbackClassName))
                    .attrs({ "data-slot": "avatar-fallback", [SLOT_ATTRIBUTE]: "fallback" }),
                )
              : undefined,
          ),
    });
  },
});
