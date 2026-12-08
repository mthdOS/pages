// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test } from "vitest";
import { Slider } from "@pages/ui/components/slider";

function Controlled({
  initial,
  ...props
}: { initial: number } & Partial<Parameters<typeof Slider>[0]>) {
  const [value, setValue] = useState(initial);
  return <Slider label="Volume" {...props} onChange={setValue} value={value} />;
}

// The handle stays visibility:hidden in jsdom until the edge alignment has measured it, so queries ask for hidden roles.
describe("Slider", () => {
  test("renders one labelled handle with the label and value in the row", () => {
    const { container } = render(<Controlled initial={40} />);
    expect(screen.getAllByRole("slider", { hidden: true })).toHaveLength(1);
    expect(container.querySelector("input[aria-label=Volume]")).toBeTruthy();
    expect(container.querySelector("[data-slot=slider-label]")?.textContent).toBe("Volume");
    expect(container.querySelector("[data-slot=slider-value]")?.textContent).toBe("40");
  });

  test("arrow keys step the value and report it through onChange", () => {
    const { container } = render(<Controlled initial={40} step={5} />);
    fireEvent.keyDown(screen.getByRole("slider", { hidden: true }), { key: "ArrowRight" });
    expect(container.querySelector("[data-slot=slider-value]")?.textContent).toBe("45");
  });

  test("the fill ends one gutter past the handle and empties at the minimum", () => {
    const { container, rerender } = render(<Slider onChange={() => {}} value={50} />);
    const fill = container.querySelector<HTMLElement>("[data-slot=slider-indicator]");
    expect(fill?.style.width).toContain("0.5 * (100%");
    expect(fill?.style.opacity).toBe("1");
    rerender(<Slider onChange={() => {}} value={0} />);
    expect(
      container.querySelector<HTMLElement>("[data-slot=slider-indicator]")?.style.opacity,
    ).toBe("0");
  });

  test("formatValue shapes the value and showValue hides it", () => {
    const { container, rerender } = render(
      <Slider formatValue={(v) => `${v}%`} onChange={() => {}} value={30} />,
    );
    expect(container.querySelector("[data-slot=slider-value]")?.textContent).toBe("30%");
    rerender(<Slider onChange={() => {}} showValue={false} value={30} />);
    expect(container.querySelector("[data-slot=slider-value]")).toBeNull();
  });

  test("disabled marks the root", () => {
    const { container } = render(<Slider disabled onChange={() => {}} value={30} />);
    expect(container.querySelector("[data-slot=slider]")?.hasAttribute("data-disabled")).toBe(true);
  });
});
