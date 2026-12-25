import { useId } from 'react';
import { SPEEDS, type Player, type Speed } from './use-player';

const SPEED_NAMES: Record<Speed, string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };

function playLabel({ playing, position, last }: Player): string {
  if (playing) return 'Pause';
  return position === last ? 'Play again' : 'Play';
}

/** The buttons, step slider and speed choice that every lesson uses. */
export function PlayerControls({ player }: { player: Player }) {
  const id = useId();
  const { position, last, speed, setSpeed, goTo, togglePlay } = player;

  return (
    <div className="controls">
      <div className="buttons">
        <button type="button" onClick={() => goTo(0)}>
          Start again
        </button>
        <button type="button" onClick={() => goTo(position - 1)}>
          Back
        </button>
        <button type="button" className="primary" onClick={togglePlay}>
          {playLabel(player)}
        </button>
        <button type="button" onClick={() => goTo(position + 1)}>
          Next
        </button>
      </div>
      <div className="setting">
        <label htmlFor={`${id}-step`}>Step</label>
        <input
          id={`${id}-step`}
          type="range"
          min={0}
          max={last}
          value={position}
          aria-valuetext={`${position} of ${last}`}
          onChange={(event) => goTo(Number(event.target.value))}
        />
        <span className="step-count" aria-hidden="true">
          {position} of {last}
        </span>
      </div>
      <div className="setting">
        <label htmlFor={`${id}-speed`}>Speed</label>
        <select
          id={`${id}-speed`}
          value={speed}
          onChange={(event) => setSpeed(event.target.value as Speed)}
        >
          {(Object.keys(SPEEDS) as Speed[]).map((name) => (
            <option key={name} value={name}>
              {SPEED_NAMES[name]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
