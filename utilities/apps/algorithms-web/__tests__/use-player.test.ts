import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SPEEDS, usePlayer } from '../src/player/use-player';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const wait = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

function setUp(stepCount = 4) {
  const { result } = renderHook(() => usePlayer(stepCount));
  return result;
}

it('starts at the first step and does not play by itself', () => {
  const player = setUp();
  wait(60_000);
  expect(player.current).toMatchObject({ position: 0, last: 3, playing: false });
});

it('plays to the last step, then stops', () => {
  const player = setUp();
  act(() => player.current.togglePlay());
  wait(SPEEDS.normal - 1);
  expect(player.current).toMatchObject({ position: 0, playing: true });
  wait(1);
  expect(player.current).toMatchObject({ position: 1, playing: true });
  wait(SPEEDS.normal);
  wait(SPEEDS.normal);
  expect(player.current).toMatchObject({ position: 3, playing: false });
});

it('stays on the same step while paused, and carries on from there', () => {
  const player = setUp();
  act(() => player.current.togglePlay());
  wait(SPEEDS.normal);
  act(() => player.current.togglePlay());
  wait(60_000);
  expect(player.current).toMatchObject({ position: 1, playing: false });
  act(() => player.current.togglePlay());
  wait(SPEEDS.normal);
  expect(player.current.position).toBe(2);
});

it('plays again from the start after the last step', () => {
  const player = setUp();
  act(() => player.current.goTo(3));
  act(() => player.current.togglePlay());
  expect(player.current).toMatchObject({ position: 0, playing: true });
});

it('stops playing when a step is chosen, and stays inside the lesson', () => {
  const player = setUp();
  act(() => player.current.togglePlay());
  act(() => player.current.goTo(2));
  wait(60_000);
  expect(player.current).toMatchObject({ position: 2, playing: false });
  act(() => player.current.goTo(-1));
  expect(player.current.position).toBe(0);
  act(() => player.current.goTo(99));
  expect(player.current.position).toBe(3);
});

it('uses a new speed for the next step', () => {
  const player = setUp();
  act(() => player.current.togglePlay());
  act(() => player.current.setSpeed('fast'));
  wait(SPEEDS.fast);
  expect(player.current).toMatchObject({ position: 1, speed: 'fast' });
});
