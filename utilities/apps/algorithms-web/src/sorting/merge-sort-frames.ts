import {
  countSortSteps,
  mergeSort,
  type SortCounts,
  type SortStep,
} from '@ki/algorithms/steps/sorting';

export interface Paper {
  readonly name: string;
  readonly marks: number;
}

/** What the lesson shows at one step. Positions count from 0. */
export interface MergeSortFrame {
  readonly text: string;
  /** How many papers a full pile holds. */
  readonly pileSize: number;
  readonly papers: readonly Paper[];
  /** Positions in `papers` that are being compared. */
  readonly comparing: readonly number[];
  /** Positions in `papers` that have moved to the new piles. */
  readonly moved: readonly number[];
  /** The new piles. Places that are still empty are undefined. */
  readonly merged: readonly (Paper | undefined)[];
  /** The position in `merged` that was just filled. */
  readonly placed?: number;
  readonly counts: SortCounts;
  readonly done: boolean;
}

/** Sorts the marks with the library, and turns each step it reports into a frame. */
export function mergeSortFrames(marks: readonly number[]): MergeSortFrame[] {
  let papers: readonly Paper[] = marks.map((mark, index) => ({
    name: String.fromCharCode(65 + index),
    marks: mark,
  }));

  const steps: SortStep[] = [];
  const result = mergeSort(papers, { compare: (a, b) => a.marks - b.marks }, (step) =>
    steps.push(step),
  );
  if (!result.ok) throw new Error(result.error.message);

  let pileSize = 1;
  let moved: readonly number[] = [];
  let merged: readonly (Paper | undefined)[] = [];
  const paperAt = (position: number) => papers[position] as Paper;

  function whyNext({ name }: Paper, to: number, previous: SortStep | undefined): string {
    if (previous?.type === 'compare') {
      return paperAt(previous.left).marks === paperAt(previous.right).marks
        ? `The marks are equal, so ${name} goes next because it was already in front.`
        : `${name} has the lower marks, so it goes next.`;
    }
    const pairStart = to - (to % (2 * pileSize));
    return pairStart + pileSize >= papers.length
      ? `This pile has no other pile to merge with, so ${name} moves across as it is.`
      : `The other pile is empty, so ${name} goes next.`;
  }

  const frames = steps.map((step, index): MergeSortFrame => {
    const frame = (text: string, highlight: Partial<MergeSortFrame> = {}): MergeSortFrame => ({
      text,
      pileSize,
      papers,
      comparing: [],
      moved,
      merged,
      counts: countSortSteps(steps.slice(0, index + 1)),
      done: false,
      ...highlight,
    });

    switch (step.type) {
      case 'pass': {
        const isFirst = index === 0;
        if (!isFirst) papers = merged as readonly Paper[];
        pileSize = step.runLength;
        moved = [];
        merged = papers.map(() => undefined);
        return frame(
          isFirst
            ? 'Each paper starts as its own small pile. A pile of one is already in order.'
            : `Now the piles have up to ${pileSize} papers, and each pile is in order. Merge them two at a time again.`,
        );
      }
      case 'compare': {
        const left = paperAt(step.left);
        const right = paperAt(step.right);
        return frame(
          `Compare the first paper in each pile. ${left.name} has ${left.marks} and ${right.name} has ${right.marks}.`,
          { comparing: [step.left, step.right] },
        );
      }
      case 'place': {
        const paper = paperAt(step.from);
        moved = [...moved, step.from];
        merged = merged.map((existing, position) => (position === step.to ? paper : existing));
        return frame(whyNext(paper, step.to, steps[index - 1]), { placed: step.to });
      }
    }
  });

  return [
    ...frames,
    {
      text: `Done. All ${papers.length} papers are in one pile, in order.`,
      pileSize: papers.length,
      papers: result.value,
      comparing: [],
      moved: [],
      merged: [],
      counts: countSortSteps(steps),
      done: true,
    },
  ];
}
