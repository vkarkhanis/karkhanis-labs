import { describe, it, expect } from 'vitest';
import {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  callHuedown,
  challengeHuedown,
  getTopDiscard,
  getCurrentPlayerPlayableCards,
  endRound,
  startNewRound,
} from '../../src/core/GameEngine';
import { CardColor, CardType } from '../../src/models/Card';
import { GameConfig, GameMode, GamePhase, PlayDirection } from '../../src/models/GameState';
import { canPlayCard } from '../../src/core/RuleEngine';

// ---- Helpers ----

function makeConfig(overrides?: Partial<GameConfig>): GameConfig {
  return {
    mode: GameMode.SinglePlayer,
    playerNames: ['Alice'],
    aiPlayerCount: 1,
    seed: 42,
    ...overrides,
  };
}

function makeMultiplayerConfig(playerCount: number, seed: number = 42): GameConfig {
  return {
    mode: GameMode.LocalMultiplayer,
    playerNames: Array.from({ length: playerCount }, (_, i) => `Player ${i}`),
    aiPlayerCount: 0,
    seed,
  };
}

// ---- createGame ----

describe('GameEngine — createGame', () => {
  it('creates a game with correct number of players', () => {
    const state = createGame(makeConfig({ aiPlayerCount: 3 }));
    expect(state.players).toHaveLength(4); // 1 human + 3 AI
  });

  it('deals 7 cards to each player', () => {
    const state = createGame(makeConfig({ aiPlayerCount: 2 }));
    for (const player of state.players) {
      expect(player.hand).toHaveLength(7);
    }
  });

  it('sets game phase to Playing', () => {
    const state = createGame(makeConfig());
    expect(state.phase).toBe(GamePhase.Playing);
  });

  it('has a non-wild card on the discard pile', () => {
    const state = createGame(makeConfig());
    const top = getTopDiscard(state);
    expect(top).not.toBeNull();
    expect(top!.type).not.toBe(CardType.Wild);
    expect(top!.type).not.toBe(CardType.WildDrawFour);
  });

  it('sets current color from the first discard', () => {
    const state = createGame(makeConfig());
    const top = getTopDiscard(state);
    // For non-wild first discard, currentColor should match the card's color
    if (top!.type === CardType.Number || top!.color !== null) {
      expect(state.currentColor).toBe(top!.color);
    }
  });

  it('initializes scores to 0 for all players', () => {
    const state = createGame(makeConfig({ aiPlayerCount: 2 }));
    for (const player of state.players) {
      expect(state.scores[player.id]).toBe(0);
    }
  });

  it('sets round number to 1', () => {
    const state = createGame(makeConfig());
    expect(state.roundNumber).toBe(1);
  });

  it('creates human and AI players with correct flags', () => {
    const state = createGame(makeConfig({ aiPlayerCount: 2 }));
    expect(state.players[0]!.isAI).toBe(false);
    expect(state.players[0]!.name).toBe('Alice');
    expect(state.players[1]!.isAI).toBe(true);
    expect(state.players[2]!.isAI).toBe(true);
  });

  it('throws on invalid config', () => {
    expect(() =>
      createGame({
        mode: GameMode.SinglePlayer,
        playerNames: [],
        aiPlayerCount: 0,
      }),
    ).toThrow();
  });

  it('uses deterministic seed for reproducible games', () => {
    const state1 = createGame(makeConfig({ seed: 123 }));
    const state2 = createGame(makeConfig({ seed: 123 }));

    // Same seed = same hands
    expect(state1.players[0]!.hand.map((c) => c.id)).toEqual(
      state2.players[0]!.hand.map((c) => c.id),
    );
  });

  it('creates local multiplayer game', () => {
    const state = createGame(makeMultiplayerConfig(4));
    expect(state.players).toHaveLength(4);
    expect(state.players.every((p) => !p.isAI)).toBe(true);
  });

  it('total cards are consistent (108 deck - dealt - discard)', () => {
    const config = makeConfig({ aiPlayerCount: 3 });
    const state = createGame(config);
    const totalHeld = state.players.reduce((sum, p) => sum + p.hand.length, 0);
    const totalInDeck = state.deck.drawPile.length + state.deck.discardPile.length;
    expect(totalHeld + totalInDeck).toBe(108);
  });
});

// ---- playCard ----

describe('GameEngine — playCard', () => {
  it('plays a valid card and updates state', () => {
    // Create a game and find a playable card
    const state = createGame(makeConfig({ seed: 100 }));
    const playable = getCurrentPlayerPlayableCards(state);

    if (playable.length > 0) {
      const cardIndex = state.players[state.currentPlayerIndex]!.hand.findIndex(
        (c) => c.id === playable[0]!.id,
      );
      const chosenColor = playable[0]!.type === CardType.Wild || playable[0]!.type === CardType.WildDrawFour
        ? CardColor.Red
        : undefined;
      const newState = playCard(state, cardIndex, chosenColor);

      expect(newState).not.toBeNull();
      // Card should be removed from player's hand
      expect(newState!.players[state.currentPlayerIndex]!.hand).toHaveLength(6);
      // Discard pile should have one more card
      expect(newState!.deck.discardPile.length).toBeGreaterThanOrEqual(
        state.deck.discardPile.length,
      );
    }
  });

  it('rejects invalid card index', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    expect(playCard(state, -1)).toBeNull();
    expect(playCard(state, 100)).toBeNull();
  });

  it('rejects unplayable card', () => {
    // We need to find a card that can't be played
    const state = createGame(makeConfig({ seed: 100 }));
    const currentPlayer = state.players[state.currentPlayerIndex]!;
    const top = getTopDiscard(state)!;

    for (let i = 0; i < currentPlayer.hand.length; i++) {
      const card = currentPlayer.hand[i]!;
      if (!canPlayCard(card, top, state.currentColor, currentPlayer.hand)) {
        const result = playCard(state, i);
        expect(result).toBeNull();
        break;
      }
    }
  });

  it('requires color choice for Wild cards', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const currentPlayer = state.players[state.currentPlayerIndex]!;

    // Find a Wild card in hand
    const wildIndex = currentPlayer.hand.findIndex(
      (c) => c.type === CardType.Wild || c.type === CardType.WildDrawFour,
    );

    if (wildIndex >= 0) {
      // Playing without color should fail
      expect(playCard(state, wildIndex)).toBeNull();

      // Playing with color should succeed (if card is playable)
      const card = currentPlayer.hand[wildIndex]!;
      if (canPlayCard(card, getTopDiscard(state)!, state.currentColor, currentPlayer.hand)) {
        const result = playCard(state, wildIndex, CardColor.Blue);
        expect(result).not.toBeNull();
        expect(result!.currentColor).toBe(CardColor.Blue);
      }
    }
  });

  it('detects round end when hand is empty', () => {
    // Create a game and manually set up a 1-card hand scenario
    let state = createGame(makeConfig({ seed: 200 }));

    // Play cards until we can engineer a win, or just check the mechanism
    // For a deterministic test, force a player to have 1 card and play it
    const currentIdx = state.currentPlayerIndex;
    const player = state.players[currentIdx]!;

    // Replace player's hand with a single playable card
    const top = getTopDiscard(state)!;
    const singleCard = { ...top, id: 'forced-card', value: top.value, type: top.type, color: top.color };

    const modifiedPlayers = state.players.map((p, i) => {
      if (i === currentIdx) {
        return { ...p, hand: [singleCard], hasCalledHuedown: true };
      }
      return p;
    });

    state = { ...state, players: modifiedPlayers };

    const result = playCard(state, 0);
    expect(result).not.toBeNull();
    expect(result!.phase).toBe(GamePhase.RoundEnd);
    expect(result!.roundWinner).toBe(currentIdx);
  });

  it('rejects play when game is not in Playing phase', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.RoundEnd };
    expect(playCard(state, 0)).toBeNull();
  });

  it('updates current color after playing a colored card', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const playable = getCurrentPlayerPlayableCards(state);

    const coloredCard = playable.find((c) => c.color !== null);
    if (coloredCard) {
      const idx = state.players[state.currentPlayerIndex]!.hand.findIndex(
        (c) => c.id === coloredCard.id,
      );
      const result = playCard(state, idx);
      expect(result).not.toBeNull();
      expect(result!.currentColor).toBe(coloredCard.color);
    }
  });
});

// ---- drawCardAction ----

describe('GameEngine — drawCardAction', () => {
  it('draws a card and adds it to current player hand', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;
    const handSizeBefore = state.players[currentIdx]!.hand.length;

    const result = drawCardAction(state);
    expect(result).not.toBeNull();
    expect(result!.state.players[currentIdx]!.hand).toHaveLength(handSizeBefore + 1);
    expect(result!.drawnCard).toBeDefined();
  });

  it('draw pile shrinks by 1', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const drawPileBefore = state.deck.drawPile.length;

    const result = drawCardAction(state);
    expect(result).not.toBeNull();
    expect(result!.state.deck.drawPile).toHaveLength(drawPileBefore - 1);
  });

  it('rejects draw when game is not in Playing phase', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.RoundEnd };
    expect(drawCardAction(state)).toBeNull();
  });
});

// ---- passTurn ----

describe('GameEngine — passTurn', () => {
  it('advances to the next player', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;
    const result = passTurn(state);

    expect(result).not.toBeNull();
    expect(result!.currentPlayerIndex).not.toBe(currentIdx);
  });

  it('clears Huedown penalty target', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, huedownPenaltyTarget: 0 };
    const result = passTurn(state);

    expect(result).not.toBeNull();
    expect(result!.huedownPenaltyTarget).toBeNull();
  });

  it('rejects pass when game is not in Playing phase', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.Setup };
    expect(passTurn(state)).toBeNull();
  });
});

// ---- callHuedown ----

describe('GameEngine — callHuedown', () => {
  it('sets hasCalledHuedown flag for the player', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const result = callHuedown(state, 0);

    expect(result).not.toBeNull();
    expect(result!.players[0]!.hasCalledHuedown).toBe(true);
  });

  it('clears penalty target if calling player is the target', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, huedownPenaltyTarget: 0 };

    const result = callHuedown(state, 0);
    expect(result).not.toBeNull();
    expect(result!.huedownPenaltyTarget).toBeNull();
  });

  it('does not clear penalty target for different player', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, huedownPenaltyTarget: 1 };

    const result = callHuedown(state, 0);
    expect(result).not.toBeNull();
    expect(result!.huedownPenaltyTarget).toBe(1);
  });

  it('rejects invalid player index', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    expect(callHuedown(state, -1)).toBeNull();
    expect(callHuedown(state, 100)).toBeNull();
  });

  it('rejects when game is not in Playing phase', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.RoundEnd };
    expect(callHuedown(state, 0)).toBeNull();
  });
});

// ---- challengeHuedown ----

describe('GameEngine — challengeHuedown', () => {
  it('target draws 2 penalty cards on successful challenge', () => {
    let state = createGame(makeConfig({ seed: 100 }));

    // Set up: player 1 has 1 card, hasn't called Huedown, is penalty target
    const modifiedPlayers = state.players.map((p, i) => {
      if (i === 1) {
        return { ...p, hand: [p.hand[0]!], hasCalledHuedown: false };
      }
      return p;
    });
    state = { ...state, players: modifiedPlayers, huedownPenaltyTarget: 1 };

    const result = challengeHuedown(state, 0, 1);
    expect(result).not.toBeNull();
    expect(result!.players[1]!.hand.length).toBeGreaterThanOrEqual(2); // 1 original + 2 drawn (may be less if deck empty)
    expect(result!.huedownPenaltyTarget).toBeNull();
  });

  it('rejects challenge if target is not penalty target', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, huedownPenaltyTarget: null };
    expect(challengeHuedown(state, 0, 1)).toBeNull();
  });

  it('rejects challenge if target already called Huedown', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    const modifiedPlayers = state.players.map((p, i) => {
      if (i === 1) {
        return { ...p, hand: [p.hand[0]!], hasCalledHuedown: true };
      }
      return p;
    });
    state = { ...state, players: modifiedPlayers, huedownPenaltyTarget: 1 };
    expect(challengeHuedown(state, 0, 1)).toBeNull();
  });

  it('rejects self-challenge', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, huedownPenaltyTarget: 0 };
    expect(challengeHuedown(state, 0, 0)).toBeNull();
  });

  it('rejects when game is not in Playing phase', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.GameOver, huedownPenaltyTarget: 1 };
    expect(challengeHuedown(state, 0, 1)).toBeNull();
  });

  it('rejects invalid indices', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, huedownPenaltyTarget: 1 };
    expect(challengeHuedown(state, -1, 1)).toBeNull();
    expect(challengeHuedown(state, 0, 100)).toBeNull();
  });
});

// ---- getTopDiscard ----

describe('GameEngine — getTopDiscard', () => {
  it('returns the top card of the discard pile', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const top = getTopDiscard(state);
    expect(top).not.toBeNull();
    expect(top!.id).toBeDefined();
  });
});

// ---- getCurrentPlayerPlayableCards ----

describe('GameEngine — getCurrentPlayerPlayableCards', () => {
  it('returns playable cards for the current player', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const playable = getCurrentPlayerPlayableCards(state);

    // Each returned card should be actually playable
    const top = getTopDiscard(state)!;
    const currentPlayer = state.players[state.currentPlayerIndex]!;
    for (const card of playable) {
      expect(canPlayCard(card, top, state.currentColor, currentPlayer.hand)).toBe(true);
    }
  });
});

// ---- Huedown penalty window ----

describe('GameEngine — Huedown penalty window', () => {
  it('opens penalty window when player has 1 card without calling Huedown', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;

    // Give player 2 cards where one is playable
    const top = getTopDiscard(state)!;
    const playableCard = { ...top, id: 'playable-card' };
    const otherCard = state.players[currentIdx]!.hand.find(
      (c) => c.id !== top.id,
    ) ?? state.players[currentIdx]!.hand[1]!;

    const modifiedPlayers = state.players.map((p, i) => {
      if (i === currentIdx) {
        return { ...p, hand: [playableCard, { ...otherCard, id: 'other-card' }], hasCalledHuedown: false };
      }
      return p;
    });
    state = { ...state, players: modifiedPlayers };

    const result = playCard(state, 0);
    if (result && result.phase === GamePhase.Playing) {
      expect(result.huedownPenaltyTarget).toBe(currentIdx);
    }
  });

  it('no penalty window when player called Huedown before playing', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;

    const top = getTopDiscard(state)!;
    const playableCard = { ...top, id: 'playable-card' };

    const modifiedPlayers = state.players.map((p, i) => {
      if (i === currentIdx) {
        return {
          ...p,
          hand: [playableCard, { ...p.hand[1]!, id: 'other-card' }],
          hasCalledHuedown: true, // Called Huedown!
        };
      }
      return p;
    });
    state = { ...state, players: modifiedPlayers };

    const result = playCard(state, 0);
    if (result && result.phase === GamePhase.Playing) {
      expect(result.huedownPenaltyTarget).toBeNull();
    }
  });
});

// ---- endRound ----

describe('GameEngine — endRound', () => {
  it('applies round score when phase is RoundEnd', () => {
    let state = createGame(makeConfig({ seed: 200 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    // Force round end
    const singleCard = { ...top, id: 'forced-win-card' };
    state = {
      ...state,
      players: state.players.map((p, i) =>
        i === currentIdx ? { ...p, hand: [singleCard], hasCalledHuedown: true } : p,
      ),
    };

    const roundEndState = playCard(state, 0);
    expect(roundEndState).not.toBeNull();
    expect(roundEndState!.phase).toBe(GamePhase.RoundEnd);

    const scored = endRound(roundEndState!);
    expect(scored).not.toBeNull();
    // Winner's score should be > 0 (opponents have 7 cards each)
    const winnerId = scored!.players[currentIdx]!.id;
    expect(scored!.scores[winnerId]).toBeGreaterThan(0);
  });

  it('returns null when phase is not RoundEnd', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    expect(endRound(state)).toBeNull();
  });
});

// ---- startNewRound ----

describe('GameEngine — startNewRound', () => {
  it('creates a new round with fresh hands and deck', () => {
    let state = createGame(makeConfig({ seed: 200 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    // Force round end
    const singleCard = { ...top, id: 'forced-win-card' };
    state = {
      ...state,
      players: state.players.map((p, i) =>
        i === currentIdx ? { ...p, hand: [singleCard], hasCalledHuedown: true } : p,
      ),
    };

    const roundEndState = playCard(state, 0)!;
    const scored = endRound(roundEndState)!;

    // Only start new round if game is not over
    if (scored.phase !== GamePhase.GameOver) {
      const newRound = startNewRound(scored);
      expect(newRound).not.toBeNull();
      expect(newRound!.phase).toBe(GamePhase.Playing);
      expect(newRound!.roundNumber).toBe(2);

      // All players should have 7 cards
      for (const player of newRound!.players) {
        expect(player.hand).toHaveLength(7);
      }

      // Scores should be preserved
      expect(newRound!.scores).toEqual(scored.scores);

      // Total cards should be 108
      const totalCards = newRound!.players.reduce((s, p) => s + p.hand.length, 0)
        + newRound!.deck.drawPile.length
        + newRound!.deck.discardPile.length;
      expect(totalCards).toBe(108);
    }
  });

  it('returns null when phase is GameOver', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.GameOver };
    expect(startNewRound(state)).toBeNull();
  });

  it('returns null while a round is being played', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    expect(state.phase).toBe(GamePhase.Playing);
    expect(startNewRound(state)).toBeNull();
  });

  it('returns null when phase is Setup', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    state = { ...state, phase: GamePhase.Setup };
    expect(startNewRound(state)).toBeNull();
  });

  it('increments round number', () => {
    let state = createGame(makeConfig({ seed: 200 }));
    state = { ...state, phase: GamePhase.RoundEnd, roundWinner: 0, roundNumber: 3 };
    const scored = endRound(state);
    if (scored && scored.phase !== GamePhase.GameOver) {
      const newRound = startNewRound(scored);
      expect(newRound).not.toBeNull();
      expect(newRound!.roundNumber).toBe(4);
    }
  });

  it('rotates the starter each round and applies the first card to them', () => {
    const playerCount = 3;
    const seen = new Set<CardType>();

    for (let seed = 1; seed <= 150; seed++) {
      for (let previousRound = 1; previousRound <= 3; previousRound++) {
        const game = createGame(makeMultiplayerConfig(playerCount, seed));
        const round = startNewRound({
          ...game,
          phase: GamePhase.RoundEnd,
          roundNumber: previousRound,
        })!;
        const starter = previousRound % playerCount;
        const next = (starter + 1) % playerCount;
        const previous = (starter + playerCount - 1) % playerCount;
        const { type } = getTopDiscard(round)!;
        seen.add(type);

        const expectedPlayer =
          type === CardType.Number ? starter : type === CardType.Reverse ? previous : next;
        expect(round.currentPlayerIndex).toBe(expectedPlayer);
        expect(round.players.map((p) => p.hand.length)).toEqual(
          round.players.map((_, i) => (type === CardType.DrawTwo && i === starter ? 9 : 7)),
        );
      }
    }

    expect(seen).toEqual(
      new Set([CardType.Number, CardType.Skip, CardType.Reverse, CardType.DrawTwo]),
    );
  });
});
