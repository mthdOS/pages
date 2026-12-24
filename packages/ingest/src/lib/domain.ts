/** The hostname a feed is searched and filtered by, or null when `raw` is not a URL. */
export function domainFromUrl(raw: string): string | null {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
