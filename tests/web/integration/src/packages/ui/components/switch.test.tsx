// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { Field, FieldDescription, FieldLabel } from "@pages/ui/components/field";
import { Switch, SwitchReact } from "@pages/ui/components/switch";
import { rootClass, thumbClass } from "@pages/ui/effect/switch";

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

type SwitchComponent = (props: React.ComponentProps<typeof SwitchReact>) => React.ReactElement;

// The same behaviour runs against the Base UI switch and the adapter's Effect path; each case also
// checks that the implementation under test is the one that rendered.
const implementations: ReadonlyArray<{
  readonly name: string;
  readonly Component: SwitchComponent;
  readonly element: "present" | "absent";
}> = [
  { name: "Base UI (SwitchReact)", Component: SwitchReact, element: "absent" },
  { name: "Effect UI (Switch adapter)", Component: Switch, element: "present" },
];

const formEntries = (form: HTMLFormElement) => [...new FormData(form).entries()];

describe.each(implementations)("Switch contract: $name", ({ Component, element }) => {
  async function setup(ui: React.ReactElement) {
    const view = render(ui);
    const control = await screen.findByRole("switch");
    expect(view.container.querySelector("pages-switch") === null).toBe(element === "absent");
    return { ...view, control };
  }

  test("root and thumb classes match the Effect component's", async () => {
    const { container, control } = await setup(<Component aria-label="Notify" className="ms-2" />);
    expect(control.getAttribute("class")).toBe(rootClass("ms-2"));
    expect(container.querySelector('[data-slot="switch-thumb"]')?.getAttribute("class")).toBe(
      thumbClass,
    );
  });

  test("a wrapping label names it and toggles it", async () => {
    const onCheckedChange = vi.fn();
    await setup(
      <label>
        <span>Show favicons</span>
        <Component checked={false} onCheckedChange={onCheckedChange} />
      </label>,
    );
    expect(screen.getByRole("switch", { name: "Show favicons" })).toBeTruthy();
    fireEvent.click(screen.getByText("Show favicons"));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
  });

  test("aria-describedby reaches the control", async () => {
    const { control } = await setup(
      <>
        <Component aria-label="Notify" aria-describedby="notify-help" />
        <p id="notify-help">Sends a daily digest</p>
      </>,
    );
    expect(control.getAttribute("aria-describedby")).toBe("notify-help");
  });

  test("form: submits value when on, uncheckedValue when off, nothing when disabled", async () => {
    const { container, control } = await setup(
      <form>
        <Component aria-label="Notify" name="notify" value="yes" uncheckedValue="no" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(formEntries(form)).toEqual([["notify", "no"]]);
    fireEvent.click(control);
    await waitFor(() => expect(formEntries(form)).toEqual([["notify", "yes"]]));

    const disabled = render(
      <form>
        <Component aria-label="Off" name="off" defaultChecked disabled />
      </form>,
    );
    await screen.findByRole("switch", { name: "Off" });
    expect(formEntries(disabled.container.querySelector("form") as HTMLFormElement)).toEqual([]);
  });

  test("form: a native reset clears the submitted value of an uncontrolled switch", async () => {
    const { container, control } = await setup(
      <form>
        <Component aria-label="Notify" name="notify" defaultChecked={false} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    fireEvent.click(control);
    await waitFor(() => expect(formEntries(form)).toEqual([["notify", "on"]]));
    form.reset();
    await waitFor(() => expect(formEntries(form)).toEqual([]));
  });

  test("form: Enter does not submit the form", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const { control } = await setup(
      <form onSubmit={onSubmit}>
        <Component aria-label="Notify" checked={false} />
        <button type="submit">Send</button>
      </form>,
    );
    fireEvent.keyDown(control, { key: "Enter" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("Switch adapter routing", () => {
  test("required keeps Base UI, whose hidden input blocks submission while off", async () => {
    const { container } = render(
      <form>
        <Switch aria-label="Notify" name="notify" required />
      </form>,
    );
    await screen.findByRole("switch");
    expect(container.querySelector("pages-switch")).toBeNull();
    expect((container.querySelector("form") as HTMLFormElement).checkValidity()).toBe(false);
  });

  test("inside a Field: Base UI, with the label, description and validity wired", async () => {
    const { container } = render(
      <Field invalid>
        <FieldLabel>Notify me</FieldLabel>
        <Switch />
        <FieldDescription>Sends a daily digest</FieldDescription>
      </Field>,
    );
    const control = await screen.findByRole("switch", { name: "Notify me" });
    expect(container.querySelector("pages-switch")).toBeNull();
    expect(control.getAttribute("aria-invalid")).toBe("true");
    const description = screen.getByText("Sends a daily digest");
    expect(control.getAttribute("aria-describedby")).toContain(description.id);
    fireEvent.click(screen.getByText("Notify me"));
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
  });
});
