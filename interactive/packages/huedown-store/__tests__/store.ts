import { createStore } from 'zustand/vanilla';
import { createGameStore } from '../src/gameStore';
import type { GameStore } from '../src/gameStore';
import { gameFixtures } from '../src/testing';

export const gameStore = createStore<GameStore>()(createGameStore);
export const { setGame, currentGame, handIds } = gameFixtures(gameStore);
