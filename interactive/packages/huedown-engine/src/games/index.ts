import type { GameState } from '../models/GameState';
import { classicRules } from './classic';
import type { GameRules } from './GameRules';
import { ruthlessRules } from './ruthless';

const games = new Map<string, GameRules>(
  [classicRules, ruthlessRules].map((rules) => [rules.id, rules]),
);

/** Adds a game, so `GameConfig.game` can name it. */
export function registerGame(rules: GameRules): void {
  const existing = games.get(rules.id);
  if (existing && existing !== rules) {
    throw new Error(`There is already a game called "${rules.id}"`);
  }
  games.set(rules.id, rules);
}

/** Whether `GameConfig.game` can have this value. Without one, the game is Classic. */
export function isKnownGame(id: string = classicRules.id): boolean {
  return games.has(id);
}

/** The rules of the game being played. */
export function rulesOf(state: GameState): GameRules {
  return getGameRules(state.config.game);
}

export function getGameRules(id: string = classicRules.id): GameRules {
  const rules = games.get(id);
  if (!rules) throw new Error(`Unknown game "${id}"`);
  return rules;
}
