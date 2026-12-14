"use client";

import { OTPField as OTPFieldPrimitive } from "@base-ui/react/otp-field";
import type * as React from "react";
import { cn } from "../lib/utils";
import { controlVariants } from "./input";
import { Separator } from "./separator";

type OTPFieldSize = "default" | "lg";

export type OTPFieldProps = OTPFieldPrimitive.Root.Props & {
  size?: OTPFieldSize;
};

export function OTPField({
  className,
  size = "default",
  ...props
}: OTPFieldProps): React.ReactElement {
  return (
    <OTPFieldPrimitive.Root
      className={cn("flex items-center gap-2 has-disabled:opacity-(--opacity-disabled)", className)}
      data-size={size}
      data-slot="otp-field"
      {...props}
    />
  );
}

export type OTPFieldInputProps = OTPFieldPrimitive.Input.Props;

export function OTPFieldInput({ className, ...props }: OTPFieldInputProps): React.ReactElement {
  return (
    <OTPFieldPrimitive.Input
      className={cn(
        controlVariants({ state: "self" }),
        "size-9 items-center justify-center p-0 text-center tabular-nums outline-none in-[[data-slot=otp-field][data-size=lg]]:size-10 in-[[data-slot=otp-field][data-size=lg]]:text-lg focus-visible:z-10 focus-visible:placeholder:text-transparent sm:size-8 sm:in-[[data-slot=otp-field][data-size=lg]]:size-9 sm:in-[[data-slot=otp-field][data-size=lg]]:text-base",
        className,
      )}
      data-slot="otp-field-input"
      {...props}
    />
  );
}

export type OTPFieldSeparatorProps = OTPFieldPrimitive.Separator.Props;

export function OTPFieldSeparator({
  className,
  ...props
}: OTPFieldSeparatorProps): React.ReactElement {
  return (
    <OTPFieldPrimitive.Separator
      data-slot="otp-field-separator"
      render={
        <Separator
          className={cn(
            "rounded-(--corner-full) bg-input data-[orientation=horizontal]:h-0.5 data-[orientation=horizontal]:w-3",
            className,
          )}
        />
      }
      {...props}
    />
  );
}

export { OTPFieldPrimitive };
