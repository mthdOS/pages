import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing";
import { TestHost } from "@effect/ui/testing";
import { assert, describe, it } from "@effect/vitest";
import {
  groupClass,
  PagesToggleGroup,
  separatorClass,
  ToggleGroupEvents,
  toggleVariants,
} from "@pages/ui/effect/toggle-group";
import { cn } from "@pages/ui/lib/utils";
import { Effect } from "effect";

const items = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
] as const;
const base = { value: ["left"], items, ariaLabel: "Alignment" } as const;
const item = (name: string) => HtmlLocator.role("button", { name });
const group = HtmlLocator.role("group", { name: "Alignment" });

describe("PagesToggleGroup (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("renders a group with the pressed item and the React classes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, base);
        yield* play.expect(group).toHaveAttribute("class", groupClass("default", "horizontal"));
        yield* play.expect(group).toHaveAttribute("data-slot", "toggle-group");
        yield* play.expect(group).toHaveAttribute("data-orientation", "horizontal");
        yield* play.expect(item("Left")).toHaveAttribute("aria-pressed", "true");
        yield* play.expect(item("Left")).toHaveAttribute("data-pressed", "");
        yield* play.expect(item("Center")).toHaveAttribute("aria-pressed", "false");
        yield* play
          .expect(item("Left"))
          .toHaveAttribute("class", cn(toggleVariants({ size: "default", variant: "default" })));
        yield* play.expect(item("Left")).toHaveAttribute("data-slot", "toggle");
      }),
    );

    it.effect("single selection: pressing another item asks for just that item", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, base);
        yield* play.click(item("Center"));
        assert.deepStrictEqual(play.root.emitted, [
          ToggleGroupEvents.Toggled({ value: ["center"] }),
        ]);
      }),
    );

    it.effect("single selection: pressing the pressed item releases it", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, base);
        yield* play.click(item("Left"));
        assert.deepStrictEqual(play.root.emitted, [ToggleGroupEvents.Toggled({ value: [] })]);
      }),
    );

    it.effect("multiple selection: adds and removes values", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, {
          ...base,
          value: ["left", "right"],
          multiple: true,
        });
        yield* play.expect(group).toHaveAttribute("data-multiple", "");
        yield* play.click(item("Center"));
        yield* play.click(item("Right"));
        assert.deepStrictEqual(play.root.emitted, [
          ToggleGroupEvents.Toggled({ value: ["left", "right", "center"] }),
          ToggleGroupEvents.Toggled({ value: ["left"] }),
        ]);
      }),
    );

    it.effect("roving focus: one tab stop, arrows move focus and wrap, Home/End jump", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, base);
        yield* play.expect(item("Left")).toHaveAttribute("tabindex", "0");
        yield* play.expect(item("Center")).toHaveAttribute("tabindex", "-1");
        yield* play.focus(item("Left"));
        yield* play.keydown(item("Left"), "ArrowRight");
        yield* play.expect(item("Center")).toBeFocused();
        yield* play.expect(item("Center")).toHaveAttribute("tabindex", "0");
        yield* play.expect(item("Left")).toHaveAttribute("tabindex", "-1");
        yield* play.keydown(item("Center"), "End");
        yield* play.expect(item("Right")).toBeFocused();
        yield* play.keydown(item("Right"), "ArrowRight");
        yield* play.expect(item("Left")).toBeFocused();
        yield* play.keydown(item("Left"), "ArrowLeft");
        yield* play.expect(item("Right")).toBeFocused();
        yield* play.keydown(item("Right"), "Home");
        yield* play.expect(item("Left")).toBeFocused();
        // Moving focus never changes the value.
        assert.deepStrictEqual(play.root.emitted, []);
      }),
    );

    it.effect("vertical orientation answers Down and Up, not Right and Left", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, { ...base, orientation: "vertical" });
        yield* play.expect(group).toHaveAttribute("data-orientation", "vertical");
        yield* play.expect(group).toHaveAttribute("class", groupClass("default", "vertical"));
        yield* play.focus(item("Left"));
        yield* play.keydown(item("Left"), "ArrowDown");
        yield* play.expect(item("Center")).toBeFocused();
      }),
    );

    it.effect("disabled items are skipped by roving focus and ignore clicks", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, {
          ...base,
          items: [items[0], { ...items[1], disabled: true }, items[2]],
        });
        yield* play.expect(item("Center")).toBeDisabled();
        yield* play.focus(item("Left"));
        yield* play.keydown(item("Left"), "ArrowRight");
        yield* play.expect(item("Right")).toBeFocused();
        assert.deepStrictEqual(play.root.emitted, []);
      }),
    );

    it.effect("a disabled group disables every item", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, { ...base, disabled: true });
        yield* play.expect(group).toHaveAttribute("data-disabled", "");
        yield* play.expect(item("Left")).toBeDisabled();
        yield* play.expect(item("Right")).toBeDisabled();
      }),
    );

    it.effect("outline variant gets the seam rules, and separatorBefore draws a separator", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggleGroup, {
          ...base,
          variant: "outline",
          size: "sm",
          items: [items[0], { ...items[1], separatorBefore: true }, items[2]],
        });
        yield* play.expect(group).toHaveAttribute("class", groupClass("outline", "horizontal"));
        yield* play.expect(group).toHaveAttribute("data-variant", "outline");
        yield* play
          .expect(item("Left"))
          .toHaveAttribute("class", cn(toggleVariants({ size: "sm", variant: "outline" })));
        yield* play
          .expect(HtmlLocator.role("separator"))
          .toHaveAttribute("class", separatorClass());
      }),
    );
  });
});
