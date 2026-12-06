// @vitest-environment jsdom

import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  Button,
  ButtonGroup,
  ButtonLabel,
  buttonGroupVariants,
  buttonVariants,
} from "@pages/ui/components/button";

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduce && query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

describe("Button", () => {
  test("loading keeps focus on the button and swallows clicks instead of using native disabled", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: /Save/ });

    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("data-loading")).toBe(true);
    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  test("gives every pressable button motion-safe press feedback", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });

    expect(button.className).toContain("motion-safe:active:scale-(--press-scale)");
    expect(button.className).toContain("transition-[box-shadow,scale]");
  });

  test("lets static and link buttons opt out of the press scale", () => {
    render(
      <>
        <Button static>Static</Button>
        <Button variant="link">Link</Button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Static" }).className).not.toContain(
      "scale-(--press-scale)",
    );
    expect(screen.getByRole("button", { name: "Link" }).className).not.toContain(
      "scale-(--press-scale)",
    );
  });

  test("keeps the inner highlight concentric for pill buttons of every size", () => {
    const classes = buttonVariants({ shape: "pill", size: "xs" });

    expect(classes).toContain("rounded-full");
    expect(classes).toContain("before:rounded-full");
  });

  test("lets an icon opt out of the optical negative margin with its own mx class", () => {
    const classes = buttonVariants();

    expect(classes).toContain("[&_svg:not([class*='mx-'])]:-mx-0.5");
    expect(classes).not.toContain("[&_svg]:-mx-0.5");
  });

  test("offers muted and soft variants for quiet and tinted actions", () => {
    expect(buttonVariants({ variant: "ghost-muted" })).toContain("text-muted-foreground");
    expect(buttonVariants({ variant: "ghost-muted" })).toContain("hover:text-foreground");
    expect(buttonVariants({ variant: "soft" })).toContain("bg-primary/14");
  });
});

describe("ButtonGroup", () => {
  test("exposes its buttons as one labelled group", () => {
    render(
      <ButtonGroup aria-label="Theme and language" variant="split">
        <Button variant="secondary">Dark</Button>
        <Button variant="secondary">中文</Button>
      </ButtonGroup>,
    );

    const group = screen.getByRole("group", { name: "Theme and language" });
    expect(group.dataset.slot).toBe("button-group");
    expect(group.dataset.variant).toBe("split");
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  test("splits segments with capsule ends and inner corners scaled from the segment height", () => {
    const classes = buttonGroupVariants({ variant: "split" });

    expect(classes).toContain("gap-(--split-gap)");
    expect(classes).toContain("[--split-gap:round(calc(var(--split-h)/24),1px)]");
    expect(classes).toContain("[--split-inner:calc(var(--split-h)/8)]");
    expect(classes).toContain("*:data-[slot=button]:rounded-(--split-inner)");
    expect(classes).toContain(
      "*:data-[slot=button]:before:rounded-[calc(var(--split-inner)-var(--stroke-width))]",
    );
    expect(classes).toContain("*:data-[slot=button]:first:rounded-s-[calc(var(--split-h)/2)]");
    expect(classes).toContain(
      "*:data-[slot=button]:first:before:rounded-s-[calc(var(--split-h)/2-var(--stroke-width))]",
    );
    expect(classes).toContain("*:data-[slot=button]:last:rounded-e-[calc(var(--split-h)/2)]");
    expect(classes).toContain(
      "*:data-[slot=button]:last:before:rounded-e-[calc(var(--split-h)/2-var(--stroke-width))]",
    );
  });

  test("resets the touch target only along the split gap axis", () => {
    const horizontal = buttonGroupVariants({ variant: "split", orientation: "horizontal" });
    const vertical = buttonGroupVariants({ variant: "split", orientation: "vertical" });

    expect(horizontal).toContain("*:pointer-coarse:after:min-w-auto");
    expect(horizontal).not.toContain("*:pointer-coarse:after:min-h-auto");
    expect(vertical).toContain("*:pointer-coarse:after:min-h-auto");
    expect(vertical).not.toContain("*:pointer-coarse:after:min-w-auto");
  });

  test("sets the split segment height from the group size", () => {
    expect(buttonGroupVariants({ variant: "split", size: "default" })).toContain(
      "[--split-h:var(--control-md)]",
    );
    expect(buttonGroupVariants({ variant: "split", size: "sm" })).toContain(
      "sm:[--split-h:var(--control-xs)]",
    );
  });

  test("joins segments by default, matching the attached group", () => {
    render(
      <ButtonGroup aria-label="Zoom">
        <Button variant="outline">−</Button>
        <Button variant="outline">+</Button>
      </ButtonGroup>,
    );

    expect(screen.getByRole("group", { name: "Zoom" }).dataset.variant).toBe("attached");
  });
});

describe("ButtonLabel", () => {
  const animate = vi.fn(() => ({ cancel: vi.fn(), finished: new Promise(() => {}) }));

  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    Element.prototype.animate = animate as unknown as Element["animate"];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    animate.mockClear();
  });

  test("morphs between labels while the button keeps a single accessible name", async () => {
    stubReducedMotion(false);
    const { rerender } = render(
      <Button>
        <ButtonLabel>Dark</ButtonLabel>
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Dark" })).toBeTruthy();

    rerender(
      <Button>
        <ButtonLabel>Light</ButtonLabel>
      </Button>,
    );

    // Torph 0.2 renders a change on a later frame and keeps the old label until then.
    expect(await screen.findByRole("button", { name: "Light" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Dark" })).toBeNull();
  });

  test("swaps instantly when the user prefers reduced motion", async () => {
    stubReducedMotion(true);
    const { rerender } = render(<ButtonLabel>Dark</ButtonLabel>);

    rerender(<ButtonLabel>Light</ButtonLabel>);

    // Torph 0.2 renders on a later frame and exposes the label twice (screen reader copy and visual).
    await waitFor(() => expect(screen.queryAllByText("Light").length).toBeGreaterThan(0));
    expect(screen.queryByText("Dark")).toBeNull();
    expect(animate).not.toHaveBeenCalled();
  });
});
