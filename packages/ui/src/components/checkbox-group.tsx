"use client";

import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group";
import type React from "react";
import { BaseUiControlScope } from "../lib/effect-toggle";
import { cn } from "../lib/utils";

/**
 * Base UI CheckboxGroup. It decides each member's `checked` through React context, so a Checkbox
 * inside it keeps its Base UI implementation (`BaseUiControlScope`).
 */
export function CheckboxGroup({
  className,
  ...props
}: CheckboxGroupPrimitive.Props): React.ReactElement {
  return (
    <BaseUiControlScope.Provider value={true}>
      <CheckboxGroupPrimitive
        className={cn("flex flex-col items-start gap-3", className)}
        {...props}
      />
    </BaseUiControlScope.Provider>
  );
}

export { CheckboxGroupPrimitive };
