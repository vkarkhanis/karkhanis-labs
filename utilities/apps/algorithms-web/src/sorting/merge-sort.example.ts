import { mergeSort } from '@ki/algorithms/sorting';

interface Paper {
  student: string;
  marks: number;
}

export function sortPapers(papers: Paper[]): Paper[] {
  const result = mergeSort(papers, { compare: (a, b) => a.marks - b.marks });
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}
