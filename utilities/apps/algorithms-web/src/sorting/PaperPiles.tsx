import type { CSSProperties } from 'react';
import type { Paper } from './merge-sort-frames';

export type PaperState = 'comparing' | 'moved' | 'placed';

const STATE_TEXT: Record<PaperState, string> = {
  comparing: ', being compared',
  moved: ', moved to the new pile',
  placed: ', just moved here',
};

interface PaperPilesProps {
  label: string;
  papers: readonly (Paper | undefined)[];
  pileSize: number;
  stateOf: (position: number) => PaperState | undefined;
}

/** Narrow screens show this many papers side by side. Piles hold 1, 2, 4 or 8, so they line up. */
const NARROW_COLUMNS = 4;

const pileStyle = (size: number) =>
  ({ '--papers': size, '--narrow-columns': Math.min(size, NARROW_COLUMNS) }) as CSSProperties;

/** Papers in a row, split into piles. An undefined paper is an empty place. */
export function PaperPiles({ label, papers, pileSize, stateOf }: PaperPilesProps) {
  const piles = Array.from({ length: Math.ceil(papers.length / pileSize) }, (_, pile) =>
    papers.slice(pile * pileSize, (pile + 1) * pileSize),
  );

  return (
    <section className="piles" aria-label={label}>
      <h3>{label}</h3>
      <ul>
        {piles.map((pile, pileIndex) => (
          <li key={pileIndex} className="pile" style={pileStyle(pile.length)}>
            {pile.map((paper, index) => (
              <PaperCard key={index} paper={paper} state={stateOf(pileIndex * pileSize + index)} />
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PaperCard({ paper, state }: { paper: Paper | undefined; state: PaperState | undefined }) {
  if (!paper) {
    return (
      <span className="paper empty">
        <span className="visually-hidden">Empty place. </span>
      </span>
    );
  }
  return (
    <span className={`paper ${state ?? ''}`}>
      <span className="visually-hidden">
        {`Paper ${paper.name}, ${paper.marks} marks${state ? STATE_TEXT[state] : ''}. `}
      </span>
      <strong aria-hidden="true">{paper.marks}</strong>
      <span aria-hidden="true">{state === 'moved' ? 'moved' : paper.name}</span>
    </span>
  );
}
