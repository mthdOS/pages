// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { Switch } from "@pages/ui/components/switch";

describe("Switch adapter", () => {
  test("mounts the Effect element after hydration and reports toggles", async () => {
    const onCheckedChange = vi.fn();
    const { container } = render(
      <Switch aria-label="Notify" checked={false} onCheckedChange={onCheckedChange} />,
    );

    const control = await screen.findByRole("switch", { name: "Notify" });
    expect(container.querySelector("pages-switch")).not.toBeNull();
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.getAttribute("data-slot")).toBe("switch");

    fireEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
    // Controlled: the owner has not accepted the change, so the switch stays off.
    expect(control.getAttribute("aria-checked")).toBe("false");
  });

  test("follows a controlled checked prop", async () => {
    const { rerender } = render(<Switch aria-label="Notify" checked={false} />);
    const control = await screen.findByRole("switch", { name: "Notify" });
    rerender(<Switch aria-label="Notify" checked />);
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
  });

  test("keeps its own state when uncontrolled", async () => {
    render(<Switch aria-label="Notify" defaultChecked={false} />);
    const control = await screen.findByRole("switch", { name: "Notify" });
    fireEvent.click(control);
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
  });

  test("a label with htmlFor toggles it, as with Base UI", async () => {
    const onCheckedChange = vi.fn();
    render(
      <label htmlFor="favicons">
        Show favicons
        <Switch id="favicons" checked={false} onCheckedChange={onCheckedChange} />
      </label>,
    );
    await screen.findByRole("switch");
    fireEvent.click(screen.getByText("Show favicons"));
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  test("does not toggle when disabled", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch aria-label="Notify" checked={false} disabled onCheckedChange={onCheckedChange} />,
    );
    const control = await screen.findByRole("switch", { name: "Notify" });
    fireEvent.click(control);
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(control.hasAttribute("disabled")).toBe(true);
  });

  test("keeps the Base UI implementation for props the Effect element cannot carry", async () => {
    const { container } = render(<Switch aria-label="Notify" data-testid="sw" checked={false} />);
    expect(await screen.findByTestId("sw")).toBeTruthy();
    expect(container.querySelector("pages-switch")).toBeNull();
  });

  test("keeps the Base UI implementation when the handler reads event details", async () => {
    const handler = vi.fn((_checked: boolean, _details: unknown) => {});
    const { container } = render(
      <Switch aria-label="Notify" checked={false} onCheckedChange={handler as never} />,
    );
    fireEvent.click(await screen.findByRole("switch"));
    expect(container.querySelector("pages-switch")).toBeNull();
    expect(handler.mock.calls[0]?.[1]).toBeDefined();
  });

  test("server render emits the Base UI switch, not an empty custom element", () => {
    const html = renderToString(<Switch aria-label="Notify" checked />);
    expect(html).toContain('role="switch"');
    expect(html).not.toContain("<pages-switch");
  });
});
