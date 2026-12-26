import { create } from 'zustand';
import { createGameStore } from '@ki/huedown-store';
import type { GameStore } from '@ki/huedown-store';

/** Computer players forget to call Huedown one time in five, so there is somebody to catch. */
export const AI_FORGET_CHANCE = 0.2;

export const useGameStore = create<GameStore>()((set, get) => ({
  ...createGameStore(set, get),
  aiForgetChance: AI_FORGET_CHANCE,
}));
