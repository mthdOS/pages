import { HtmlLocator, HtmlPlay, HtmlScene } from "@effect/ui/html/testing";
import { Locator, Story, TestHost } from "@effect/ui/testing";
import { Checkbox } from "@effect/ui-kit/Checkbox";
import { assert, describe, it } from "@effect/vitest";
import {
  CheckboxEvents,
  CheckboxMessage,
  PagesCheckbox,
  indicatorClass,
  rootClass,
} from "@pages/ui/effect/checkbox";
import { Effect } from "effect";

const box = HtmlLocator.role("checkbox", { name: "Terms" });
const indicator = Locator.attr("data-slot", "checkbox-indicator");
const glyph = Locator.inside(indicator, Locator.tag("path"));
const base = { checked: false, ariaLabel: "Terms" } as const;

describe("PagesCheckbox (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("renders an unticked checkbox with role, aria and the React classes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, base);
        yield* play.expect(box).toHaveAttribute("aria-checked", "false");
        yield* play.expect(box).toHaveAttribute("data-unchecked", "");
        yield* play.expect(box).toHaveAttribute("data-slot", "checkbox");
        yield* play.expect(box).toHaveAttribute("class", rootClass());
        yield* play.expect(box).toHaveAttribute("type", "button");
        // Base UI mounts the indicator only while ticked or mixed.
        yield* play.expect(indicator).toBeAbsent();
      }),
    );

    it.effect("ticked: draws the indicator with the check glyph", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, { ...base, checked: true });
        yield* play.expect(box).toHaveAttribute("aria-checked", "true");
        yield* play.expect(indicator).toHaveAttribute("class", indicatorClass);
        yield* play.expect(indicator).toHaveAttribute("data-checked", "");
        yield* play.expect(glyph).toHaveAttribute("d", "M5.252 12.7 10.2 18.63 18.748 5.37");
      }),
    );

    it.effect("indeterminate: aria-checked=mixed, data-indeterminate and the dash glyph", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, { ...base, indeterminate: true });
        yield* play.expect(box).toHaveAttribute("aria-checked", "mixed");
        yield* play.expect(box).toHaveAttribute("data-indeterminate", "");
        // As in Base UI, neither data-checked nor data-unchecked while mixed.
        yield* play.expect(box).toHaveAttribute("data-checked", false);
        yield* play.expect(box).toHaveAttribute("data-unchecked", false);
        yield* play.expect(glyph).toHaveAttribute("d", "M5.252 12h13.496");
      }),
    );

    it.effect("asks to tick when clicked; the owner keeps the value", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, base);
        yield* play.click(box);
        assert.deepStrictEqual(play.root.emitted, [CheckboxEvents.Toggled({ checked: true })]);
        yield* play.expect(box).toHaveAttribute("aria-checked", "false");
      }),
    );

    it.effect("Enter does not toggle, as on a native checkbox", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, base);
        yield* play.keydown(box, "Enter");
        assert.deepStrictEqual(play.root.emitted, []);
      }),
    );

    it.effect("disabled: native disabled and data-disabled, no event", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, { ...base, disabled: true });
        yield* play.expect(box).toBeDisabled();
        yield* play.expect(box).toHaveAttribute("data-disabled", "");
        assert.strictEqual(play.root.emitted.length, 0);
      }),
    );

    it.effect("read-only stays enabled and focusable but never asks for a change", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, { ...base, readOnly: true });
        yield* play.expect(box).toHaveAttribute("aria-readonly", "true");
        yield* play.expect(box).toBeDisabled(false);
        yield* play.click(box);
        assert.deepStrictEqual(play.root.emitted, []);
      }),
    );

    it.effect("forwards id, className, aria-invalid and aria-describedby", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesCheckbox, {
          ...base,
          id: "terms",
          className: "ms-2",
          ariaInvalid: "true",
          ariaDescribedby: "terms-help",
        });
        yield* play.expect(box).toHaveAttribute("id", "terms");
        yield* play.expect(box).toHaveAttribute("class", rootClass("ms-2"));
        yield* play.expect(box).toHaveAttribute("aria-invalid", "true");
        yield* play.expect(box).toHaveAttribute("aria-describedby", "terms-help");
      }),
    );

    it.effect("submits value when ticked and uncheckedValue when not", () =>
      Effect.gen(function* () {
        const hidden = Locator.and(Locator.tag("input"), Locator.attr("name", "terms"));
        const ticked = yield* HtmlPlay.make(PagesCheckbox, {
          ...base,
          checked: true,
          name: "terms",
          value: "yes",
        });
        yield* ticked.expect(hidden).toHaveAttribute("value", "yes");
        const unticked = yield* HtmlPlay.make(PagesCheckbox, {
          ...base,
          name: "terms",
          uncheckedValue: "no",
        });
        yield* unticked.expect(hidden).toHaveAttribute("value", "no");
      }),
    );
  });

  it.effect("scene: turns the kit checkbox's Toggled into its own event", () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(PagesCheckbox, base);
      scene
        .childEmit(Checkbox, { _tag: "Toggled", checked: true })
        .emitted(CheckboxEvents.Toggled({ checked: true }))
        .props({ ...base, checked: true })
        .expect(box)
        .toHaveAttribute("aria-checked", "true");
    }).pipe(Effect.scoped),
  );

  it.effect("story: update re-emits the requested value", () =>
    Effect.gen(function* () {
      const story = yield* Story.make(PagesCheckbox, base);
      story
        .send(CheckboxMessage.ToggledCheckbox({ checked: false }))
        .emitted(CheckboxEvents.Toggled({ checked: false }));
    }).pipe(Effect.scoped),
  );
});
