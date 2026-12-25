/** An exam paper. Sorting lessons put these in order of marks. */
export interface Paper {
  readonly name: string;
  readonly marks: number;
}

/** Names the papers A, B, C and so on. */
export const toPapers = (marks: readonly number[]): Paper[] =>
  marks.map((mark, index) => ({ name: String.fromCharCode(65 + index), marks: mark }));
