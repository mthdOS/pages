// @vitest-environment jsdom

import { act, render, screen, waitFor } from "@testing-library/react";
import { createContext, use, useState } from "react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { Avatar, AvatarFallback, AvatarImage, AvatarReact } from "@pages/ui/components/avatar";
import { fallbackClass, rootClass } from "@pages/ui/effect/avatar";

type AvatarComponent = (props: React.ComponentProps<typeof AvatarReact>) => React.ReactElement;

// The same behaviour runs against the Base UI avatar and the adapter's Effect path (the parts are
// the same React components in both; the adapter reads them instead of rendering them). jsdom never
// loads an image, so the fallback is what shows.
const implementations: ReadonlyArray<{
  readonly name: string;
  readonly Component: AvatarComponent;
  readonly element: "present" | "absent";
}> = [
  { name: "Base UI (AvatarReact)", Component: AvatarReact, element: "absent" },
  { name: "Effect UI (Avatar adapter)", Component: Avatar, element: "present" },
];

describe.each(implementations)("Avatar contract: $name", ({ Component, element }) => {
  async function setup(ui: React.ReactElement) {
    const view = render(ui);
    const fallback = await waitFor(() => {
      const node = view.container.querySelector('[data-slot="avatar-fallback"]');
      expect(node).not.toBeNull();
      expect(view.container.querySelector("pages-avatar") === null).toBe(element === "absent");
      return node as HTMLElement;
    });
    return { ...view, fallback };
  }

  test("root and fallback classes match the Effect component's", async () => {
    const { container, fallback } = await setup(
      <Component className="size-10">
        <AvatarImage alt="Ada" src="/ada.png" />
        <AvatarFallback className="bg-primary">AL</AvatarFallback>
      </Component>,
    );
    expect(container.querySelector('[data-slot="avatar"]')?.getAttribute("class")).toBe(
      rootClass("size-10"),
    );
    expect(fallback.getAttribute("class")).toBe(fallbackClass("bg-primary"));
    expect(fallback.textContent).toBe("AL");
  });

  test("shows the fallback and no image while the image has not loaded", async () => {
    const { container } = await setup(
      <Component>
        <AvatarImage alt="Ada" src="/ada.png" />
        <AvatarFallback>AL</AvatarFallback>
      </Component>,
    );
    expect(container.querySelector("img")).toBeNull();
  });

  test("fallback children keep React context and state", async () => {
    const Theme = createContext("none");
    function Initials() {
      const theme = use(Theme);
      const [count, setCount] = useState(0);
      return (
        <button data-testid="init" type="button" onClick={() => setCount(count + 1)}>
          {theme}:{count}
        </button>
      );
    }
    await setup(
      <Theme.Provider value="dark">
        <Component>
          <AvatarFallback>
            <Initials />
          </AvatarFallback>
        </Component>
      </Theme.Provider>,
    );
    const button = screen.getByTestId("init");
    expect(button.textContent).toBe("dark:0");
    await act(async () => button.click());
    await waitFor(() => expect(button.textContent).toBe("dark:1"));
  });

  test("changed fallback children update in place", async () => {
    const { rerender, fallback } = await setup(
      <Component>
        <AvatarFallback>AL</AvatarFallback>
      </Component>,
    );
    rerender(
      <Component>
        <AvatarFallback>BO</AvatarFallback>
      </Component>,
    );
    await waitFor(() => expect(fallback.textContent).toBe("BO"));
  });

  test("an avatar without an image shows just the fallback", async () => {
    const { fallback } = await setup(
      <Component>
        <AvatarFallback>?</AvatarFallback>
      </Component>,
    );
    expect(fallback.textContent).toBe("?");
  });

  test("delay holds the fallback back, then shows it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const view = render(
        <Component>
          <AvatarFallback delay={200}>AL</AvatarFallback>
        </Component>,
      );
      await Promise.resolve();
      expect(view.container.querySelector('[data-slot="avatar-fallback"]')).toBeNull();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
      await waitFor(() =>
        expect(view.container.querySelector('[data-slot="avatar-fallback"]')).not.toBeNull(),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Avatar adapter routing", () => {
  test("parts with props the element cannot carry keep the Base UI implementation", async () => {
    const { container } = render(
      <Avatar>
        <AvatarImage onLoadingStatusChange={() => {}} src="/a.png" />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>,
    );
    await waitFor(() =>
      expect(container.querySelector('[data-slot="avatar-fallback"]')).not.toBeNull(),
    );
    expect(container.querySelector("pages-avatar")).toBeNull();
  });

  test("a wrapped part or other children keep Base UI", async () => {
    function Initials() {
      return <AvatarFallback>AL</AvatarFallback>;
    }
    const { container } = render(
      <Avatar>
        <Initials />
      </Avatar>,
    );
    await waitFor(() =>
      expect(container.querySelector('[data-slot="avatar-fallback"]')).not.toBeNull(),
    );
    expect(container.querySelector("pages-avatar")).toBeNull();
  });

  test("render, ref and data-* on the root keep Base UI", async () => {
    const { container } = render(
      <Avatar data-testid="root">
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>,
    );
    expect(await screen.findByTestId("root")).toBeTruthy();
    expect(container.querySelector("pages-avatar")).toBeNull();
  });

  test("server render emits the Base UI avatar, not an empty custom element", () => {
    const html = renderToString(
      <Avatar>
        <AvatarImage src="/a.png" />
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>,
    );
    expect(html).toContain('data-slot="avatar"');
    expect(html).toContain("AL");
    expect(html).not.toContain("<pages-avatar");
  });
});
