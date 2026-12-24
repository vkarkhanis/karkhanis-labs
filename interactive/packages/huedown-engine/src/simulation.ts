/**
 * Huedown Game Simulation — runs a complete game via the engine API.
 *
 * Usage:
 *   npx tsx src/simulation.ts [seed] [playerCount] [winningScore]
 *
 * Examples:
 *   npx tsx src/simulation.ts                  # Default: seed=42, 2 players, 500 pts
 *   npx tsx src/simulation.ts 123              # Custom seed, 2 players
 *   npx tsx src/simulation.ts 42 4             # seed=42, 4 players
 *   npx tsx src/simulation.ts 42 2 200         # seed=42, 2 players, 200 pts to win
 */

import { createGame, playCard, drawCardAction, passTurn, callHuedown, getTopDiscard, endRound, startNewRound } from './core/GameEngine';
import { chooseAction, chooseAfterDraw, AIActionType } from './core/AIPlayer';
import { calculateRoundScore } from './core/ScoreEngine';
import { Card, CardColor, getCardLabel } from './models/Card';
import { GameConfig, GameMode, GamePhase, PlayDirection, GameState } from './models/GameState';

// ---- CLI args ----

const seed = parseInt(process.argv[2] ?? '42', 10);
const playerCount = parseInt(process.argv[3] ?? '2', 10);
const winningScore = parseInt(process.argv[4] ?? '500', 10);

// ---- Color helpers for terminal output ----

const COLORS: Record<string, string> = {
  RED: '\x1b[91m',
  YELLOW: '\x1b[93m',
  BLUE: '\x1b[94m',
  GREEN: '\x1b[92m',
  RESET: '\x1b[0m',
  DIM: '\x1b[2m',
  BOLD: '\x1b[1m',
  CYAN: '\x1b[96m',
  MAGENTA: '\x1b[95m',
};

function colorize(text: string, color: CardColor | null): string {
  if (!color) return `${COLORS.MAGENTA}${text}${COLORS.RESET}`;
  return `${COLORS[color] ?? ''}${text}${COLORS.RESET}`;
}

function cardStr(card: Card): string {
  const label = getCardLabel(card);
  return colorize(label, card.color);
}

function directionStr(dir: PlayDirection): string {
  return dir === PlayDirection.Clockwise ? '→ CW' : '← CCW';
}

// ---- AI-driven turn simulation ----

function simulateTurn(state: GameState, turnNum: number): GameState {
  const currentIdx = state.currentPlayerIndex;
  const currentPlayer = state.players[currentIdx]!;
  const prefix = `${COLORS.DIM}[Turn ${String(turnNum).padStart(3)}]${COLORS.RESET}`;
  const playerTag = `${COLORS.BOLD}${currentPlayer.name}${COLORS.RESET}`;

  const action = chooseAction(state, currentIdx);

  if (action.type === AIActionType.PlayCard) {
    // Handle Huedown call
    if (action.shouldCallHuedown) {
      const huedownState = callHuedown(state, currentIdx);
      if (huedownState) {
        state = huedownState;
        console.log(`${prefix} ${playerTag} calls ${COLORS.BOLD}Huedown!${COLORS.RESET}`);
      }
    }

    const card = state.players[state.currentPlayerIndex]!.hand[action.cardIndex!]!;
    const newState = playCard(state, action.cardIndex!, action.chosenColor);
    if (newState) {
      const colorNote = action.chosenColor ? ` → chose ${colorize(action.chosenColor, action.chosenColor)}` : '';
      console.log(
        `${prefix} ${playerTag} plays ${cardStr(card)}${colorNote}` +
          `  ${COLORS.DIM}(${currentPlayer.hand.length - 1} cards left)${COLORS.RESET}`,
      );
      return newState;
    }
  }

  // Draw
  const drawResult = drawCardAction(state);
  if (!drawResult) {
    console.log(`${prefix} ${playerTag} cannot draw — passes`);
    const passResult = passTurn(state);
    return passResult ?? state;
  }

  state = drawResult.state;
  const drawnCard = drawResult.drawnCard;
  console.log(
    `${prefix} ${playerTag} draws ${cardStr(drawnCard)}` +
      `  ${COLORS.DIM}(${state.players[currentIdx]!.hand.length} cards)${COLORS.RESET}`,
  );

  // Try to play drawn card via AI
  const afterDraw = chooseAfterDraw(state, currentIdx, drawnCard);
  if (afterDraw && afterDraw.type === AIActionType.PlayCard) {
    if (afterDraw.shouldCallHuedown) {
      const huedownState = callHuedown(state, currentIdx);
      if (huedownState) {
        state = huedownState;
        console.log(`${prefix} ${playerTag} calls ${COLORS.BOLD}Huedown!${COLORS.RESET}`);
      }
    }

    const newState = playCard(state, afterDraw.cardIndex!, afterDraw.chosenColor);
    if (newState) {
      const colorNote = afterDraw.chosenColor ? ` → chose ${colorize(afterDraw.chosenColor, afterDraw.chosenColor)}` : '';
      console.log(
        `${prefix} ${playerTag} plays drawn ${cardStr(drawnCard)}${colorNote}`,
      );
      return newState;
    }
  }

  // Pass
  console.log(`${prefix} ${playerTag} passes`);
  const passResult = passTurn(state);
  return passResult ?? state;
}

// ---- Round display helpers ----

function printRoundHeader(state: GameState): void {
  const top = getTopDiscard(state)!;

  console.log(`${COLORS.BOLD}Players:${COLORS.RESET}`);
  for (const player of state.players) {
    const handStr = player.hand.map(cardStr).join(', ');
    console.log(`  ${player.name}: ${handStr}`);
  }

  console.log(`\n${COLORS.BOLD}First discard:${COLORS.RESET} ${cardStr(top)}`);
  console.log(`${COLORS.BOLD}Direction:${COLORS.RESET} ${directionStr(state.direction)}`);
  console.log(`${COLORS.BOLD}First player:${COLORS.RESET} ${state.players[state.currentPlayerIndex]!.name}`);
  console.log(`\n${'-'.repeat(60)}\n`);
}

function printRoundResult(state: GameState, turnsInRound: number): void {
  console.log(`\n${'-'.repeat(60)}`);

  if (state.phase === GamePhase.RoundEnd && state.roundWinner !== null) {
    const winner = state.players[state.roundWinner]!;
    const scoreResult = calculateRoundScore(state);

    console.log(`\n${COLORS.BOLD}🏆 ${winner.name} wins the round in ${turnsInRound} turns!${COLORS.RESET}\n`);

    if (scoreResult) {
      console.log(`${COLORS.BOLD}Remaining hands:${COLORS.RESET}`);
      for (const entry of scoreResult.breakdown) {
        if (entry.cardCount > 0) {
          const player = state.players.find((p) => p.id === entry.playerId)!;
          const handStr = player.hand.map(cardStr).join(', ');
          console.log(`  ${entry.playerName}: ${handStr} = ${entry.points} pts`);
        }
      }
      console.log(`\n${COLORS.BOLD}${winner.name} scores: ${scoreResult.roundPoints} points this round${COLORS.RESET}`);
    }
  } else {
    console.log(`\nRound did not complete within the turn limit.`);
  }
}

function printScoreboard(state: GameState): void {
  console.log(`\n${COLORS.BOLD}📊 Scoreboard:${COLORS.RESET}`);
  const sorted = state.players
    .map((p) => ({ name: p.name, score: state.scores[p.id] ?? 0 }))
    .sort((a, b) => b.score - a.score);

  for (const entry of sorted) {
    console.log(`  ${entry.name}: ${entry.score} pts`);
  }
}

// ---- Main ----

function main(): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`${COLORS.BOLD}  HUEDOWN GAME SIMULATION${COLORS.RESET}`);
  console.log(`  Seed: ${seed} | Players: ${playerCount} | Win at: ${winningScore} pts`);
  console.log(`${'='.repeat(60)}\n`);

  const config: GameConfig = playerCount === 2
    ? {
        mode: GameMode.SinglePlayer,
        playerNames: ['You'],
        aiPlayerCount: 1,
        seed,
        winningScore,
      }
    : {
        mode: GameMode.LocalMultiplayer,
        playerNames: Array.from({ length: playerCount }, (_, i) => `Player ${i + 1}`),
        aiPlayerCount: 0,
        seed,
        winningScore,
      };

  let state = createGame(config);
  const maxRounds = 50;

  for (let round = 0; round < maxRounds; round++) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`${COLORS.BOLD}  ROUND ${state.roundNumber}${COLORS.RESET}`);
    console.log(`${'='.repeat(60)}\n`);

    printRoundHeader(state);

    // Play the round
    let turnNum = 1;
    const maxTurns = 500;

    while (state.phase === GamePhase.Playing && turnNum <= maxTurns) {
      state = simulateTurn(state, turnNum);
      turnNum++;
    }

    printRoundResult(state, turnNum - 1);

    // Apply scoring
    const scored = endRound(state);
    if (!scored) break;
    state = scored;

    printScoreboard(state);

    // Check for game over
    if (state.phase === GamePhase.GameOver) {
      console.log(`\n${'='.repeat(60)}`);
      const gameWinner = state.players[state.gameWinner!]!;
      const winnerScore = state.scores[gameWinner.id] ?? 0;
      console.log(`${COLORS.BOLD}🎉🎉🎉 ${gameWinner.name} WINS THE GAME with ${winnerScore} points! 🎉🎉🎉${COLORS.RESET}`);
      console.log(`${'='.repeat(60)}`);
      break;
    }

    // Start new round
    const newRound = startNewRound(state);
    if (!newRound) break;
    state = newRound;
  }

  // Stats
  const totalCards = state.players.reduce((s, p) => s + p.hand.length, 0)
    + state.deck.drawPile.length
    + state.deck.discardPile.length;

  console.log(`\n${COLORS.DIM}Card integrity: ${totalCards}/108${COLORS.RESET}`);
  console.log();
}

main();
