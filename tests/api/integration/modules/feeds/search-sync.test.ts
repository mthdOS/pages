import { afterEach, expect, spyOn, test } from "bun:test";
import { syncFeedToSearch } from "../../../../../packages/ingest/src/services/feed/search";

afterEach(() => {
  spyOn(globalThis, "fetch").mockRestore();
});

test("a feed refresh updates its own search fields and leaves the rest of the document", async () => {
  const requests: Array<{ url: string; method?: string; body: unknown }> = [];
  spyOn(globalThis, "fetch").mockImplementation((async (input: unknown, init?: RequestInit) => {
    requests.push({
      url: String(input),
      method: init?.method,
      body: init?.body ? JSON.parse(String(init.body)) : null,
    });
    return Response.json({}, { status: 202 });
  }) as unknown as typeof fetch);

  await syncFeedToSearch({ url: "http://meili.test", indexUid: "feeds" }, {
    id: "f1",
    canonicalUrl: "https://feeds.example.org/rss",
    title: "A",
    description: "d",
    link: "https://www.example.org",
    iconUrl: null,
  } as Parameters<typeof syncFeedToSearch>[1]);

  // Meilisearch merges the fields of a PUT, and replaces the whole document on a POST.
  expect(requests.filter((request) => request.url.endsWith("/documents"))).toEqual([
    {
      url: "http://meili.test/indexes/feeds/documents",
      method: "PUT",
      body: [
        {
          id: "f1",
          url: "https://feeds.example.org/rss",
          title: "A",
          description: "d",
          link: "https://www.example.org",
          faviconUrl: null,
          domain: "example.org",
        },
      ],
    },
  ]);
});
