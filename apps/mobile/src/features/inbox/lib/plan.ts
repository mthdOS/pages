import type { ArticleListItemDto } from "@pages/reader/schemas/article";

/** How the list shows one article: a feature card, a row with a thumbnail, or a text row. */
export type PlannedRow = {
  readonly type: "card" | "row" | "plain";
  readonly key: string;
  readonly article: ArticleListItemDto;
  /** Whether a separator is drawn above it: only between two rows, never next to a card. */
  readonly separated: boolean;
};

/**
 * The fewest rows between two feature cards. A steady beat lets people learn the rhythm, so a
 * card reads as emphasis rather than as an interruption.
 */
export const CARD_GAP = 7;

/**
 * Lays the articles out with three shapes, in the order they arrive:
 * - The first article with an image opens the list as a feature card, and after that one image
 *   article becomes a card once at least `CARD_GAP` rows have passed.
 * - Any other article with an image is a row with a trailing thumbnail.
 * - An article without one is a text row.
 *
 * The plan reads only each article's id and whether it has an image. Reading, saving or loading
 * another page therefore never turns a card into a row above the reader, so nothing moves under
 * them when they come back to the list.
 */
export function planRows(items: readonly ArticleListItemDto[]): PlannedRow[] {
  const rows: PlannedRow[] = [];
  let sinceCard = CARD_GAP;
  let previous: PlannedRow["type"] | null = null;

  for (const article of items) {
    const type: PlannedRow["type"] = !article.imageUrl
      ? "plain"
      : sinceCard >= CARD_GAP
        ? "card"
        : "row";
    rows.push({
      type,
      key: article.id,
      article,
      separated: type !== "card" && (previous === "row" || previous === "plain"),
    });
    sinceCard = type === "card" ? 0 : sinceCard + 1;
    previous = type;
  }
  return rows;
}
