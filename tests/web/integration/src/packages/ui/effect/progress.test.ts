import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { describe, it } from "@effect/vitest";
import { PagesProgress, indicatorClass, rootClass, trackClass } from "@pages/ui/effect/progress";
import { Effect } from "effect";

const bar = HtmlLocator.role("progressbar", { name: "Storage" });
const base = { value: 40, ariaLabel: "Storage" } as const;

describe("PagesProgress (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("reports the value and carries the React classes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesProgress, base);
        yield* play.expect(bar).toHaveAttribute("aria-valuenow", "40");
        yield* play.expect(bar).toHaveAttribute("aria-valuemin", "0");
        yield* play.expect(bar).toHaveAttribute("aria-valuemax", "100");
        yield* play.expect(bar).toHaveAttribute("class", rootClass());
      }),
    );

    it.effect("merges a caller className and honours min and max", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesProgress, {
          ...base,
          value: 5,
          min: 0,
          max: 10,
          className: "w-40",
        });
        yield* play.expect(bar).toHaveAttribute("class", rootClass("w-40"));
        yield* play.expect(bar).toHaveAttribute("aria-valuemax", "10");
        yield* play.expect(bar).toHaveAttribute("aria-valuetext", "50%");
      }),
    );

    it.effect("draws a track and an indicator with the React classes", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesProgress, base);
        yield* play
          .expect(Locator.attr("data-slot", "progress-track"))
          .toHaveAttribute("class", trackClass());
        yield* play
          .expect(Locator.attr("data-slot", "progress-indicator"))
          .toHaveAttribute("class", indicatorClass());
      }),
    );
  });

  it.effect("scene: new props move the reported value", () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(PagesProgress, base);
      scene
        .props({ ...base, value: 90 })
        .expect(bar)
        .toHaveAttribute("aria-valuenow", "90");
    }).pipe(Effect.scoped),
  );
});
