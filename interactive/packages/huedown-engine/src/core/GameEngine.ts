/**
 * Huedown Game Engine — main game loop, setup, turn management, and state transitions.
 *
 * Runs the full game lifecycle, which every game shares. What differs between games (the deck,
 * legal plays, card effects, points and special moves) comes from its `GameRules`.
 * - Game creation and dealing
 * - First discard card handling (reshuffle if the card can't start a round)
 * - Turn flow: play card, draw card, special moves and answers
 * - Huedown call and challenge mechanics
 * - Round end detection
 * - Draw pile exhaustion and reshuffle
 */

import { Card, CardColor } from '../models/Card';
import { DeckState, createDeckState, drawCard as drawFromDeck } from '../models/Deck';
import { Player, createPlayer, addCardsToHand, removeCardFromHand } from '../models/Player';
import {
  GameState,
  GameConfig,
  GamePhase,
  PlayDirection,
  SpecialMove,
  getTopDiscard,
} from '../models/GameState';
import { rulesOf } from '../games';
import type { GameRules } from '../games/GameRules';
import { validateGameConfig } from '../utils/validators';
import { getNextPlayerIndex } from './ActionResolver';
import { applyRoundScore } from './ScoreEngine';
import { SeededRandom, shuffle } from '@ki/shared-utils';

export { getTopDiscard };

/**
 * Events emitted by the game engine.
 */
export interface GameEvents {
  gameCreated: { state: GameState };
  cardPlayed: { playerIndex: number; card: Card; chosenColor?: CardColor };
  cardDrawn: { playerIndex: number; card: Card };
  turnChanged: { playerIndex: number };
  directionChanged: { direction: PlayDirection };
  huedownCallMade: { playerIndex: number };
  huedownChallengeSuccess: { challengerIndex: number; targetIndex: number; penaltyCards: number };
  huedownChallengeFail: { challengerIndex: number; targetIndex: number };
  playerSkipped: { playerIndex: number };
  cardsDrawnByEffect: { playerIndex: number; count: number };
  roundEnd: { winnerIndex: number };
  gameOver: { winnerIndex: number };
  drawPileReshuffled: {};
}

/**
 * Creates a new game from the given configuration.
 * Deals 7 cards to each player, flips first discard card, and applies first-card effects.
 *
 * @throws Error if the game configuration is invalid
 */
export function createGame(config: GameConfig): GameState {
  const validation = validateGameConfig(config);
  if (!validation.valid) {
    throw new Error(`Invalid game config: ${validation.error}`);
  }

  // Create players
  const players: Player[] = [];

  // Human players
  for (let i = 0; i < config.playerNames.length; i++) {
    players.push(createPlayer(`human-${i}`, config.playerNames[i]!, false));
  }

  // AI players
  for (let i = 0; i < config.aiPlayerCount; i++) {
    players.push(createPlayer(`ai-${i}`, `AI Player ${i + 1}`, true));
  }

  return dealRound(
    {
      config,
      phase: GamePhase.Playing,
      players,
      deck: { drawPile: [], discardPile: [] },
      currentPlayerIndex: 0,
      direction: PlayDirection.Clockwise,
      currentColor: null,
      scores: Object.fromEntries(players.map((p) => [p.id, 0])),
      roundWinner: null,
      gameWinner: null,
      roundNumber: 1,
      huedownPenaltyTarget: null,
    },
    seededRandom(config.seed),
  );
}

/**
 * Plays a card from the current player's hand.
 *
 * @param state Current game state
 * @param cardIndex Index of the card in the player's hand to play
 * @param chosenColor Color chosen, if the card needs one
 * @returns Updated game state, or null if the play is invalid
 */
export function playCard(
  state: GameState,
  cardIndex: number,
  chosenColor?: CardColor,
): GameState | null {
  if (!canTakeTurn(state)) {
    return null;
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer) return null;

  // Validate card index
  if (cardIndex < 0 || cardIndex >= currentPlayer.hand.length) {
    return null;
  }

  const card = currentPlayer.hand[cardIndex]!;
  const rules = rulesOf(state);

  // Check if the card can be played
  if (!rules.canPlay(state, card)) {
    return null;
  }

  const needsColor = rules.needsColor(card);
  if (needsColor && !chosenColor) {
    return null;
  }

  const randomFn = seededRandom(state.config.seed, state.roundNumber + state.currentPlayerIndex);

  // Remove card from player's hand
  const [removedCard, updatedPlayer] = removeCardFromHand(currentPlayer, card.id);
  if (!removedCard) return null;

  // Update the players array
  const players = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? updatedPlayer : p,
  );

  // Place card on discard pile
  const deck: DeckState = {
    drawPile: state.deck.drawPile,
    discardPile: [...state.deck.discardPile, removedCard],
  };

  // Determine new current color
  const newColor: CardColor | null = needsColor ? chosenColor! : card.color;

  // Check for Huedown penalty window:
  // If the player now has 1 card and hasn't called Huedown, open the penalty window
  let huedownPenaltyTarget: number | null = null;
  if (updatedPlayer.hand.length === 1 && !updatedPlayer.hasCalledHuedown) {
    huedownPenaltyTarget = state.currentPlayerIndex;
  }

  let played: GameState = { ...state, players, deck, currentColor: newColor, huedownPenaltyTarget };

  // An empty hand wins the round, unless the game gives this player new cards
  if (updatedPlayer.hand.length === 0) {
    const refilled = rules.refillHand?.(played, state.currentPlayerIndex, randomFn);
    if (!refilled) {
      return { ...played, phase: GamePhase.RoundEnd, roundWinner: state.currentPlayerIndex };
    }
    played = refilled;
  }

  // The game applies the card's effect and says who is next
  return resetNextCall(rules.applyCard(played, removedCard, chosenColor, randomFn));
}

/**
 * A player answers the open question, or the current player makes a special move of this game.
 *
 * @returns Updated game state, or null if it is not this player's move or the game refuses it
 */
export function makeSpecialMove(
  state: GameState,
  playerIndex: number,
  move: SpecialMove,
): GameState | null {
  if (state.phase !== GamePhase.Playing || !movingPlayers(state).includes(playerIndex)) {
    return null;
  }

  const randomFn = seededRandom(
    state.config.seed,
    state.roundNumber + playerIndex + state.deck.drawPile.length,
  );
  const next = rulesOf(state).makeSpecialMove?.(state, playerIndex, move, randomFn) ?? null;
  if (!next || next.currentPlayerIndex === state.currentPlayerIndex) return next;
  return resetNextCall(next);
}

/**
 * Indexes of the players the game is waiting for: those who must answer the open question, or else
 * the current player.
 */
export function movingPlayers(state: GameState): readonly number[] {
  return state.question ? state.question.waitingFor : [state.currentPlayerIndex];
}

/** Whether the current player can draw or pass now. */
export function canDrawOrPass(state: GameState): boolean {
  return canTakeTurn(state) && (rulesOf(state).canDrawOrPass?.(state) ?? true);
}

/**
 * Current player draws a card from the draw pile.
 * Per the classic rules: draw ONE card. If it's playable, the player MAY play it.
 * This function only handles the draw; playing the drawn card is a separate action.
 *
 * @returns Updated game state with the drawn card info, or null if draw fails
 */
export function drawCardAction(
  state: GameState,
): { state: GameState; drawnCard: Card } | null {
  if (!canDrawOrPass(state)) {
    return null;
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer) return null;

  const randomFn = seededRandom(
    state.config.seed,
    state.roundNumber + state.deck.drawPile.length,
  );

  const [drawn, newDeck] = drawFromDeck(state.deck, randomFn);
  if (!drawn) return null;

  const updatedPlayer = addCardsToHand(currentPlayer, [drawn]);
  const players = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? updatedPlayer : p,
  );

  const next = { ...state, players, deck: newDeck };
  return {
    state: rulesOf(state).afterDraw?.(next, randomFn) ?? next,
    drawnCard: drawn,
  };
}

/**
 * Current player passes their turn (after drawing a card they can't or don't want to play).
 */
export function passTurn(state: GameState): GameState | null {
  if (!canDrawOrPass(state)) {
    return null;
  }

  const nextIndex = getNextPlayerIndex(
    state.currentPlayerIndex,
    state.direction,
    state.players.length,
  );

  return resetNextCall({
    ...(rulesOf(state).beforePass?.(state) ?? state),
    currentPlayerIndex: nextIndex,
    huedownPenaltyTarget: null,
  });
}

/**
 * Player calls Huedown. Must be called when a player is about to have 1 card.
 * In practice, a player should call Huedown before or when playing their second-to-last card.
 */
export function callHuedown(state: GameState, playerIndex: number): GameState | null {
  if (state.phase !== GamePhase.Playing) {
    return null;
  }

  if (playerIndex < 0 || playerIndex >= state.players.length) {
    return null;
  }

  const players = state.players.map((p, i) => {
    if (i === playerIndex) {
      return { ...p, hasCalledHuedown: true };
    }
    return p;
  });

  // If this player was the penalty target, clear the penalty window
  const huedownPenaltyTarget =
    state.huedownPenaltyTarget === playerIndex ? null : state.huedownPenaltyTarget;

  return {
    ...state,
    players,
    huedownPenaltyTarget,
  };
}

/**
 * A player challenges another player for not calling Huedown.
 * If the target has 1 card and didn't call Huedown, they draw 2 penalty cards.
 *
 * @param state Current game state
 * @param challengerIndex Index of the player making the challenge
 * @param targetIndex Index of the player being challenged
 * @returns Updated game state (target may have drawn penalty cards), or null if challenge is invalid
 */
export function challengeHuedown(
  state: GameState,
  challengerIndex: number,
  targetIndex: number,
): GameState | null {
  if (state.phase !== GamePhase.Playing) {
    return null;
  }

  // Validate indices
  if (
    challengerIndex < 0 ||
    challengerIndex >= state.players.length ||
    targetIndex < 0 ||
    targetIndex >= state.players.length ||
    challengerIndex === targetIndex
  ) {
    return null;
  }

  // Challenge is only valid if the target is the current penalty target
  if (state.huedownPenaltyTarget !== targetIndex) {
    return null;
  }

  const target = state.players[targetIndex]!;

  // Target must have exactly 1 card and not have called Huedown
  if (target.hand.length !== 1 || target.hasCalledHuedown) {
    return null;
  }

  // Penalty: target draws 2 cards
  const randomFn = seededRandom(state.config.seed, state.roundNumber + 999);

  let deck = state.deck;
  const drawnCards: Card[] = [];

  for (let i = 0; i < 2; i++) {
    const [card, newDeck] = drawFromDeck(deck, randomFn);
    if (card === null) break;
    drawnCards.push(card);
    deck = newDeck;
  }

  const updatedTarget = addCardsToHand(target, drawnCards);
  const players = state.players.map((p, i) => {
    if (i === targetIndex) return updatedTarget;
    return p;
  });

  return {
    ...state,
    players,
    deck,
    huedownPenaltyTarget: null,
  };
}

/**
 * Returns the playable cards for the current player. There are none while a question is open.
 */
export function getCurrentPlayerPlayableCards(state: GameState): Card[] {
  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer || state.question) return [];

  const rules = rulesOf(state);
  return currentPlayer.hand.filter((card) => rules.canPlay(state, card));
}

/**
 * Ends the current round: applies scoring, checks for game winner.
 * Must be called when game is in RoundEnd phase.
 *
 * @returns Updated state with scores applied. Phase will be GameOver if winner reached winning score.
 */
export function endRound(state: GameState): GameState | null {
  if (state.phase !== GamePhase.RoundEnd) {
    return null;
  }

  return applyRoundScore(state);
}

/**
 * Starts a new round after a round has ended (and game is not over).
 * Resets deck, deals new hands, rotates starting player.
 *
 * @param state Game state after endRound (phase should be RoundEnd with scores applied)
 * @returns Fresh game state for the new round, or null if game is over
 */
export function startNewRound(state: GameState): GameState | null {
  if (state.phase !== GamePhase.RoundEnd) {
    return null;
  }

  const newRoundNumber = state.roundNumber + 1;

  // Create a new seed for the new round (deterministic if original was seeded)
  const newSeed = state.config.seed !== undefined
    ? state.config.seed + newRoundNumber * 1000
    : undefined;

  return dealRound(
    {
      ...state,
      // Player 0 starts round 1, player 1 starts round 2, and so on
      currentPlayerIndex: (newRoundNumber - 1) % state.players.length,
      roundNumber: newRoundNumber,
    },
    seededRandom(newSeed),
  );
}

// ---- Internal helpers ----

/** Whether it is the current player's turn, with no question open. */
function canTakeTurn(state: GameState): boolean {
  return state.phase === GamePhase.Playing && !state.question;
}

/** The random function of a seeded game, or undefined to use Math.random. */
function seededRandom(seed: number | undefined, offset = 0): (() => number) | undefined {
  return seed === undefined ? undefined : new SeededRandom(seed + offset).randomFn();
}

/** Forgets the last Huedown call of the player who is now to move. */
function resetNextCall(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((p, i) =>
      i === state.currentPlayerIndex ? { ...p, hasCalledHuedown: false } : p,
    ),
  };
}

/** Starts a round with a fresh deck: deals 7 cards each and turns over the first card. */
function dealRound(state: GameState, randomFn?: () => number): GameState {
  const rules = rulesOf(state);
  const emptyHands = state.players.map((p) => ({ ...p, hand: [], hasCalledHuedown: false }));
  const shuffled = createDeckState(randomFn, rules.buildDeck(randomFn));
  const { players, deck } = dealCards(emptyHands, shuffled, 7, randomFn);
  const { firstCard, finalDeck } = flipFirstDiscard(deck, rules, randomFn);

  return rules.startRound(
    {
      ...state,
      phase: GamePhase.Playing,
      players,
      deck: { drawPile: finalDeck.drawPile, discardPile: [firstCard] },
      direction: PlayDirection.Clockwise,
      currentColor: firstCard.color,
      roundWinner: null,
      huedownPenaltyTarget: null,
      question: undefined,
    },
    firstCard,
    randomFn,
  );
}

/**
 * Deals `count` cards to each player from the deck.
 */
function dealCards(
  players: Player[],
  deck: DeckState,
  count: number,
  randomFn?: () => number,
): { players: Player[]; deck: DeckState } {
  let currentDeck = deck;
  let updatedPlayers = [...players];

  // Deal one card at a time to each player, round-robin
  for (let round = 0; round < count; round++) {
    for (let p = 0; p < updatedPlayers.length; p++) {
      const [card, newDeck] = drawFromDeck(currentDeck, randomFn);
      if (card === null) break;
      updatedPlayers = updatedPlayers.map((player, idx) => {
        if (idx === p) return addCardsToHand(player, [card]);
        return player;
      });
      currentDeck = newDeck;
    }
  }

  return { players: updatedPlayers, deck: currentDeck };
}

/**
 * Flips the first discard card from the draw pile.
 * If it can't start a round, keep drawing until a valid card is found,
 * putting the others back into the deck and reshuffling.
 */
function flipFirstDiscard(
  deck: DeckState,
  rules: GameRules,
  randomFn?: () => number,
): { firstCard: Card; finalDeck: DeckState } {
  let currentDeck = deck;
  const setAside: Card[] = [];

  while (true) {
    const [card, newDeck] = drawFromDeck(currentDeck, randomFn);
    if (card === null) {
      // Extremely unlikely: no card can start a round (impossible in the standard deck)
      throw new Error('Cannot find a valid first discard card');
    }

    if (rules.isValidFirstDiscard(card)) {
      // Put any cards set aside back into the draw pile and reshuffle
      if (setAside.length > 0) {
        const newDrawPile = [...setAside, ...newDeck.drawPile];
        // Simple reshuffle of draw pile
        const reshuffled = shuffle(newDrawPile, randomFn);
        return {
          firstCard: card,
          finalDeck: { drawPile: reshuffled, discardPile: newDeck.discardPile },
        };
      }
      return { firstCard: card, finalDeck: newDeck };
    }

    // Set the card aside and try again
    setAside.push(card);
    currentDeck = newDeck;
  }
}
