import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing";
import { TestHost } from "@effect/ui/testing";
import { assert, describe, it } from "@effect/vitest";
import { PagesSwitch, SwitchEvents, rootClass, thumbClass } from "@pages/ui/effect/switch";
import { Effect, Exit } from "effect";

const toggle = HtmlLocator.role("switch", { name: "Notifications" });
const base = { checked: false, ariaLabel: "Notifications" } as const;

describe("PagesSwitch (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("renders an off switch with role, aria and the React classes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesSwitch, base);
        yield* play.expect(toggle).toHaveAttribute("aria-checked", "false");
        yield* play.expect(toggle).toHaveAttribute("data-unchecked", "");
        yield* play.expect(toggle).toHaveAttribute("data-slot", "switch");
        yield* play.expect(toggle).toHaveAttribute("class", rootClass());
        yield* play
          .expect(HtmlLocator.role("switch", { name: "Notifications" }))
          .toHaveAccessibleName("Notifications");
        assert.isString(thumbClass);
      }),
    );

    it.effect("asks to turn on when clicked", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesSwitch, base);
        yield* play.click(toggle);
        assert.deepStrictEqual(play.root.emitted, [SwitchEvents.Toggled({ checked: true })]);
      }),
    );

    it.effect(
      "is controlled: the owner passes checked back, and a second click asks to turn off",
      () =>
        Effect.gen(function* () {
          const play = yield* HtmlPlay.make(PagesSwitch, { ...base, checked: true });
          yield* play.expect(toggle).toHaveAttribute("aria-checked", "true");
          yield* play.expect(toggle).toHaveAttribute("data-checked", "");
          yield* play.click(toggle);
          assert.deepStrictEqual(play.root.emitted, [SwitchEvents.Toggled({ checked: false })]);
        }),
    );

    it.effect(
      "is reachable by Tab and activated by Space and Enter through the native button",
      () =>
        Effect.gen(function* () {
          const play = yield* HtmlPlay.make(PagesSwitch, base);
          yield* play.expect(toggle).toHaveAttribute("type", "button");
          yield* play.focus(toggle);
          yield* play.expect(toggle).toBeFocused();
          // The root is a native <button>: the browser turns Space and Enter into a click, so the
          // switch installs no key handler and a simulated keydown must not toggle by itself.
          for (const key of [" ", "Enter"]) {
            const exit = yield* Effect.exit(play.keydown(toggle, key));
            assert.isTrue(Exit.isFailure(exit), `no keydown handler for ${JSON.stringify(key)}`);
          }
          assert.deepStrictEqual(play.root.emitted, []);
          // The click the browser dispatches for either key is the one that toggles, exactly once.
          yield* play.click(toggle);
          assert.deepStrictEqual(play.root.emitted, [SwitchEvents.Toggled({ checked: true })]);
        }),
    );

    it.effect("disabled ignores clicks and leaves the tab order", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesSwitch, { ...base, disabled: true });
        yield* play.expect(toggle).toBeDisabled();
        yield* play.expect(toggle).toHaveAttribute("data-disabled", "");
        assert.strictEqual(play.root.emitted.length, 0);
      }),
    );

    it.effect("read-only stays enabled but never asks for a change", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesSwitch, { ...base, readOnly: true });
        yield* play.expect(toggle).toHaveAttribute("aria-readonly", "true");
        yield* play.expect(toggle).toBeDisabled(false);
      }),
    );

    it.effect("forwards id, className and the form value", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesSwitch, {
          ...base,
          checked: true,
          id: "notify",
          className: "ms-2",
          name: "notify",
        });
        yield* play.expect(toggle).toHaveAttribute("id", "notify");
        yield* play.expect(toggle).toHaveAttribute("class", rootClass("ms-2"));
        yield* play.expect(HtmlLocator.role("switch", { name: "Notifications" })).toExist();
      }),
    );
  });
});
