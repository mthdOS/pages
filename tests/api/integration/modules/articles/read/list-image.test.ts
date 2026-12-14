import { describe, expect, test } from "bun:test";
import { toArticleListItems } from "@modules/articles/read/list/query";
import type { ArticleListRawRow } from "@modules/articles/read/list/dedupe";
import { articleListItemSchema } from "@modules/articles/schemas";

function rawRow(overrides: Partial<ArticleListRawRow> = {}): ArticleListRawRow {
  return {
    id: "item-1",
    title: "Title",
    canonicalUrl: "https://a.example.com/1",
    link: "https://a.example.com/1",
    summary: "Summary",
    publishedAt: new Date("2026-07-01T00:00:00.000Z"),
    feedId: "feed-1",
    feedUrl: "https://a.example.com/rss",
    feedSiteUrl: "https://a.example.com",
    feedTitle: "Alpha",
    feedFaviconUrl: null,
    isRead: false,
    isSaved: false,
    lastViewedAt: null,
    hiddenAt: null,
    categories: [],
    ...overrides,
  };
}

const imageOf = (imageUrl: string | null | undefined) =>
  toArticleListItems([rawRow({ imageUrl })])[0]?.imageUrl;

describe("article list item lead image", () => {
  test("keeps an https image", () => {
    expect(imageOf("https://cdn.example.com/lead.jpg")).toBe("https://cdn.example.com/lead.jpg");
  });

  test("drops an image the phone could not load safely", () => {
    expect(imageOf("http://cdn.example.com/lead.jpg")).toBeNull();
    expect(imageOf("javascript:alert(1)")).toBeNull();
    expect(imageOf("data:image/png;base64,AAAA")).toBeNull();
    expect(imageOf("not a url")).toBeNull();
  });

  test("is null when the article has no image or the row did not select one", () => {
    expect(imageOf(null)).toBeNull();
    expect(imageOf(undefined)).toBeNull();
  });

  test("the response schema includes imageUrl so Elysia does not strip it", () => {
    expect(articleListItemSchema.properties).toHaveProperty("imageUrl");
  });
});
