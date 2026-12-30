import { SeededRandom } from '@ki/shared-utils';
import { describe, expect, it } from 'vitest';
import {
  AIActionType,
  ALL_COLORS,
  GHOST_LIMIT,
  GameMode,
  GamePhase,
  MAX_DEBT,
  callHuedown,
  createGame,
  drawCardAction,
  endRound,
  getCurrentPlayerPlayableCards,
  makeSpecialMove,
  movingPlayers,
  passTurn,
  playCard,
  rulesOf,
  ruthlessData,
  startNewRound,
  type AIAction,
  type Card,
  type GameState,
} from '../../src';
import { simulateRounds } from '../../src/simulateRounds';
import { cardCount } from '../helpers/ruthless';

const PLAYERS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

/** What must be true after every move. Plain checks, because expect() is slow this many times. */
function brokenRules(state: GameState): string[] {
  const { debt, ghosts, penalty } = ruthlessData(state);
  const { players, phase, roundWinner, question, huedownPenaltyTarget } = state;
  const hands = players.map((p) => p.hand.length);
  const notGhosts = ghosts.filter((ghost) => !ghost).length;
  const isOver = phase !== GamePhase.Playing;
  const wonBy = roundWinner ?? -1;

  const rules: Record<string, boolean> = {
    'no card is lost': cardCount(state) === 140,
    'nobody holds 25 cards': hands.every((size) => size < GHOST_LIMIT),
    'nobody has too much debt': debt.every((tokens) => tokens <= MAX_DEBT),
    'ghosts have no debt': ghosts.every((ghost, i) => !ghost || debt[i] === 0),
    'nobody faces their own penalty': isOver || penalty?.playedBy !== state.currentPlayerIndex,
    'a round goes on while two are not ghosts': isOver || notGhosts > 1,
    'a ghost never wins': !isOver || ghosts[wonBy] === false,
    'a winner has no cards or is the last player': !isOver || hands[wonBy] === 0 || notGhosts === 1,
    'nobody goes out in debt': !isOver || hands[wonBy] !== 0 || debt[wonBy] === 0,
    'nothing is left to answer': !isOver || (!question && huedownPenaltyTarget === null),
  };
  return Object.keys(rules).filter((rule) => !rules[rule]);
}

function check(state: GameState): void {
  const broken = brokenRules(state);
  if (broken.length > 0) throw new Error(`Broken: ${broken.join(', ')}`);
}

type Choose = (state: GameState, player: number, drawnCard?: Card) => AIAction | null;

/** Plays a round, checking the state after every move. */
function playRound(start: GameState, choose: Choose): GameState {
  let state = start;
  const reach = (next: GameState | null) => {
    if (!next) throw new Error('A move was refused');
    check(next);
    state = next;
  };
  const act = (player: number, action: AIAction) => {
    if (action.shouldCallHuedown) reach(callHuedown(state, player));
    if (action.type === AIActionType.PlayCard) {
      reach(playCard(state, action.cardIndex!, action.chosenColor));
    } else reach(makeSpecialMove(state, player, action.move!));
  };

  check(state);
  for (let moves = 0; state.phase === GamePhase.Playing; moves++) {
    if (moves > 10_000) throw new Error('The round is stuck');
    const player = movingPlayers(state)[0]!;
    const action = choose(state, player)!;
    if (action.type !== AIActionType.DrawCard) {
      act(player, action);
      continue;
    }
    const draw = drawCardAction(state);
    if (draw) reach(draw.state);
    if (state.phase !== GamePhase.Playing) break;
    const afterDraw = draw && choose(state, player, draw.drawnCard);
    if (afterDraw) act(player, afterDraw);
    else reach(passTurn(state));
  }
  // It can be saved
  expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  return state;
}

function newGame(players: number, seed: number): GameState {
  return createGame({
    game: 'ruthless',
    mode: GameMode.LocalMultiplayer,
    playerNames: Array.from({ length: players }, (_, i) => `Player ${i + 1}`),
    aiPlayerCount: 0,
    seed,
  });
}

/** Never plays a card it doesn't have to, so hands grow and everyone becomes a ghost sooner. */
function hoarder(randomFn: () => number): Choose {
  const pick = <T>(items: readonly T[]) => items[Math.floor(randomFn() * items.length)]!;
  return (state, player, drawnCard) => {
    if (drawnCard) return null;
    const { hand } = state.players[player]!;
    if (state.question) {
      return { type: AIActionType.SpecialMove, move: { kind: 'bounty', cardId: pick(hand).id } };
    }
    const playable = getCurrentPlayerPlayableCards(state);
    const isFacing = !!ruthlessData(state).penalty;
    if (playable.length > 0 && (isFacing || randomFn() < 0.4)) {
      const cardIndex = hand.indexOf(pick(playable));
      return { type: AIActionType.PlayCard, cardIndex, chosenColor: pick(ALL_COLORS) };
    }
    return isFacing
      ? { type: AIActionType.SpecialMove, move: { kind: 'takePenalty' } }
      : { type: AIActionType.DrawCard };
  };
}

describe('whole rounds of Ruthless', () => {
  it.each(PLAYERS)('finishes 200 rounds with %i players', (players) => {
    const report = simulateRounds({ game: 'ruthless', players, rounds: 200 });
    expect(report).toMatchObject({ finished: 200, stuckSeeds: [] });
    for (const twist of ['penalty passed on', 'Shield', 'player borrows', 'interest paid']) {
      expect(report.twists[twist]).toBeGreaterThan(0);
    }
    expect(report.specialMoves.repay).toBeGreaterThan(0);
  });

  it.each(PLAYERS)('keeps every rule in a whole game with %i players', (players) => {
    const random = new SeededRandom(players).randomFn();
    let state = newGame(players, players);
    const { computer } = rulesOf(state);
    const choose: Choose = (now, player, drawnCard) =>
      drawnCard
        ? computer.chooseAfterDraw(now, player, drawnCard, random)
        : computer.chooseAction(now, player, random);
    while (state.phase !== GamePhase.GameOver) {
      state = endRound(playRound(state, choose))!;
      if (state.phase === GamePhase.RoundEnd) state = startNewRound(state)!;
    }
    expect(Math.max(...Object.values(state.scores))).toBeGreaterThanOrEqual(500);
  });

  it.each(PLAYERS)('keeps every rule when %i players collect cards', (players) => {
    const random = new SeededRandom(players).randomFn();
    for (let seed = 1; seed <= 5; seed++) playRound(newGame(players, seed), hoarder(random));
  });
});
