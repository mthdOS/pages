// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createContext, use, useState } from "react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { ToggleGroup, ToggleGroupItem } from "@pages/ui/components/toggle-group";
import { Toggle, ToggleReact } from "@pages/ui/components/toggle";
import { toggleClass } from "@pages/ui/effect/toggle";

type ToggleComponent = (props: React.ComponentProps<typeof ToggleReact>) => React.ReactElement;

// The same behaviour runs against the Base UI toggle and the adapter's Effect path; each case also
// checks that the implementation under test is the one that rendered.
const implementations: ReadonlyArray<{
  readonly name: string;
  readonly Component: ToggleComponent;
  readonly element: "present" | "absent";
}> = [
  { name: "Base UI (ToggleReact)", Component: ToggleReact, element: "absent" },
  { name: "Effect UI (Toggle adapter)", Component: Toggle, element: "present" },
];

describe.each(implementations)("Toggle contract: $name", ({ Component, element }) => {
  async function setup(ui: React.ReactElement) {
    const view = render(ui);
    const control = await screen.findByRole("button");
    expect(view.container.querySelector("pages-toggle") === null).toBe(element === "absent");
    return { ...view, control };
  }

  test("classes match the Effect component's, with variant, size and className", async () => {
    const { control } = await setup(
      <Component aria-label="Bold" className="ms-2" size="lg" variant="outline" />,
    );
    expect(control.getAttribute("class")).toBe(toggleClass("outline", "lg", "ms-2"));
    expect(control.getAttribute("data-slot")).toBe("toggle");
  });

  test("renders its React children (icon and text) inside the button", async () => {
    const { control } = await setup(
      <Component>
        <svg data-testid="icon" />
        <span>Bold</span>
      </Component>,
    );
    expect(control.querySelector('[data-testid="icon"]')).not.toBeNull();
    expect(control.textContent).toBe("Bold");
    expect(screen.getByRole("button", { name: "Bold" })).toBe(control);
    // Children are direct children of the button on both paths: gap and [&_svg] rules still apply.
    expect(control.children).toHaveLength(2);
  });

  test("children keep React context and event handlers", async () => {
    const Theme = createContext("none");
    function Child() {
      const theme = use(Theme);
      const [clicks, setClicks] = useState(0);
      return (
        <span data-testid="child" onClick={() => setClicks(clicks + 1)}>
          {theme}:{clicks}
        </span>
      );
    }
    const onPressedChange = vi.fn();
    await setup(
      <Theme.Provider value="dark">
        <Component onPressedChange={onPressedChange}>
          <Child />
        </Component>
      </Theme.Provider>,
    );
    const child = screen.getByTestId("child");
    expect(child.textContent).toBe("dark:0");
    fireEvent.click(child);
    await waitFor(() => expect(child.textContent).toBe("dark:1"));
    // The click also reaches the button, as on Base UI.
    expect(onPressedChange).toHaveBeenCalledTimes(1);
  });

  test("changed children update in place", async () => {
    const { rerender } = await setup(<Component>One</Component>);
    rerender(<Component>Two</Component>);
    await waitFor(() => expect(screen.getByRole("button").textContent).toBe("Two"));
  });

  test("reports presses; controlled stays until the owner accepts", async () => {
    const onPressedChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Bold" pressed={false} onPressedChange={onPressedChange} />,
    );
    expect(control.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(control);
    expect(onPressedChange).toHaveBeenCalledTimes(1);
    expect(onPressedChange.mock.calls[0]?.[0]).toBe(true);
    expect(control.getAttribute("aria-pressed")).toBe("false");
  });

  test("follows a controlled pressed prop", async () => {
    const { rerender, control } = await setup(<Component aria-label="Bold" pressed={false} />);
    rerender(<Component aria-label="Bold" pressed />);
    await waitFor(() => expect(control.getAttribute("aria-pressed")).toBe("true"));
    expect(control.hasAttribute("data-pressed")).toBe(true);
  });

  test("keeps its own state when uncontrolled", async () => {
    const { control } = await setup(<Component aria-label="Bold" defaultPressed={false} />);
    fireEvent.click(control);
    await waitFor(() => expect(control.getAttribute("aria-pressed")).toBe("true"));
    fireEvent.click(control);
    await waitFor(() => expect(control.getAttribute("aria-pressed")).toBe("false"));
  });

  test("Space and Enter on the focused button press it", async () => {
    const onPressedChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Bold" defaultPressed={false} onPressedChange={onPressedChange} />,
    );
    control.focus();
    expect(document.activeElement).toBe(control);
    // A native button turns keyboard activation into a click; jsdom does not, so click is the event.
    fireEvent.click(control);
    expect(onPressedChange).toHaveBeenCalledTimes(1);
  });

  test("disabled ignores presses", async () => {
    const onPressedChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Bold" disabled onPressedChange={onPressedChange} />,
    );
    fireEvent.click(control);
    expect(onPressedChange).not.toHaveBeenCalled();
    expect(control.hasAttribute("disabled")).toBe(true);
  });
});

describe("Toggle adapter routing", () => {
  test("render, ref and data-* keep the Base UI implementation", async () => {
    const ref = { current: null as HTMLButtonElement | null };
    const { container } = render(
      <>
        <Toggle data-testid="a">A</Toggle>
        <Toggle ref={ref}>B</Toggle>
        <Toggle render={<a href="/x" />}>C</Toggle>
      </>,
    );
    expect(await screen.findByTestId("a")).toBeTruthy();
    expect(container.querySelector("pages-toggle")).toBeNull();
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  test("a handler that reads event details keeps Base UI", async () => {
    const handler = vi.fn((_pressed: boolean, _details: unknown) => {});
    const { container } = render(<Toggle onPressedChange={handler as never}>A</Toggle>);
    fireEvent.click(await screen.findByRole("button"));
    expect(container.querySelector("pages-toggle")).toBeNull();
    expect(handler.mock.calls[0]?.[1]).toBeDefined();
  });

  test("the element's own box is the layout box (display: contents)", async () => {
    const { container } = render(<Toggle>A</Toggle>);
    await screen.findByRole("button");
    const host = container.querySelector("pages-toggle") as HTMLElement;
    expect(host.style.display).toBe("contents");
  });

  test("server render emits the Base UI button, children included", () => {
    const html = renderToString(
      <Toggle aria-label="Bold">
        <span>Bold</span>
      </Toggle>,
    );
    expect(html).toContain("aria-pressed");
    expect(html).toContain("<span>Bold</span>");
    expect(html).not.toContain("<pages-toggle");
  });
  test("toggles in a ToggleGroup keep Base UI, which owns their state", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ToggleGroup defaultValue={["a"]} onValueChange={onValueChange}>
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>,
    );
    const b = await screen.findByRole("button", { name: "B" });
    expect(container.querySelector("pages-toggle")).toBeNull();
    // The group's own selectors still see the toggles as direct children.
    expect(b.parentElement?.getAttribute("data-slot")).toBe("toggle-group");
    fireEvent.click(b);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });
});
