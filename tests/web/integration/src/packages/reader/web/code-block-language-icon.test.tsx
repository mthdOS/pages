// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { render, waitFor } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { RenderHtml } from "@pages/reader/web";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../../../..");

async function renderChrome(html: string): Promise<HTMLElement> {
  const { container } = render(<RenderHtml html={html} baseUrl="https://example.com/p" />);
  await waitFor(() => {
    expect(container.querySelector(".reader-code-chrome")).toBeTruthy();
  });
  return container.querySelector<HTMLElement>(".reader-code-chrome")!;
}

describe("code block language logo", () => {
  test("a typescript fence shows the TypeScript logo before the label", async () => {
    const chrome = await renderChrome(
      `<pre data-pages-lang="tsx"><code>const port: number = 3000;</code></pre>`,
    );
    const box = chrome.querySelector(".reader-code-lang-icon-box");
    expect(box?.getAttribute("data-language-icon")).toBe("typescript");
    const svg = box?.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 256 256");
    expect(svg?.querySelectorAll("path").length).toBeGreaterThan(0);
    expect(svg?.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(chrome.querySelector(".reader-code-chrome-start")?.firstElementChild).toBe(box);
    expect(chrome.querySelector(".reader-code-lang-label")?.textContent).toBe("TypeScript");
  });

  test("an unsupported language falls back to the generic code glyph", async () => {
    const chrome = await renderChrome(
      `<pre data-pages-lang="cobol"><code>MOVE 1 TO X.</code></pre>`,
    );
    const box = chrome.querySelector(".reader-code-lang-icon-box");
    expect(box?.getAttribute("data-language-icon")).toBe("generic");
    expect(box?.querySelector("svg path")?.getAttribute("stroke")).toBe("currentColor");
  });

  test("plain prose gets the text glyph", async () => {
    const chrome = await renderChrome(
      `<pre><code>This is just a plain sentence about nothing in particular.</code></pre>`,
    );
    expect(
      chrome.querySelector(".reader-code-lang-icon-box")?.getAttribute("data-language-icon"),
    ).toBe("plaintext");
  });

  test("the logo is decorative: hidden from assistive tech, named once by the group", async () => {
    const chrome = await renderChrome(
      `<pre data-pages-lang="rust"><code>fn main() {}</code></pre>`,
    );
    const svg = chrome.querySelector(".reader-code-lang-icon-box svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("role")).toBeNull();
    expect(svg?.getAttribute("aria-label")).toBeNull();
    expect(svg?.getAttribute("width")).toBeNull();
    expect(chrome.getAttribute("role")).toBe("group");
    expect(chrome.getAttribute("aria-label")).toBe("Code sample (Rust)");
    // Monochrome logos follow the theme through currentColor.
    expect(svg?.querySelector("path")?.getAttribute("fill")).toBe("currentColor");
  });

  test("gradient ids are unique per drawn logo and their references follow", async () => {
    const { container } = render(
      <RenderHtml
        html={`<pre data-pages-lang="python"><code>print(1)</code></pre><pre data-pages-lang="python"><code>print(2)</code></pre>`}
        baseUrl="https://example.com/p"
      />,
    );
    await waitFor(() => {
      expect(container.querySelectorAll(".reader-code-lang-icon-box svg")).toHaveLength(2);
    });
    const ids = [...container.querySelectorAll(".reader-code-lang-icon-box svg [id]")].map((el) =>
      el.getAttribute("id"),
    );
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
    for (const el of container.querySelectorAll(".reader-code-lang-icon-box svg path[fill]")) {
      const ref = /^url\(#(.+)\)$/.exec(el.getAttribute("fill") ?? "")?.[1];
      expect(ids).toContain(ref);
    }
  });

  test("the icon module builds nodes with createElementNS and never parses markup", () => {
    const source = readFileSync(
      resolve(repoRoot, "packages/reader/src/web/lib/language-icons.ts"),
      "utf8",
    );
    expect(source).toContain("createElementNS");
    expect(source).not.toMatch(
      /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|dangerouslySetInnerHTML/,
    );
    expect(source).not.toMatch(
      /\bfetch\(|XMLHttpRequest|https?:\/\/(?!www\.w3\.org|svgl\.app|api\.svgl\.app)/,
    );
  });
});
