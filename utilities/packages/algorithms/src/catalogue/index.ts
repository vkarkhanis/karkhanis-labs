export type Family = 'sorting';

/** Facts about one algorithm. The comparison page, chooser and lessons read these. */
export interface CatalogueEntry {
  /** The function name in kebab case, for example `merge-sort`. */
  readonly id: string;
  readonly name: string;
  readonly family: Family;
  readonly summary: string;
  readonly time: { readonly best: string; readonly average: string; readonly worst: string };
  /** Memory used on top of the input. */
  readonly extraSpace: string;
  /** Whether equal items keep their original order. Only sorts have this. */
  readonly stable?: boolean;
  /** False when the answer can be worse than the best possible one. */
  readonly exact: boolean;
  readonly useWhen: readonly string[];
  readonly avoidWhen: readonly string[];
  readonly lessonExample: string;
}

export const catalogue: readonly CatalogueEntry[] = [
  {
    id: 'merge-sort',
    name: 'Merge sort',
    family: 'sorting',
    summary: 'Merges small sorted groups into bigger ones until everything is in order.',
    time: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)' },
    extraSpace: 'O(n)',
    stable: true,
    exact: true,
    useWhen: [
      'Equal items must keep their original order',
      'You need the same speed whatever order the items arrive in',
    ],
    avoidWhen: ['Memory is tight, because it needs room for a second copy of the list'],
    lessonExample: 'Putting exam papers in order of marks',
  },
];
