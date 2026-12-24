/**
 * Huedown Game Engine — main game loop, setup, turn management, and state transitions.
 *
 * Implements the full game lifecycle per classic color-matching rules:
 * - Game creation and dealing
 * - First discard card handling (reshuffle if Wild/WD4, apply action effects)
 * - Turn flow: play card, draw card
 * - Huedown call and challenge mechanics
 * - Round end detection
 * - Draw pile exhaustion and reshuffle
 */

import { Card, CardColor, CardType, isWildCard } from '../models/Card';
import { DeckState, createDeckState, drawCard as drawFromDeck } from '../models/Deck';
import { Player, createPlayer, addCardsToHand, removeCardFromHand } from '../models/Player';
import {
  GameState,
  GameConfig,
  GamePhase,
  PlayDirection,
} from '../models/GameState';
import { validateGameConfig } from '../utils/validators';
import { canPlayCard, getPlayableCards, isValidFirstDiscard } from './RuleEngine';
import {
  resolveAction,
  resolveFirstDiscardAction,
  getNextPlayerIndex,
} from './ActionResolver';
import { applyRoundScore } from './ScoreEngine';
import { SeededRandom, shuffle } from '@ki/shared-utils';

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

  const rng = config.seed !== undefined ? new SeededRandom(config.seed) : undefined;
  const randomFn = rng?.randomFn();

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

  // Create and shuffle deck
  let deck = createDeckState(randomFn);

  // Deal 7 cards to each player
  const dealtPlayers = dealCards(players, deck, 7, randomFn);
  const updatedPlayers = dealtPlayers.players;
  deck = dealtPlayers.deck;

  // Flip first discard card — reshuffle if Wild/WD4
  const { firstCard, finalDeck } = flipFirstDiscard(deck, randomFn);
  deck = finalDeck;

  // Place the first card on the discard pile
  deck = {
    drawPile: deck.drawPile,
    discardPile: [firstCard],
  };

  // Determine the current color from the first discard
  const currentColor = firstCard.color;

  // Build initial state
  let state: GameState = {
    config,
    phase: GamePhase.Playing,
    players: updatedPlayers,
    deck,
    currentPlayerIndex: 0,
    direction: PlayDirection.Clockwise,
    currentColor,
    scores: {},
    roundWinner: null,
    gameWinner: null,
    roundNumber: 1,
    huedownPenaltyTarget: null,
  };

  // Initialize scores
  for (const p of state.players) {
    state.scores[p.id] = 0;
  }

  // Apply first discard card effects (if it's an action card)
  if (firstCard.type !== CardType.Number) {
    const result = resolveFirstDiscardAction(
      firstCard,
      state.players,
      state.deck,
      state.direction,
      randomFn,
    );
    state = {
      ...state,
      players: result.players,
      deck: result.deck,
      direction: result.direction,
      currentPlayerIndex: result.nextPlayerIndex,
    };
  }

  return state;
}

/**
 * Plays a card from the current player's hand.
 *
 * @param state Current game state
 * @param cardIndex Index of the card in the player's hand to play
 * @param chosenColor Color chosen if playing a Wild or Wild Draw Four
 * @returns Updated game state, or null if the play is invalid
 */
export function playCard(
  state: GameState,
  cardIndex: number,
  chosenColor?: CardColor,
): GameState | null {
  if (state.phase !== GamePhase.Playing) {
    return null;
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer) return null;

  // Validate card index
  if (cardIndex < 0 || cardIndex >= currentPlayer.hand.length) {
    return null;
  }

  const card = currentPlayer.hand[cardIndex]!;
  const topDiscard = getTopDiscard(state);
  if (!topDiscard) return null;

  // Check if the card can be played
  if (!canPlayCard(card, topDiscard, state.currentColor, currentPlayer.hand)) {
    return null;
  }

  // Wild/WD4 require a chosen color
  if (isWildCard(card) && !chosenColor) {
    return null;
  }

  const rng = state.config.seed !== undefined ? new SeededRandom(state.config.seed + state.roundNumber + state.currentPlayerIndex) : undefined;
  const randomFn = rng?.randomFn();

  // Remove card from player's hand
  const [removedCard, updatedPlayer] = removeCardFromHand(currentPlayer, card.id);
  if (!removedCard) return null;

  // Update the players array
  let players = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? updatedPlayer : p,
  );

  // Place card on discard pile
  let deck: DeckState = {
    drawPile: state.deck.drawPile,
    discardPile: [...state.deck.discardPile, removedCard],
  };

  // Determine new current color
  const newColor: CardColor | null = isWildCard(card) ? chosenColor! : card.color;

  // Check for Huedown penalty window:
  // If the player now has 1 card and hasn't called Huedown, open the penalty window
  let huedownPenaltyTarget: number | null = null;
  if (updatedPlayer.hand.length === 1 && !updatedPlayer.hasCalledHuedown) {
    huedownPenaltyTarget = state.currentPlayerIndex;
  }

  // Check if the player won the round (hand is empty)
  if (updatedPlayer.hand.length === 0) {
    return {
      ...state,
      players,
      deck,
      currentColor: newColor,
      phase: GamePhase.RoundEnd,
      roundWinner: state.currentPlayerIndex,
      huedownPenaltyTarget: null,
    };
  }

  // Resolve the action of the played card
  const actionResult = resolveAction(
    removedCard,
    state.currentPlayerIndex,
    players,
    deck,
    state.direction,
    chosenColor,
    randomFn,
  );

  // Reset the Huedown call flag for the next player
  const nextPlayers = actionResult.players.map((p, i) => {
    if (i === actionResult.nextPlayerIndex) {
      return { ...p, hasCalledHuedown: false };
    }
    return p;
  });

  return {
    ...state,
    players: nextPlayers,
    deck: actionResult.deck,
    direction: actionResult.direction,
    currentPlayerIndex: actionResult.nextPlayerIndex,
    currentColor: newColor,
    huedownPenaltyTarget,
  };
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
  if (state.phase !== GamePhase.Playing) {
    return null;
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer) return null;

  const rng = state.config.seed !== undefined ? new SeededRandom(state.config.seed + state.roundNumber + state.deck.drawPile.length) : undefined;
  const randomFn = rng?.randomFn();

  const [drawn, newDeck] = drawFromDeck(state.deck, randomFn);
  if (!drawn) return null;

  const updatedPlayer = addCardsToHand(currentPlayer, [drawn]);
  const players = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? updatedPlayer : p,
  );

  return {
    state: {
      ...state,
      players,
      deck: newDeck,
    },
    drawnCard: drawn,
  };
}

/**
 * Current player passes their turn (after drawing a card they can't or don't want to play).
 */
export function passTurn(state: GameState): GameState | null {
  if (state.phase !== GamePhase.Playing) {
    return null;
  }

  const nextIndex = getNextPlayerIndex(
    state.currentPlayerIndex,
    state.direction,
    state.players.length,
  );

  // Reset Huedown call for next player
  const players = state.players.map((p, i) => {
    if (i === nextIndex) {
      return { ...p, hasCalledHuedown: false };
    }
    return p;
  });

  return {
    ...state,
    players,
    currentPlayerIndex: nextIndex,
    huedownPenaltyTarget: null,
  };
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
  const rng = state.config.seed !== undefined ? new SeededRandom(state.config.seed + state.roundNumber + 999) : undefined;
  const randomFn = rng?.randomFn();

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
 * Gets the top card of the discard pile.
 */
export function getTopDiscard(state: GameState): Card | null {
  const { discardPile } = state.deck;
  if (discardPile.length === 0) return null;
  return discardPile[discardPile.length - 1]!;
}

/**
 * Returns the playable cards for the current player.
 */
export function getCurrentPlayerPlayableCards(state: GameState): Card[] {
  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer) return [];

  const topDiscard = getTopDiscard(state);
  if (!topDiscard) return [];

  return getPlayableCards(currentPlayer.hand, topDiscard, state.currentColor);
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
  // Can only start new round if we're in RoundEnd (scores applied) and game is not over
  if (state.phase === GamePhase.GameOver || state.phase === GamePhase.Setup) {
    return null;
  }

  const newRoundNumber = state.roundNumber + 1;

  // Create a new seed for the new round (deterministic if original was seeded)
  const newSeed = state.config.seed !== undefined
    ? state.config.seed + newRoundNumber * 1000
    : undefined;

  const rng = newSeed !== undefined ? new SeededRandom(newSeed) : undefined;
  const randomFn = rng?.randomFn();

  // Reset players — clear hands and Huedown flags, keep IDs and names
  let players: Player[] = state.players.map((p) => ({
    ...p,
    hand: [],
    hasCalledHuedown: false,
  }));

  // Create and shuffle a fresh deck
  let deck = createDeckState(randomFn);

  // Deal 7 cards to each player
  const dealtPlayers = dealCards(players, deck, 7, randomFn);
  players = dealtPlayers.players;
  deck = dealtPlayers.deck;

  // Flip first discard card
  const { firstCard, finalDeck } = flipFirstDiscard(deck, randomFn);
  deck = finalDeck;

  // Place first card on discard pile
  deck = {
    drawPile: deck.drawPile,
    discardPile: [firstCard],
  };

  const currentColor = firstCard.color;

  // Rotate starting player: advance from the previous round's first player
  const startingPlayerIndex = newRoundNumber % state.players.length;

  let newState: GameState = {
    ...state,
    phase: GamePhase.Playing,
    players,
    deck,
    currentPlayerIndex: startingPlayerIndex,
    direction: PlayDirection.Clockwise,
    currentColor,
    roundWinner: null,
    roundNumber: newRoundNumber,
    huedownPenaltyTarget: null,
  };

  // Apply first discard card effects
  if (firstCard.type !== CardType.Number) {
    const result = resolveFirstDiscardAction(
      firstCard,
      newState.players,
      newState.deck,
      newState.direction,
      randomFn,
    );

    // Adjust the resolved indices relative to the starting player
    newState = {
      ...newState,
      players: result.players,
      deck: result.deck,
      direction: result.direction,
      currentPlayerIndex: result.nextPlayerIndex,
    };
  }

  return newState;
}

// ---- Internal helpers ----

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
 * If it's a Wild or Wild Draw Four, keep drawing until a valid card is found,
 * putting the wild cards back into the deck and reshuffling.
 */
function flipFirstDiscard(
  deck: DeckState,
  randomFn?: () => number,
): { firstCard: Card; finalDeck: DeckState } {
  let currentDeck = deck;
  const wildCards: Card[] = [];

  while (true) {
    const [card, newDeck] = drawFromDeck(currentDeck, randomFn);
    if (card === null) {
      // Extremely unlikely: all cards are wild (impossible in standard deck, but handle gracefully)
      throw new Error('Cannot find a valid first discard card');
    }

    if (isValidFirstDiscard(card)) {
      // Put any wild cards back into the draw pile and reshuffle
      if (wildCards.length > 0) {
        const newDrawPile = [...wildCards, ...newDeck.drawPile];
        // Simple reshuffle of draw pile
        const reshuffled = shuffle(newDrawPile, randomFn);
        return {
          firstCard: card,
          finalDeck: { drawPile: reshuffled, discardPile: newDeck.discardPile },
        };
      }
      return { firstCard: card, finalDeck: newDeck };
    }

    // Card is Wild/WD4 — set it aside and try again
    wildCards.push(card);
    currentDeck = newDeck;
  }
}
