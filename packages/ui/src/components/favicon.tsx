"use client";

import {
  useImperativeHandle,
  type ComponentProps,
  type Key,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { useSquircle } from "../lib/squircle";
import { cn } from "../lib/utils";

export type FaviconShape = "rounded" | "squircle";

type FaviconImageProps = Omit<ComponentProps<"img">, "alt" | "className" | "ref" | "src">;

export type FaviconProps = Omit<ComponentProps<"span">, "children" | "ref" | "title"> & {
  ref?: Ref<HTMLSpanElement>;
  src?: string | null;
  title: string;
  alt?: string;
  shape?: FaviconShape;
  cornerSmoothing?: number;
  fallback?: ReactNode;
  fallbackClassName?: string;
  imageClassName?: string;
  imageKey?: Key;
  imageProps?: FaviconImageProps;
  imageRef?: Ref<HTMLImageElement>;
  loading?: boolean;
  loadingClassName?: string;
};

export function Favicon({
  ref,
  src,
  title,
  alt = `${title} favicon`,
  shape = "squircle",
  cornerSmoothing = 1,
  fallback,
  fallbackClassName,
  imageClassName,
  imageKey,
  imageProps,
  imageRef,
  loading = false,
  loadingClassName,
  className,
  style,
  ...props
}: FaviconProps): ReactElement {
  const squircle = useSquircle<HTMLSpanElement>(cornerSmoothing);
  const squircleStyle = shape === "squircle" ? squircle.style : undefined;
  useImperativeHandle(ref, () => squircle.ref.current as HTMLSpanElement);

  return (
    <span
      aria-label={src ? undefined : alt}
      data-shape={shape}
      data-slot="favicon"
      data-loading={loading ? "" : undefined}
      ref={squircle.ref}
      role={src ? undefined : "img"}
      className={cn(
        "relative inline-flex shrink-0 rounded-md items-center justify-center overflow-hidden",
        className,
      )}
      style={{ ...squircleStyle, ...style }}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className={cn("absolute inset-0 rounded-[inherit] bg-muted/60", loadingClassName)}
          data-slot="favicon-loading"
          style={squircleStyle}
        />
      ) : null}
      {fallback && (!src || loading) ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-[20%] flex size-[60%] items-center justify-center text-muted-foreground/80",
            fallbackClassName,
          )}
          data-slot="favicon-fallback"
        >
          {fallback}
        </span>
      ) : null}
      {src ? (
        <img
          alt={alt}
          className={cn(
            "absolute inset-0 size-full rounded-[inherit] object-contain transition-opacity duration-(--duration-control)",
            loading ? "opacity-0" : "opacity-100",
            imageClassName,
          )}
          data-slot="favicon-image"
          key={imageKey}
          ref={imageRef}
          src={src}
          {...imageProps}
        />
      ) : null}
    </span>
  );
}
