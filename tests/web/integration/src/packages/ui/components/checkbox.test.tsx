// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { Checkbox, CheckboxReact } from "@pages/ui/components/checkbox";
import { CheckboxGroup } from "@pages/ui/components/checkbox-group";
import { Field, FieldDescription, FieldLabel } from "@pages/ui/components/field";
import { indicatorClass, rootClass } from "@pages/ui/effect/checkbox";

type CheckboxComponent = (props: React.ComponentProps<typeof CheckboxReact>) => React.ReactElement;

// The same behaviour runs against the Base UI checkbox and the adapter's Effect path; each case
// also checks that the implementation under test is the one that rendered.
const implementations: ReadonlyArray<{
  readonly name: string;
  readonly Component: CheckboxComponent;
  readonly element: "present" | "absent";
}> = [
  { name: "Base UI (CheckboxReact)", Component: CheckboxReact, element: "absent" },
  { name: "Effect UI (Checkbox adapter)", Component: Checkbox, element: "present" },
];

const formEntries = (form: HTMLFormElement) => [...new FormData(form).entries()];

describe.each(implementations)("Checkbox contract: $name", ({ Component, element }) => {
  async function setup(ui: React.ReactElement) {
    const view = render(ui);
    const control = await screen.findByRole("checkbox");
    expect(view.container.querySelector("pages-checkbox") === null).toBe(element === "absent");
    return { ...view, control };
  }

  test("renders the shared classes, slot and an unticked state without an indicator", async () => {
    const { container, control } = await setup(<Component aria-label="Terms" className="ms-2" />);
    expect(control.getAttribute("class")).toBe(rootClass("ms-2"));
    expect(control.getAttribute("data-slot")).toBe("checkbox");
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.hasAttribute("data-unchecked")).toBe(true);
    expect(container.querySelector('[data-slot="checkbox-indicator"]')).toBeNull();
  });

  test("ticked: indicator with the check glyph", async () => {
    const { container, control } = await setup(<Component aria-label="Terms" checked />);
    expect(control.getAttribute("aria-checked")).toBe("true");
    const indicator = container.querySelector('[data-slot="checkbox-indicator"]');
    expect(indicator?.getAttribute("class")).toBe(indicatorClass);
    expect(indicator?.hasAttribute("data-checked")).toBe(true);
    expect(indicator?.querySelector("path")?.getAttribute("d")).toBe(
      "M5.252 12.7 10.2 18.63 18.748 5.37",
    );
  });

  test("indeterminate: mixed, data-indeterminate, no checked/unchecked, dash glyph", async () => {
    const { container, control } = await setup(<Component aria-label="Terms" indeterminate />);
    expect(control.getAttribute("aria-checked")).toBe("mixed");
    expect(control.hasAttribute("data-indeterminate")).toBe(true);
    expect(control.hasAttribute("data-checked")).toBe(false);
    expect(control.hasAttribute("data-unchecked")).toBe(false);
    expect(
      container.querySelector('[data-slot="checkbox-indicator"] path')?.getAttribute("d"),
    ).toBe("M5.252 12h13.496");
  });

  test("uncontrolled: a click ticks it and reports the new value", async () => {
    const onCheckedChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Terms" defaultChecked={false} onCheckedChange={onCheckedChange} />,
    );
    fireEvent.click(control);
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
  });

  test("controlled: reports the request and follows the checked prop only", async () => {
    const onCheckedChange = vi.fn();
    const { control, rerender } = await setup(
      <Component aria-label="Terms" checked={false} onCheckedChange={onCheckedChange} />,
    );
    fireEvent.click(control);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    expect(control.getAttribute("aria-checked")).toBe("false");
    rerender(<Component aria-label="Terms" checked onCheckedChange={onCheckedChange} />);
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
  });

  test("disabled: no change, data-disabled", async () => {
    const onCheckedChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Terms" disabled onCheckedChange={onCheckedChange} />,
    );
    fireEvent.click(control);
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(control.hasAttribute("data-disabled")).toBe(true);
  });

  test("read-only: aria-readonly, no change", async () => {
    const onCheckedChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Terms" readOnly onCheckedChange={onCheckedChange} />,
    );
    fireEvent.click(control);
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(control.getAttribute("aria-readonly")).toBe("true");
  });

  test("a wrapping label names it and toggles it", async () => {
    const onCheckedChange = vi.fn();
    await setup(
      <label>
        <Component checked={false} onCheckedChange={onCheckedChange} />
        <span>Accept terms</span>
      </label>,
    );
    expect(screen.getByRole("checkbox", { name: "Accept terms" })).toBeTruthy();
    fireEvent.click(screen.getByText("Accept terms"));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
  });

  test("a label with htmlFor names it and toggles it", async () => {
    const onCheckedChange = vi.fn();
    await setup(
      <>
        <label htmlFor="terms">Accept terms</label>
        <Component id="terms" checked={false} onCheckedChange={onCheckedChange} />
      </>,
    );
    expect(screen.getByRole("checkbox", { name: "Accept terms" })).toBeTruthy();
    fireEvent.click(screen.getByText("Accept terms"));
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    // By attribute: jsdom matches `#id` through the `id` property, which the custom element defines.
    expect(document.querySelectorAll('[id="terms"]')).toHaveLength(1);
  });

  test("aria-invalid and aria-describedby reach the control", async () => {
    const { control } = await setup(
      <>
        <Component aria-label="Terms" aria-invalid aria-describedby="terms-help" />
        <p id="terms-help">Required to continue</p>
      </>,
    );
    expect(control.getAttribute("aria-invalid")).toBe("true");
    expect(control.getAttribute("aria-describedby")).toBe("terms-help");
  });

  test("form: submits value when ticked, uncheckedValue when not, nothing when disabled", async () => {
    const { container, control } = await setup(
      <form>
        <Component aria-label="Terms" name="terms" value="yes" uncheckedValue="no" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(formEntries(form)).toEqual([["terms", "no"]]);
    fireEvent.click(control);
    await waitFor(() => expect(formEntries(form)).toEqual([["terms", "yes"]]));

    const disabled = render(
      <form>
        <Component aria-label="Off" name="off" defaultChecked disabled />
      </form>,
    );
    await screen.findByRole("checkbox", { name: "Off" });
    expect(formEntries(disabled.container.querySelector("form") as HTMLFormElement)).toEqual([]);
  });

  test("form: a native reset clears the submitted value of an uncontrolled checkbox", async () => {
    const { container, control } = await setup(
      <form>
        <Component aria-label="Terms" name="terms" defaultChecked={false} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    fireEvent.click(control);
    await waitFor(() => expect(formEntries(form)).toEqual([["terms", "on"]]));
    form.reset();
    await waitFor(() => expect(formEntries(form)).toEqual([]));
  });

  test("form: Enter submits the form through its default button and does not toggle", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const onCheckedChange = vi.fn();
    const { control } = await setup(
      <form onSubmit={onSubmit}>
        <Component aria-label="Terms" checked={false} onCheckedChange={onCheckedChange} />
        <button type="submit">Send</button>
      </form>,
    );
    fireEvent.keyDown(control, { key: "Enter" });
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe("Checkbox adapter routing", () => {
  test("server render emits the Base UI checkbox, not an empty custom element", () => {
    const html = renderToString(<Checkbox aria-label="Terms" checked />);
    expect(html).toContain('role="checkbox"');
    expect(html).not.toContain("<pages-checkbox");
  });

  test("required keeps Base UI, whose hidden input blocks submission while unticked", async () => {
    const { container } = render(
      <form>
        <Checkbox aria-label="Terms" name="terms" required />
      </form>,
    );
    await screen.findByRole("checkbox");
    expect(container.querySelector("pages-checkbox")).toBeNull();
    expect((container.querySelector("form") as HTMLFormElement).checkValidity()).toBe(false);
  });

  test("props the element cannot carry keep Base UI", async () => {
    const handler = vi.fn((_checked: boolean, _details: unknown) => {});
    const { container } = render(
      <>
        <Checkbox aria-label="A" data-testid="a" />
        <Checkbox aria-label="B" onCheckedChange={handler as never} />
        <Checkbox aria-label="C" render={<span />} />
      </>,
    );
    await screen.findByTestId("a");
    fireEvent.click(screen.getByRole("checkbox", { name: "B" }));
    expect(container.querySelector("pages-checkbox")).toBeNull();
    expect(handler.mock.calls[0]?.[1]).toBeDefined();
  });

  test("inside a Field: Base UI, with the label, description and validity wired", async () => {
    const { container } = render(
      <Field invalid>
        <FieldLabel>Accept terms</FieldLabel>
        <Checkbox />
        <FieldDescription>Required to continue</FieldDescription>
      </Field>,
    );
    const control = await screen.findByRole("checkbox", { name: "Accept terms" });
    expect(container.querySelector("pages-checkbox")).toBeNull();
    expect(control.getAttribute("aria-invalid")).toBe("true");
    const description = screen.getByText("Required to continue");
    expect(control.getAttribute("aria-describedby")).toContain(description.id);
    fireEvent.click(screen.getByText("Accept terms"));
    await waitFor(() => expect(control.getAttribute("aria-checked")).toBe("true"));
  });

  test("inside a CheckboxGroup: Base UI, so the group decides checked", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <CheckboxGroup aria-label="Topics" defaultValue={["news"]} onValueChange={onValueChange}>
        <Checkbox aria-label="News" value="news" />
        <Checkbox aria-label="Sport" value="sport" />
      </CheckboxGroup>,
    );
    const news = await screen.findByRole("checkbox", { name: "News" });
    expect(container.querySelector("pages-checkbox")).toBeNull();
    expect(news.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("checkbox", { name: "Sport" }));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(["news", "sport"]);
  });
});
