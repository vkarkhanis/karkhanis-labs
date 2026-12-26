/**
 * Huedown-specific input validation helpers.
 */

import { isKnownGame } from '../games';
import { GameConfig, GameMode } from '../models/GameState';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Returns the total number of players (human + AI) for a given config.
 */
export function getTotalPlayerCount(config: GameConfig): number {
  return config.playerNames.length + config.aiPlayerCount;
}

/**
 * Validates a GameConfig before starting a new game.
 */
export function validateGameConfig(config: GameConfig): ValidationResult {
  if (!isKnownGame(config.game)) {
    return { valid: false, error: `Unknown game "${config.game}"` };
  }

  // Mode-specific validation first
  if (config.mode === GameMode.SinglePlayer) {
    if (config.playerNames.length !== 1) {
      return { valid: false, error: 'Single player mode requires exactly 1 human player name' };
    }
    if (config.aiPlayerCount < 1 || config.aiPlayerCount > 9) {
      return { valid: false, error: 'AI player count must be between 1 and 9' };
    }
  }

  if (config.mode === GameMode.LocalMultiplayer) {
    if (config.playerNames.length < 2) {
      return { valid: false, error: 'Local multiplayer requires at least 2 player names' };
    }
    if (config.aiPlayerCount < 0) {
      return { valid: false, error: 'AI player count cannot be negative' };
    }
  }

  // General player count validation
  const totalPlayers = getTotalPlayerCount(config);

  if (totalPlayers < 2) {
    return { valid: false, error: 'At least 2 players are required' };
  }

  if (totalPlayers > 10) {
    return { valid: false, error: 'Maximum 10 players allowed' };
  }

  for (const name of config.playerNames) {
    if (!name || name.trim().length === 0) {
      return { valid: false, error: 'Player names cannot be empty' };
    }
  }

  if (config.winningScore !== undefined && config.winningScore <= 0) {
    return { valid: false, error: 'Winning score must be a positive number' };
  }

  return { valid: true };
}
