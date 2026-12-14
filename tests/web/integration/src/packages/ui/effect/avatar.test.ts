import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { describe, it } from "@effect/vitest";
import { PagesAvatar, fallbackClass, rootClass } from "@pages/ui/effect/avatar";
import { SLOT_ATTRIBUTE } from "@pages/ui/lib/slot";
import { Effect } from "effect";

const root = Locator.attr("data-slot", "avatar");
const fallback = Locator.attr("data-slot", "avatar-fallback");

describe("PagesAvatar (Effect UI)", () => {
  it.layer(TestHost.layer(), { buildPerTest: true })("play", (it) => {
    it.effect("draws the root and the fallback slot while there is no image", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesAvatar, {
          hasFallback: true,
          className: "size-10",
          fallbackClassName: "bg-primary",
        });
        yield* play.expect(root).toHaveAttribute("class", rootClass("size-10"));
        yield* play.expect(fallback).toHaveAttribute("class", fallbackClass("bg-primary"));
        yield* play.expect(fallback).toHaveAttribute(SLOT_ATTRIBUTE, "fallback");
      }),
    );

    it.effect("draws no fallback when the caller has none", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesAvatar, {});
        yield* play.expect(root).toHaveAttribute("data-slot", "avatar");
        yield* play.expect(fallback).toBeAbsent();
      }),
    );

    it.effect("does not draw the image until it has loaded", () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(PagesAvatar, {
          src: "/a.png",
          hasFallback: true,
          imageAlt: "Ada",
        });
        yield* play.expect(Locator.attr("data-slot", "avatar-image")).toBeAbsent();
        yield* play.expect(HtmlLocator.role("img", { name: "Ada" })).toBeAbsent();
      }),
    );
  });
});
