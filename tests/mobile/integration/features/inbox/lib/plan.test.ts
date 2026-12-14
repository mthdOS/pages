import { describe, expect, test } from "bun:test";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { CARD_GAP, planRows } from "../../../../../../apps/mobile/src/features/inbox/lib/plan";

function article(id: string, image: boolean, extra: Partial<ArticleListItemDto> = {}) {
  return {
    id,
    imageUrl: image ? `https://img.test/${id}.jpg` : null,
    ...extra,
  } as ArticleListItemDto;
}
const types = (items: ArticleListItemDto[]) => planRows(items).map((row) => row.type);

describe("planRows", () => {
  test("opens with a card at the first article that has an image, keeping the given order", () => {
    const items = [article("a", false), article("b", true), article("c", true)];
    expect(planRows(items).map((row) => [row.key, row.type])).toEqual([
      ["a", "plain"],
      ["b", "card"],
      ["c", "row"],
    ]);
  });

  test("leaves at least CARD_GAP rows between two cards", () => {
    const items = Array.from({ length: CARD_GAP * 3 }, (_, index) => article(String(index), true));
    const cards = types(items).flatMap((type, index) => (type === "card" ? [index] : []));
    expect(cards).toEqual([0, CARD_GAP + 1, 2 * (CARD_GAP + 1)]);
  });

  test("never makes a card of an article without an image", () => {
    expect(types([article("a", false), article("b", false)])).toEqual(["plain", "plain"]);
  });

  test("draws separators only between two rows, never next to a card", () => {
    const items = [article("a", true), article("b", true), article("c", false), article("d", true)];
    expect(planRows(items).map((row) => row.separated)).toEqual([false, false, true, true]);
  });

  test("keeps the layout when an article is read or saved, so nothing moves under the reader", () => {
    const items = Array.from({ length: 12 }, (_, index) => article(String(index), index % 3 !== 1));
    const read = items.map((item) => ({ ...item, isRead: true, isSaved: true }));
    expect(types(read)).toEqual(types(items));
  });

  test("only appends when another page loads", () => {
    const items = Array.from({ length: 20 }, (_, index) => article(String(index), index % 2 === 0));
    const firstPage = types(items.slice(0, 10));
    expect(types(items).slice(0, 10)).toEqual(firstPage);
  });
});
