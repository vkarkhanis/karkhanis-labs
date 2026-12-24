import { create } from 'zustand';
import { createGameStore } from '@ki/huedown-store';
import type { GameStore } from '@ki/huedown-store';

export const useGameStore = create<GameStore>()(createGameStore);
