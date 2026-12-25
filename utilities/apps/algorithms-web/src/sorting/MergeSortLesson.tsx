import { useState } from 'react';
import { PlayerControls } from '../player/PlayerControls';
import { StepText } from '../player/StepText';
import { usePlayer } from '../player/use-player';
import { MarksForm } from './MarksForm';
import { mergeSortFrames, type MergeSortFrame } from './merge-sort-frames';
import { PaperPiles } from './PaperPiles';

const FIRST_MARKS = [72, 45, 88, 45, 61, 30];

const count = (amount: number, noun: string) => `${amount} ${noun}${amount === 1 ? '' : 's'}`;

function pilesLabel({ done, pileSize }: MergeSortFrame): string {
  if (done) return 'Finished pile';
  return pileSize === 1 ? 'Piles of 1' : `Piles of up to ${pileSize}`;
}

export function MergeSortLesson() {
  const [frames, setFrames] = useState(() => mergeSortFrames(FIRST_MARKS));
  const player = usePlayer(frames.length);
  const frame = frames[player.position] as MergeSortFrame;

  return (
    <section className="card" aria-labelledby="lesson-heading">
      <h2 id="lesson-heading">Watch it work</h2>
      <MarksForm
        initialMarks={FIRST_MARKS}
        onMarks={(marks) => {
          setFrames(mergeSortFrames(marks));
          player.goTo(0);
        }}
      />
      <StepText text={frame.text} playing={player.playing} />
      <div className="board">
        <PaperPiles
          label={pilesLabel(frame)}
          papers={frame.papers}
          pileSize={frame.pileSize}
          stateOf={(position) => {
            if (frame.comparing.includes(position)) return 'comparing';
            return frame.moved.includes(position) ? 'moved' : undefined;
          }}
        />
        {!frame.done && (
          <PaperPiles
            label="New piles"
            papers={frame.merged}
            pileSize={frame.pileSize * 2}
            stateOf={(position) => (position === frame.placed ? 'placed' : undefined)}
          />
        )}
      </div>
      <PlayerControls player={player} />
      <p className="counts">
        {`So far: ${count(frame.counts.comparisons, 'comparison')} and ${count(frame.counts.moves, 'move')}`}
      </p>
    </section>
  );
}
