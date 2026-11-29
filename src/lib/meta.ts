/**
 * Figma v5: parts of a secondary line are separated by plain whitespace (three spaces), never "•" or "·".
 * Two no-break spaces + a normal space keep that width even where HTML collapses spaces,
 * and the line can still wrap after a part.
 */
export const SEP = '   ';

/** "3,214 / 5,000   Due Sep 01" — empty parts are skipped. */
export function joinMeta(...parts: (string | number | false | null | undefined)[]): string {
  return parts.filter((p) => p !== false && p !== null && p !== undefined && p !== '').join(SEP);
}

const DOT_SEP = /\s*[•·]\s*/g;

/** Text saved before v5 ("48.2K views  •  3.1K likes") becomes "48.2K views   3.1K likes". */
export function cleanMeta(text: string): string {
  return text.replace(DOT_SEP, SEP);
}

/** The separate parts of a secondary line, whichever separator it was saved with. */
export function metaParts(text: string): string[] {
  return text
    .split(/\s*[•·]\s*|\s{3,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}
