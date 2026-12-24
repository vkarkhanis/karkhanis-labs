import { gameFixtures } from '@ki/huedown-store/testing';
import { useGameStore } from '../store/gameStore';

export { card } from '@ki/huedown-store/testing';
export const { setGame, currentGame, handIds } = gameFixtures(useGameStore);
