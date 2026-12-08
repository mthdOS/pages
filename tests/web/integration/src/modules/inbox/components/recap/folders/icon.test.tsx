// @vitest-environment jsdom

import { render } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { FolderIconBadge } from "@modules/inbox/components/recap/folders/icon";

describe("FolderIconBadge", () => {
  test("clips to a squircle built for its rendered 36px box", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(36);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(36);
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      borderTopLeftRadius: "8px",
    } as CSSStyleDeclaration);

    const { container } = render(<FolderIconBadge />);
    const badge = container.querySelector<HTMLElement>("span[aria-hidden]");
    const path = badge?.style.clipPath ?? "";
    const coordinates = (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

    expect(badge?.className).toContain("size-9");
    expect(badge?.className).toContain("rounded-lg");
    expect(coordinates.length).toBeGreaterThan(0);
    expect(Math.max(...coordinates)).toBeCloseTo(36, 0);
  });
});
