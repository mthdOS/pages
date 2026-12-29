import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { assert, describe, it } from "@effect/vitest";
import { PagesToggle, ToggleEvents, toggleClass } from "@pages/ui/effect/toggle";
import { SLOT_ATTRIBUTE } from "@pages/ui/lib/slot";
import { Effect } from "effect";

const button = HtmlLocator.role("button", { name: "Bold" });
const base = { pressed: false, ariaLabel: "Bold" } as const;

describe("PagesToggle (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("renders an unpressed button with aria and the React classes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggle, base);
        yield* play.expect(button).toHaveAttribute("aria-pressed", "false");
        yield* play.expect(button).toHaveAttribute("type", "button");
        yield* play.expect(button).toHaveAttribute("data-slot", "toggle");
        yield* play.expect(button).toHaveAttribute("class", toggleClass());
      }),
    );

    it.effect("carries variant, size and a caller className", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggle, {
          ...base,
          variant: "outline",
          size: "lg",
          className: "ms-2",
        });
        yield* play.expect(button).toHaveAttribute("class", toggleClass("outline", "lg", "ms-2"));
      }),
    );

    it.effect("marks the button as the children slot and leaves it empty", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggle, base);
        yield* play
          .expect(Locator.attr(SLOT_ATTRIBUTE, "children"))
          .toHaveAttribute("data-slot", "toggle");
      }),
    );

    it.effect("asks to press when clicked, and to release when pressed", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggle, base);
        yield* play.click(button);
        assert.deepStrictEqual(play.root.emitted, [ToggleEvents.Toggled({ pressed: true })]);
        const pressed = yield* HtmlPlay.make(PagesToggle, { ...base, pressed: true });
        yield* pressed.expect(button).toHaveAttribute("data-pressed", "");
        yield* pressed.click(button);
        assert.deepStrictEqual(pressed.root.emitted, [ToggleEvents.Toggled({ pressed: false })]);
      }),
    );

    it.effect("disabled ignores clicks", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesToggle, { ...base, disabled: true });
        yield* play.expect(button).toBeDisabled();
        yield* play.expect(button).toHaveAttribute("data-disabled", "");
        assert.strictEqual(play.root.emitted.length, 0);
      }),
    );
  });
});
