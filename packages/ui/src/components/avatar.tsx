/* oxlint-disable react-doctor/no-multi-comp */
"use client";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { Children, isValidElement } from "react";
import type React from "react";
import { elements } from "../effect/elements";
import { fallbackClass, imageClass, rootClass } from "../effect/avatar";
import { bridge } from "../lib/toggle";

type AvatarProps = AvatarPrimitive.Root.Props;
type ImageProps = AvatarPrimitive.Image.Props;
type FallbackProps = AvatarPrimitive.Fallback.Props;

/** The Base UI avatar: the server render, and every call the Effect element cannot carry. */
function AvatarReact({ className, ...props }: AvatarProps): React.ReactElement {
  return (
    <AvatarPrimitive.Root
      className={rootClass(typeof className === "string" ? className : undefined)}
      data-slot="avatar"
      {...props}
    />
  );
}

export function AvatarImage({
  className,
  ...props
}: AvatarPrimitive.Image.Props): React.ReactElement {
  return (
    <AvatarPrimitive.Image
      className={imageClass(typeof className === "string" ? className : undefined)}
      data-slot="avatar-image"
      {...props}
    />
  );
}

export function AvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props): React.ReactElement {
  return (
    <AvatarPrimitive.Fallback
      className={fallbackClass(typeof className === "string" ? className : undefined)}
      data-slot="avatar-fallback"
      {...props}
    />
  );
}

// The props each part can hand to the element. A part with any other defined prop (`render`, `ref`,
// `onLoadingStatusChange`, `data-*`, ...) keeps the whole avatar on Base UI.
const IMAGE_PROPS = new Set([
  "src",
  "srcSet",
  "sizes",
  "crossOrigin",
  "referrerPolicy",
  "className",
  "alt",
]);
const FALLBACK_PROPS = new Set(["children", "className", "delay"]);

type Parts = {
  readonly image: ImageProps | undefined;
  readonly fallback: FallbackProps | undefined;
};

const carries = (props: object, allowed: ReadonlySet<string>): boolean =>
  Object.entries(props).every(
    ([key, value]) =>
      value === undefined ||
      (allowed.has(key) && (key !== "className" || typeof value === "string")),
  );

/**
 * The avatar's children as the two parts the element draws, or undefined when they are anything
 * else: a wrapper component, a fragment, text, a repeated part. Only direct `AvatarImage` and
 * `AvatarFallback` elements can be read without rendering them.
 */
function readParts(children: React.ReactNode): Parts | undefined {
  let image: ImageProps | undefined;
  let fallback: FallbackProps | undefined;
  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) return undefined;
    if (
      child.type === AvatarImage &&
      image === undefined &&
      carries(child.props as object, IMAGE_PROPS)
    ) {
      image = child.props as ImageProps;
    } else if (
      child.type === AvatarFallback &&
      fallback === undefined &&
      carries(child.props as object, FALLBACK_PROPS)
    ) {
      fallback = child.props as FallbackProps;
    } else {
      return undefined;
    }
  }
  return { image, fallback };
}

const text = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

/**
 * Avatar. Renders the Effect UI component (`<pages-avatar>`) after hydration when its children are
 * direct `AvatarImage` and `AvatarFallback` elements that only use props the element carries (image
 * `src`, `srcSet`, `sizes`, `crossOrigin`, `referrerPolicy`, `alt`, `className`; fallback `children`,
 * `className`, `delay`). The image's props are read from those elements, which never render on this
 * path; the fallback's children render inside the element through the `fallback` slot. Otherwise
 * (`render`, `ref`, `onLoadingStatusChange`, wrapped parts, other children) renders Base UI.
 */
export const Avatar = bridge<AvatarProps>({
  element: elements.avatar,
  fallback: AvatarReact,
  forwarded: new Set(["className", "children"]),
  accepts: (props) => readParts(props.children) !== undefined,
  slots: { fallback: (props) => readParts(props.children)?.fallback?.children },
  properties: (props) => {
    const { image, fallback } = readParts(props.children) ?? {};
    return {
      src: image?.src,
      srcSet: image?.srcSet,
      sizes: image?.sizes,
      crossOrigin: image?.crossOrigin,
      referrerPolicy: image?.referrerPolicy,
      fallbackDelay: fallback?.delay,
      className: text(props.className),
      imageClassName: text(image?.className),
      imageAlt: image?.alt,
      fallbackClassName: text(fallback?.className),
      hasFallback: fallback !== undefined,
    };
  },
});

export { AvatarPrimitive, AvatarReact };
