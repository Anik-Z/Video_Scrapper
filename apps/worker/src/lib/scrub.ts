/**
 * Removes URLs from extractor output before it is logged or stored (docs/05, SEC-093).
 * yt-dlp errors often echo the submitted link, including query strings and tokens.
 */
export function scrubUrls(text: string, maxLength = 500): string {
  return text.replace(/https?:\/\/\S+/gi, '[url]').slice(-maxLength);
}
