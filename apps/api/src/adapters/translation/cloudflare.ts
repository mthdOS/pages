import type { CloudflareTranslationConfig } from "@config/translations";
import {
  BadRequest,
  BadGateway,
  PayloadTooLarge,
  GatewayTimeout,
  Unavailable,
} from "@shared/effect/errors";

export const MAX_CLOUDFLARE_TRANSLATION_CHARS = 6_000;

/**
 * M2M100 degrades sharply on long inputs (it drops or repeats most of an article translated in
 * one request), so text is translated in sentence-aligned chunks of at most this many characters.
 */
export const TRANSLATION_CHUNK_CHARS = 400;
const TRANSLATION_CHUNK_CONCURRENCY = 4;
/**
 * Limit for all chunks of one article together. It must stay below the translation job's lease
 * (`TRANSLATION_LEASE_MS`): past that, another worker claims the job and pays for it again.
 */
export const TRANSLATION_DEADLINE_MS = 40_000;

/** Languages written without spaces between sentences. */
const UNSPACED_LANGUAGES = new Set(["ja", "zh", "zh-Hans", "zh-Hant"]);

/**
 * Splits text into paragraphs, then each paragraph into sentence-aligned chunks. A sentence longer
 * than `maxChars` stays whole rather than being cut mid-sentence.
 */
export function chunkParagraphs(text: string, maxChars = TRANSLATION_CHUNK_CHARS): string[][] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => {
      const chunks: string[] = [];
      let current = "";
      for (const { segment } of segmenter.segment(paragraph)) {
        if (current && current.length + segment.length > maxChars) {
          chunks.push(current.trim());
          current = "";
        }
        current += segment;
      }
      if (current.trim()) chunks.push(current.trim());
      return chunks;
    });
}

export type TranslateTextInput = {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
};

type TranslateTextOptions = {
  deadlineMs?: number;
  fetchImpl?: (url: string, init: RequestInit) => Promise<Response>;
};

function translatedText(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }
  const value = payload as { translated_text?: unknown };
  return typeof value.translated_text === "string" && value.translated_text.trim().length > 0
    ? value.translated_text
    : undefined;
}

/**
 * Calls Pages's private Worker endpoint; callers own article authorization and persistence.
 * The text is translated in chunks (see `TRANSLATION_CHUNK_CHARS`) and reassembled with the
 * original paragraph breaks.
 */
export async function translateTextWithCloudflare(
  input: TranslateTextInput,
  config: CloudflareTranslationConfig,
  options: TranslateTextOptions = {},
): Promise<string> {
  const text = input.text.trim();
  if (!text) {
    throw new BadRequest({
      message: "No content available to translate",
      code: "TRANSLATION_CONTENT_MISSING",
    });
  }
  if (text.length > MAX_CLOUDFLARE_TRANSLATION_CHARS) {
    throw new PayloadTooLarge({
      message: "Article content exceeds the translation limit",
      code: "TRANSLATION_CONTENT_TOO_LARGE",
      details: { maxChars: MAX_CLOUDFLARE_TRANSLATION_CHARS },
    });
  }

  const paragraphs = chunkParagraphs(text);
  const chunks = paragraphs.flat();
  const translated: string[] = new Array(chunks.length);
  const failed = new AbortController();
  const signal = AbortSignal.any([
    failed.signal,
    AbortSignal.timeout(options.deadlineMs ?? TRANSLATION_DEADLINE_MS),
  ]);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(TRANSLATION_CHUNK_CONCURRENCY, chunks.length) }, async () => {
      while (next < chunks.length && !failed.signal.aborted) {
        const index = next++;
        translated[index] = await translateChunk(
          chunks[index]!,
          input,
          config,
          options,
          signal,
        ).catch((error: unknown) => {
          // One missing chunk loses the article, so stop paying for the rest. The first failure is
          // the abort reason, and the one reported: later ones are only its aborted siblings.
          failed.abort(error);
          throw failed.signal.reason;
        });
      }
    }),
  );

  const separator = UNSPACED_LANGUAGES.has(input.targetLanguage) ? "" : " ";
  let cursor = 0;
  return paragraphs
    .map((group) => translated.slice(cursor, (cursor += group.length)).join(separator))
    .join("\n\n");
}

async function translateChunk(
  text: string,
  input: TranslateTextInput,
  config: CloudflareTranslationConfig,
  options: TranslateTextOptions,
  signal: AbortSignal,
): Promise<string> {
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)(config.apiUrl, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        source_language: input.sourceLanguage,
        target_language: input.targetLanguage,
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(config.timeoutMs)]),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new GatewayTimeout({
        message: "Translation request timed out",
        code: "TRANSLATION_PROVIDER_TIMEOUT",
        cause: error,
      });
    }
    throw new BadGateway({
      message: "Translation service is unavailable",
      code: "TRANSLATION_PROVIDER_UNAVAILABLE",
      cause: error,
    });
  }

  if (!response.ok) {
    const Failure = response.status === 429 ? Unavailable : BadGateway;
    throw new Failure({
      message: "Translation service failed",
      code:
        response.status === 429
          ? "TRANSLATION_PROVIDER_RATE_LIMITED"
          : "TRANSLATION_PROVIDER_FAILED",
    });
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new BadGateway({
      message: "Translation service returned invalid JSON",
      code: "TRANSLATION_PROVIDER_INVALID_RESPONSE",
      cause: error,
    });
  }

  const translated = translatedText(payload);
  if (!translated) {
    throw new BadGateway({
      message: "Translation service returned an invalid response",
      code: "TRANSLATION_PROVIDER_INVALID_RESPONSE",
    });
  }
  return translated;
}
