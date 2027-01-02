"use client";

import { useSquircle } from "@mthd/compose/lib/squircle";
import { FolderFilledIcon } from "@pages/ui/icons/blode";

export function FolderIconBadge() {
  // The squircle is measured from the rendered `size-9` box at the `rounded-lg` radius.
  const squircle = useSquircle<HTMLSpanElement>();

  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"
      ref={squircle.ref}
      style={squircle.style}
    >
      <FolderFilledIcon className="block size-4 shrink-0" />
    </span>
  );
}
