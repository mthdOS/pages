"use client";

import { cn } from "@mthd/compose/lib/utils";
import {
  createElement,
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { ReaderBlock } from "../../core/document";
import { keyedByContent } from "../../core/keys";
import { mountCopyButton, unmountCopyButton } from "../lib/code-copy-button";
import { resolveLanguageIcon, type IconNode, type LanguageIcon } from "../lib/language-icons";

type CodeBlockModel = Extract<ReaderBlock, { type: "code" }>;
type Token = readonly [string, number];
type TokenStyle = NonNullable<CodeBlockModel["highlight"]>["styles"][number];

const HEX_COLOR_RE = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;
const FONT_ITALIC = 1;
const FONT_BOLD = 2;
const FONT_UNDERLINE = 4;

function safeColor(value: string | undefined): string | undefined {
  return value && HEX_COLOR_RE.test(value) ? value : undefined;
}

/**
 * Stored tokens when they reproduce `value` exactly, else one plain line per source line, so a
 * stale or hand-edited highlight can never change the code a reader copies or reads.
 */
function resolveLines(block: CodeBlockModel): readonly (readonly Token[])[] {
  const lines = block.highlight?.lines;
  if (
    lines &&
    lines.map((line) => line.map(([text]) => text).join("")).join("\n") === block.value
  ) {
    return lines;
  }
  return block.value.split("\n").map((line): readonly Token[] => [[line, 0]]);
}

function TokenSpan({ text, style }: { text: string; style: TokenStyle }) {
  const light = safeColor(style.light);
  const dark = safeColor(style.dark);
  const fontStyle = style.fontStyle ?? 0;
  return (
    <span
      className={cn(
        "reader-token",
        fontStyle & FONT_ITALIC && "italic",
        fontStyle & FONT_BOLD && "font-bold",
        fontStyle & FONT_UNDERLINE && "underline",
      )}
      style={{ "--rt-light": light, "--rt-dark": dark } as CSSProperties}
    >
      {text}
    </span>
  );
}

/**
 * Stored blocks name languages by shiki id; the logo table is keyed by highlight.js id, which is
 * what the HTML reader resolves. Only ids whose logo is the same language are mapped.
 */
const ICON_LANGUAGE_ALIASES: Readonly<Record<string, string>> = {
  html: "xml",
  jsx: "javascript",
  shellscript: "bash",
  tsx: "typescript",
};

function iconLanguage(language: string | null): string | undefined {
  if (language === null) {
    return "plaintext";
  }
  // The `xml` logo is HTML5's (highlight.js colours HTML with its xml grammar), so real XML
  // takes the generic glyph instead of another language's logo.
  if (language === "xml") {
    return undefined;
  }
  return Object.hasOwn(ICON_LANGUAGE_ALIASES, language)
    ? ICON_LANGUAGE_ALIASES[language]
    : language;
}

/** `stop-color` → `stopColor`: React spells SVG presentation attributes in camel case. */
function reactAttributeName(name: string): string {
  return name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function iconChild(node: IconNode, prefix: string, key: number): ReactNode {
  const props: Record<string, string | number> = { key };
  for (const [name, value] of Object.entries(node.attrs)) {
    props[reactAttributeName(name)] =
      name === "id" ? prefix + value : value.replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`);
  }
  return createElement(
    node.tag,
    props,
    ...(node.children ?? []).map((child, index) => iconChild(child, prefix, index)),
  );
}

/**
 * The same logo `createLanguageIconElement` draws for the HTML reader, rendered by React so it
 * survives hydration. Gradient ids are document-global, so each logo scopes them with `useId`.
 */
function LanguageLogo({ icon }: { icon: LanguageIcon }) {
  const prefix = `reader-lang-${useId().replace(/[^\w-]/g, "")}-`;
  return (
    <svg
      aria-hidden="true"
      className="reader-code-lang-icon"
      focusable="false"
      viewBox={icon.viewBox}
    >
      {icon.nodes.map((node, index) => iconChild(node, prefix, index))}
    </svg>
  );
}

/**
 * Fenced code rendered from stored dual-theme tokens: no highlighter ships to the client. The
 * wrapper reuses the HTML reader's `data-reader-code-block` markup (header with the language
 * logo, label and the vanilla DOM copy button), so both paths share one design.
 */
export function CodeBlock({ block, id }: { block: CodeBlockModel; id: string | undefined }) {
  const copyHostRef = useRef<HTMLDivElement | null>(null);
  const lines = useMemo(() => resolveLines(block), [block]);
  const highlighted = useMemo(() => new Set(block.highlightLines), [block.highlightLines]);
  const styles = block.highlight?.styles;

  useEffect(() => {
    const host = copyHostRef.current;
    if (!host || !block.value.trim()) {
      return;
    }
    mountCopyButton(host, block.value);
    return () => unmountCopyButton(host);
  }, [block.value]);

  const title = block.filename ?? block.label;
  const logoLanguage = iconLanguage(block.language);
  return (
    <div data-reader-code-block="" data-reader-language={block.language ?? undefined} id={id}>
      <div
        aria-label={
          block.filename
            ? `Code sample (${block.filename}, ${block.label})`
            : `Code sample (${block.label})`
        }
        className="reader-code-chrome"
        role="group"
      >
        <div className="reader-code-chrome-start">
          <span
            className="reader-code-lang-icon-box"
            data-language-icon={logoLanguage ?? "generic"}
          >
            <LanguageLogo icon={resolveLanguageIcon(logoLanguage)} />
          </span>
          <span
            className={cn("reader-code-lang-label", block.filename && "reader-code-filename")}
            title={block.filename}
          >
            {title}
          </span>
        </div>
        <div className="reader-code-copy-host" ref={copyHostRef} />
      </div>
      <pre className="reader-code-pre">
        <code className={cn("hljs", block.language && `language-${block.language}`)}>
          {keyedByContent(lines).map(({ item: line, key, position: index }) => (
            <Fragment key={key}>
              <span
                className="reader-code-line"
                data-highlighted={highlighted.has(index + 1) ? "" : undefined}
              >
                {line.map(([text, styleIndex], tokenIndex) => {
                  const style = styleIndex > 0 ? styles?.[styleIndex] : undefined;
                  return style ? (
                    <TokenSpan key={tokenIndex} style={style} text={text} />
                  ) : (
                    <Fragment key={tokenIndex}>{text}</Fragment>
                  );
                })}
              </span>
              {index < lines.length - 1 ? "\n" : null}
            </Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}
