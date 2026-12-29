// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { Field, FieldLabel } from "@pages/ui/components/field";
import { Input, InputReact } from "@pages/ui/components/input";
import { inputClass, inputControlClass } from "@pages/ui/effect/input";

type InputComponent = (props: React.ComponentProps<typeof InputReact>) => React.ReactElement;

const implementations: ReadonlyArray<{
  readonly name: string;
  readonly Component: InputComponent;
  readonly element: "present" | "absent";
}> = [
  { name: "Base UI (InputReact)", Component: InputReact, element: "absent" },
  { name: "Effect UI (Input adapter)", Component: Input, element: "present" },
];

const formEntries = (form: HTMLFormElement) => [...new FormData(form).entries()];

describe.each(implementations)("Input contract: $name", ({ Component, element }) => {
  async function setup(ui: React.ReactElement) {
    const view = render(ui);
    const control = (await screen.findByRole("textbox")) as HTMLInputElement;
    expect(view.container.querySelector("pages-input") === null).toBe(element === "absent");
    return { ...view, control };
  }

  test("input and wrapper classes match the Effect component's", async () => {
    const { container, control } = await setup(
      <Component aria-label="Email" className="w-40" size="lg" />,
    );
    expect(control.getAttribute("class")).toBe(inputClass("lg"));
    expect(control.getAttribute("data-slot")).toBe("input");
    const wrapper = container.querySelector('[data-slot="input-control"]');
    expect(wrapper?.getAttribute("class")).toBe(inputControlClass(false, "w-40"));
    expect(wrapper?.getAttribute("data-size")).toBe("lg");
  });

  test("unstyled drops the control surface", async () => {
    const { container } = await setup(<Component aria-label="Email" unstyled />);
    expect(container.querySelector('[data-slot="input-control"]')?.hasAttribute("class")).toBe(
      false,
    );
  });

  test("forwards native attributes", async () => {
    const { control } = await setup(
      <Component
        aria-describedby="help"
        aria-label="Email"
        id="email"
        name="email"
        placeholder="you@example.com"
        required
      />,
    );
    expect(control.id).toBe("email");
    expect(control.name).toBe("email");
    expect(control.placeholder).toBe("you@example.com");
    expect(control.required).toBe(true);
    expect(control.getAttribute("aria-describedby")).toBe("help");
  });

  test("controlled: reports typing and keeps the owner's value", async () => {
    const onValueChange = vi.fn();
    const { control } = await setup(
      <Component aria-label="Email" value="a" onValueChange={onValueChange} />,
    );
    fireEvent.input(control, { target: { value: "ab" } });
    await waitFor(() => expect(onValueChange).toHaveBeenCalled());
    expect(onValueChange.mock.calls[0]?.[0]).toBe("ab");
  });

  test("controlled: follows a new value prop", async () => {
    const { control, rerender } = await setup(<Component aria-label="Email" value="a" />);
    rerender(<Component aria-label="Email" value="b" />);
    await waitFor(() => expect(control.value).toBe("b"));
  });

  test("uncontrolled: starts at defaultValue and keeps what the user types", async () => {
    const { control } = await setup(<Component aria-label="Email" defaultValue="start" />);
    expect(control.value).toBe("start");
    fireEvent.input(control, { target: { value: "typed" } });
    await waitFor(() => expect(control.value).toBe("typed"));
  });

  test("disabled is not editable and not submitted", async () => {
    const { container, control } = await setup(
      <form>
        <Component aria-label="Email" defaultValue="x" disabled name="email" />
      </form>,
    );
    expect(control.disabled).toBe(true);
    expect(formEntries(container.querySelector("form") as HTMLFormElement)).toEqual([]);
  });

  test("form: submits the typed value and a native reset returns to defaultValue", async () => {
    const { container, control } = await setup(
      <form>
        <Component aria-label="Email" defaultValue="a" name="email" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(formEntries(form)).toEqual([["email", "a"]]);
    fireEvent.input(control, { target: { value: "b" } });
    await waitFor(() => expect(formEntries(form)).toEqual([["email", "b"]]));
    form.reset();
    await waitFor(() => expect(formEntries(form)).toEqual([["email", "a"]]));
  });

  test("a label with htmlFor names it", async () => {
    await setup(
      <>
        <label htmlFor="e">Email address</label>
        <Component id="e" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Email address" })).toBeTruthy();
  });
});

describe("Input adapter routing", () => {
  test("server render emits the Base UI input, not an empty custom element", () => {
    const html = renderToString(<Input aria-label="Email" value="x" />);
    expect(html).toContain('data-slot="input"');
    expect(html).not.toContain("<pages-input");
  });

  test.each([
    ["onChange", { onChange: () => {} }],
    ["data-*", { "data-testid": "x" }],
    ["numeric value", { value: 3 }],
    ["autoFocus", { autoFocus: true }],
  ])("%s keeps Base UI", async (_name, extra) => {
    const { container } = render(<Input aria-label="Email" {...(extra as object)} />);
    await screen.findByRole("textbox");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container.querySelector("pages-input")).toBeNull();
  });

  test("keeps Base UI when onValueChange reads event details", async () => {
    const handler = vi.fn((_value: string, _details: unknown) => {});
    const { container } = render(
      <Input aria-label="Email" defaultValue="" onValueChange={handler as never} />,
    );
    const control = await screen.findByRole("textbox");
    fireEvent.change(control, { target: { value: "z" } });
    expect(container.querySelector("pages-input")).toBeNull();
    expect(handler.mock.calls[0]?.[1]).toBeDefined();
  });

  test("a ref keeps Base UI and receives the input", async () => {
    const ref = { current: null as HTMLInputElement | null };
    const { container } = render(<Input aria-label="Email" ref={ref} />);
    await screen.findByRole("textbox");
    expect(container.querySelector("pages-input")).toBeNull();
    expect(ref.current?.tagName).toBe("INPUT");
  });

  test("inside a Field: Base UI, labelled by the Field", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input />
      </Field>,
    );
    await screen.findByRole("textbox", { name: "Email" });
    expect(container.querySelector("pages-input")).toBeNull();
  });
});
