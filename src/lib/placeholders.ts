/**
 * Copy wrapped in [[double brackets]] is a placeholder waiting for real words.
 * The site shows it on a green background (like a green screen), and
 * `npm run check` counts how many are left.
 */
const PLACEHOLDER = /\[\[(.+?)\]\]/g;

/** The text without the brackets. Use for titles, emails and anywhere without HTML. */
export function plain(text: string): string {
  return text.replace(PLACEHOLDER, "$1");
}

/** Splits text into normal parts and placeholder parts, in order. */
export function splitPlaceholders(text: string): { text: string; isPlaceholder: boolean }[] {
  return text
    .split(/(\[\[.+?\]\])/g)
    .filter(Boolean)
    .map((part) => ({ text: plain(part), isPlaceholder: part.startsWith("[[") }));
}

/** Counts placeholders in a string, list or object. */
export function countPlaceholders(value: unknown): number {
  return JSON.stringify(value)?.match(PLACEHOLDER)?.length ?? 0;
}
