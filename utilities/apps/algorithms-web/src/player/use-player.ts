import { useEffect, useState } from 'react';

/** Milliseconds that each step stays on screen while playing. */
export const SPEEDS = { slow: 2500, normal: 1500, fast: 600 };
export type Speed = keyof typeof SPEEDS;

export interface Player {
  /** Which step is showing, counting from 0. */
  readonly position: number;
  readonly last: number;
  readonly playing: boolean;
  readonly speed: Speed;
  setSpeed(this: void, speed: Speed): void;
  /** Stops playing and shows a step. Positions past either end show that end. */
  goTo(this: void, position: number): void;
  /** Plays or pauses. At the last step, plays again from the start. */
  togglePlay(this: void): void;
}

export function usePlayer(stepCount: number): Player {
  const last = stepCount - 1;
  const [{ position, playing }, setState] = useState({ position: 0, playing: false });
  const [speed, setSpeed] = useState<Speed>('normal');

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      const next = Math.min(position + 1, last);
      setState({ position: next, playing: next < last });
    }, SPEEDS[speed]);
    return () => clearTimeout(timer);
  }, [playing, position, speed, last]);

  return {
    position,
    last,
    playing,
    speed,
    setSpeed,
    goTo: (target) => setState({ position: Math.max(0, Math.min(target, last)), playing: false }),
    togglePlay: () => setState({ position: position === last ? 0 : position, playing: !playing }),
  };
}
