// @vitest-environment jsdom

import { render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressReact,
  ProgressTrack,
} from "@pages/ui/components/progress";
import { indicatorClass, rootClass, trackClass } from "@pages/ui/effect/progress";

type ProgressComponent = (props: React.ComponentProps<typeof ProgressReact>) => React.ReactElement;

// The same behaviour runs against the Base UI bar and the adapter's Effect path; each case also
// checks that the implementation under test is the one that rendered.
const implementations: ReadonlyArray<{
  readonly name: string;
  readonly Component: ProgressComponent;
  readonly element: "present" | "absent";
}> = [
  { name: "Base UI (ProgressReact)", Component: ProgressReact, element: "absent" },
  { name: "Effect UI (Progress adapter)", Component: Progress, element: "present" },
];

describe.each(implementations)("Progress contract: $name", ({ Component, element }) => {
  async function setup(ui: React.ReactElement) {
    const view = render(ui);
    const bar = await screen.findByRole("progressbar");
    expect(view.container.querySelector("pages-progress") === null).toBe(element === "absent");
    return { ...view, bar };
  }

  test("root, track and indicator classes match the Effect component's", async () => {
    const { container, bar } = await setup(
      <Component aria-label="Storage" className="w-40" value={40} />,
    );
    expect(bar.getAttribute("class")).toBe(rootClass("w-40"));
    expect(container.querySelector('[data-slot="progress-track"]')?.getAttribute("class")).toBe(
      trackClass(),
    );
    expect(container.querySelector('[data-slot="progress-indicator"]')?.getAttribute("class")).toBe(
      indicatorClass(),
    );
  });

  test("reports value, min and max, and is named by aria-label", async () => {
    const { bar } = await setup(<Component aria-label="Storage" max={10} min={0} value={5} />);
    expect(bar.getAttribute("aria-valuenow")).toBe("5");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("10");
    expect(screen.getByRole("progressbar", { name: "Storage" })).toBe(bar);
  });

  test("the indicator is as wide as the value", async () => {
    const { container } = await setup(<Component aria-label="Storage" value={40} />);
    const indicator = container.querySelector('[data-slot="progress-indicator"]') as HTMLElement;
    expect(indicator.style.width).toBe("40%");
  });

  test("follows a changed value", async () => {
    const { rerender, bar } = await setup(<Component aria-label="Storage" value={10} />);
    rerender(<Component aria-label="Storage" value={70} />);
    await waitFor(() => expect(bar.getAttribute("aria-valuenow")).toBe("70"));
  });
});

describe("Progress adapter routing", () => {
  test("composed children keep the Base UI implementation", async () => {
    const { container } = render(
      <Progress value={20}>
        <ProgressLabel>Storage</ProgressLabel>
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>,
    );
    await screen.findByRole("progressbar", { name: "Storage" });
    expect(container.querySelector("pages-progress")).toBeNull();
  });

  test("a prop the element cannot carry keeps the Base UI implementation", async () => {
    const { container } = render(<Progress aria-label="Storage" data-testid="bar" value={20} />);
    expect(await screen.findByTestId("bar")).toBeTruthy();
    expect(container.querySelector("pages-progress")).toBeNull();
  });

  test("server render emits the Base UI bar, not an empty custom element", () => {
    const html = renderToString(<Progress aria-label="Storage" value={20} />);
    expect(html).toContain('role="progressbar"');
    expect(html).not.toContain("<pages-progress");
  });
});
