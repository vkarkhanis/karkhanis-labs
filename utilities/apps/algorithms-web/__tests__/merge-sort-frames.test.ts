import { mergeSort } from '@ki/algorithms/sorting';
import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { mergeSortFrames, type MergeSortFrame } from '../src/sorting/merge-sort-frames';

const names = (papers: MergeSortFrame['merged']) =>
  papers.map((paper) => paper?.name ?? '-').join('');
const texts = (marks: number[]) => mergeSortFrames(marks).map(({ text }) => text);

it('explains a sort of three papers from start to finish', () => {
  expect(texts([72, 45, 60])).toEqual([
    'Each paper starts as its own small pile. A pile of one is already in order.',
    'Compare the first paper in each pile. A has 72 and B has 45.',
    'B has the lower marks, so it goes next.',
    'The other pile is empty, so A goes next.',
    'This pile has no other pile to merge with, so C moves across as it is.',
    'Now the piles have up to 2 papers, and each pile is in order. Merge them two at a time again.',
    'Compare the first paper in each pile. B has 45 and C has 60.',
    'B has the lower marks, so it goes next.',
    'Compare the first paper in each pile. A has 72 and C has 60.',
    'C has the lower marks, so it goes next.',
    'The other pile is empty, so A goes next.',
    'Done. All 3 papers are in one pile, in order.',
  ]);
});

it('explains that equal papers keep their order', () => {
  expect(texts([45, 45])[2]).toBe(
    'The marks are equal, so A goes next because it was already in front.',
  );
});

it('shows which papers are compared, moved and placed', () => {
  const [start, compare, first, second] = mergeSortFrames([72, 45]);
  expect(start).toMatchObject({ pileSize: 1, comparing: [], moved: [], done: false });
  expect(names(start!.merged)).toBe('--');
  expect(compare).toMatchObject({ comparing: [0, 1], moved: [] });
  expect(first).toMatchObject({ comparing: [], moved: [1], placed: 0 });
  expect(names(first!.merged)).toBe('B-');
  expect(second).toMatchObject({ moved: [1, 0], placed: 1 });
  expect(names(second!.merged)).toBe('BA');
});

it('counts comparisons and moves up to each step', () => {
  const counts = mergeSortFrames([72, 45]).map(({ counts }) => counts);
  expect(counts).toEqual([
    { comparisons: 0, moves: 0 },
    { comparisons: 1, moves: 0 },
    { comparisons: 1, moves: 1 },
    { comparisons: 1, moves: 2 },
    { comparisons: 1, moves: 2 },
  ]);
});

it('never loses a paper, and ends with the same order as the library', async () => {
  const allMarks = fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 2, maxLength: 8 });
  await fc.assert(
    fc.property(allMarks, (marks) => {
      const frames = mergeSortFrames(marks);
      const everyone = names(frames[0]!.papers);

      for (const { papers, moved, merged, done } of frames) {
        expect([...names(papers)].sort().join('')).toBe(everyone);
        if (done) continue;
        // Every paper is in the old piles or the new ones, and never in both.
        const waiting = papers.filter((_, position) => !moved.includes(position));
        const arrived = merged.filter((paper) => paper !== undefined);
        expect([...names([...waiting, ...arrived])].sort().join('')).toBe(everyone);
      }

      const last = frames.at(-1)!;
      expect(last.done).toBe(true);
      expect({ ok: true, value: last.papers.map((paper) => paper.marks) }).toEqual(
        mergeSort(marks),
      );
    }),
  );
});
