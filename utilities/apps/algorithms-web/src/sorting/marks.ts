export const MIN_PAPERS = 2;
export const MAX_PAPERS = 8;
export const HIGHEST_MARK = 100;

export const MARKS_RULE = `Enter ${MIN_PAPERS} to ${MAX_PAPERS} whole numbers from 0 to ${HIGHEST_MARK}, with commas between them.`;

/** Reads marks such as "72, 45, 88". Returns undefined if they break `MARKS_RULE`. */
export function parseMarks(text: string): number[] | undefined {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length < MIN_PAPERS || parts.length > MAX_PAPERS) return undefined;
  if (!parts.every((part) => /^\d+$/.test(part))) return undefined;
  const marks = parts.map(Number);
  return marks.every((mark) => mark <= HIGHEST_MARK) ? marks : undefined;
}
