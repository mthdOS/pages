import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { Story, TestHost } from "effect/ui/testing";
import { assert, describe, it } from "@effect/vitest";
import { PagesInput, InputEvents, InputMessage, inputClass } from "@pages/ui/effect/input";
import { Effect } from "effect";

const box = HtmlLocator.role("textbox", { name: "Email" });
const base = { value: "", ariaLabel: "Email" } as const;

describe("PagesInput (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("renders a textbox with the React classes and slots", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesInput, base);
        yield* play.expect(box).toHaveAttribute("data-slot", "input");
        yield* play.expect(box).toHaveAttribute("class", inputClass("default"));
        yield* play.expect(box).toHaveValue("");
      }),
    );

    it.effect("asks to update with what the user typed", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesInput, base);
        yield* play.type(box, "a@b.co");
        assert.deepStrictEqual(play.root.emitted, [InputEvents.Updated({ value: "a@b.co" })]);
      }),
    );

    it.effect("is controlled: shows the value the owner passes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesInput, { ...base, value: "x@y.z" });
        yield* play.expect(box).toHaveValue("x@y.z");
      }),
    );

    it.effect("disabled sets the native attribute and data-disabled", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesInput, { ...base, disabled: true });
        yield* play.expect(box).toBeDisabled();
        yield* play.expect(box).toHaveAttribute("data-disabled", "");
      }),
    );

    it.effect("forwards id, name, type, placeholder and size", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesInput, {
          ...base,
          id: "email",
          name: "email",
          placeholder: "you@example.com",
          size: "lg",
          readOnly: true,
          required: true,
        });
        yield* play.expect(box).toHaveAttribute("id", "email");
        yield* play.expect(box).toHaveAttribute("name", "email");
        yield* play.expect(box).toHaveAttribute("placeholder", "you@example.com");
        yield* play.expect(box).toHaveAttribute("class", inputClass("lg"));
        yield* play.expect(box).toHaveAttribute("readonly", "");
        yield* play.expect(box).toHaveAttribute("required", "");
      }),
    );
  });

  it.effect("scene: a new value prop reaches the textbox", () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(PagesInput, base);
      scene
        .props({ ...base, value: "hi" })
        .expect(box)
        .toHaveValue("hi");
    }).pipe(Effect.scoped),
  );

  it.effect("story: update re-emits the typed value", () =>
    Effect.gen(function* () {
      const story = yield* Story.make(PagesInput, base);
      story
        .send(InputMessage.UpdatedInput({ value: "hi" }))
        .emitted(InputEvents.Updated({ value: "hi" }));
    }).pipe(Effect.scoped),
  );
});
