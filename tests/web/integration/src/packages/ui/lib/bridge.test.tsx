// @vitest-environment jsdom

import { act, render, screen, waitFor } from "@testing-library/react";
import { createContext, use } from "react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import type { ElementEntry } from "@pages/ui/effect/elements";
import { SLOT_ATTRIBUTE } from "@pages/ui/lib/slot";
import { bridge } from "@pages/ui/lib/toggle";

// A plain custom element stands in for an Effect element: it draws a slot node, and lets a test
// remove and re-create it, as an Effect view does when a part comes and goes.
class StubBox extends HTMLElement {
  label = "";
  connectedCallback() {
    this.draw();
  }
  draw() {
    this.replaceChildren();
    const frame = document.createElement("div");
    frame.dataset.frame = this.label;
    const body = document.createElement("section");
    body.setAttribute(SLOT_ATTRIBUTE, "body");
    frame.append(body);
    this.append(frame);
  }
  hide() {
    this.replaceChildren();
  }
}
customElements.define("stub-box", StubBox);

const entry: ElementEntry = { tag: "stub-box", define: () => {} };
type Props = { readonly children?: React.ReactNode; readonly label?: string };
const Base = ({ children }: Props) => <div data-testid="base">{children}</div>;
const Box = bridge<Props>({
  element: entry,
  fallback: Base,
  forwarded: new Set(["children", "label"]),
  slots: { body: (props) => props.children },
  properties: (props) => ({ label: props.label }),
});

const Theme = createContext("none");
function Themed() {
  return <b data-testid="themed">{use(Theme)}</b>;
}

describe("bridge slots", () => {
  test("renders slot content into the element's slot node, with React context", async () => {
    const { container } = render(
      <Theme.Provider value="dark">
        <Box>
          <Themed />
        </Box>
      </Theme.Provider>,
    );
    const themed = await screen.findByTestId("themed");
    expect(themed.textContent).toBe("dark");
    expect(themed.parentElement?.getAttribute(SLOT_ATTRIBUTE)).toBe("body");
    expect(container.querySelector("stub-box")?.contains(themed)).toBe(true);
    expect(screen.queryByTestId("base")).toBeNull();
  });

  test("the first properties reach the element before it connects", async () => {
    const { container } = render(<Box label="first">x</Box>);
    await screen.findByText("x");
    expect(container.querySelector("div[data-frame]")?.getAttribute("data-frame")).toBe("first");
  });

  test("follows a slot node that is removed and drawn again", async () => {
    const { container } = render(<Box>kept</Box>);
    const host = container.querySelector("stub-box") as StubBox;
    await screen.findByText("kept");
    await act(async () => host.hide());
    await waitFor(() => expect(screen.queryByText("kept")).toBeNull());
    await act(async () => host.draw());
    await waitFor(() => expect(screen.getByText("kept")).toBeTruthy());
  });

  test("an element nested in slot content does not claim the outer slot", async () => {
    const { container } = render(
      <Box>
        <Box>inner</Box>
      </Box>,
    );
    await screen.findByText("inner");
    const hosts = container.querySelectorAll("stub-box");
    expect(hosts).toHaveLength(2);
    expect(hosts[0]?.querySelectorAll(`:scope > div > [${SLOT_ATTRIBUTE}]`)).toHaveLength(1);
    expect(hosts[1]?.parentElement?.getAttribute(SLOT_ATTRIBUTE)).toBe("body");
  });

  test("a prop the element cannot carry keeps the fallback, children included", async () => {
    const { container } = render(
      <Box {...({ "data-x": "1" } as object)}>
        <Themed />
      </Box>,
    );
    expect(await screen.findByTestId("base")).toBeTruthy();
    expect(container.querySelector("stub-box")).toBeNull();
  });

  test("server render emits the fallback with its children", () => {
    const html = renderToString(<Box>hello</Box>);
    expect(html).toContain('data-testid="base"');
    expect(html).toContain("hello");
    expect(html).not.toContain("<stub-box");
  });
});
