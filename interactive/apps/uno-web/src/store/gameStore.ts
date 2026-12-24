import { create } from 'zustand';
import {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  callUno,
  challengeUno,
  endRound,
  startNewRound,
  getCurrentPlayerPlayableCards,
  chooseAction,
  chooseAfterDraw,
  AIActionType,
} from '@ki/uno-engine';
import type { GameState, GameConfig } from '@ki/uno-engine';
import type { CardColor } from '@ki/uno-engine';

interface GameStore {
  /** Current game state (null if no game active) */
  gameState: GameState | null;
  /** Whether an AI turn is in progress */
  aiThinking: boolean;
  /** Color picker open? */
  colorPickerOpen: boolean;
  /** Card index waiting for color selection */
  pendingWildCardIndex: number | null;
  /** Message to show temporarily */
  message: string | null;
  /** Game mode for turn enforcement */
  gameMode: 'SINGLE_PLAYER' | 'LOCAL_MULTIPLAYER' | null;
  /** Last AI action description for visualization */
  lastAiAction: string | null;
  /** Whether the UNO timer is active for the human player */
  unoTimerActive: boolean;
  /** Deadline timestamp (ms) for the UNO button press */
  unoTimerDeadline: number | null;
  /** Index of the player who must press UNO */
  unoTimerPlayerIndex: number | null;
  /** Handle for the penalty timeout so we can cancel it */
  _unoTimerHandle: ReturnType<typeof setTimeout> | null;

  // Actions
  startGame: (config: GameConfig) => void;
  playCardAction: (cardIndex: number, chosenColor?: CardColor) => void;
  drawCard: () => void;
  callUnoAction: () => void;
  pressUnoButton: () => void;
  challengeUnoAction: (targetIndex: number) => void;
  endRoundAction: () => void;
  startNewRoundAction: () => void;
  openColorPicker: (cardIndex: number) => void;
  closeColorPicker: () => void;
  setMessage: (msg: string | null) => void;
  resetGame: () => void;
}

const AI_TURN_DELAY_MS = 1000;
const UNO_TIMER_MS = 4000;

export const useGameStore = create<GameStore>((set, get) => ({
  gameState: null,
  aiThinking: false,
  colorPickerOpen: false,
  pendingWildCardIndex: null,
  message: null,
  gameMode: null,
  lastAiAction: null,
  unoTimerActive: false,
  unoTimerDeadline: null,
  unoTimerPlayerIndex: null,
  _unoTimerHandle: null,

  startGame: (config: GameConfig) => {
    const state = createGame(config);
    set({ gameState: state, aiThinking: false, message: null, gameMode: config.mode as 'SINGLE_PLAYER' | 'LOCAL_MULTIPLAYER', lastAiAction: null });
    // Check if AI goes first
    scheduleAITurn(state, set, get);
  },

  playCardAction: (cardIndex: number, chosenColor?: CardColor) => {
    const { gameState } = get();
    if (!gameState) return;

    const newState = playCard(gameState, cardIndex, chosenColor);
    if (!newState) {
      set({ message: 'Invalid move!' });
      setTimeout(() => set({ message: null }), 2000);
      return;
    }

    set({ gameState: newState, colorPickerOpen: false, pendingWildCardIndex: null });

    // Check if human just dropped to 1 card and didn't call UNO yet → start timer
    if (newState.unoPenaltyTarget !== null) {
      const targetPlayer = newState.players[newState.unoPenaltyTarget];
      if (targetPlayer && !targetPlayer.isAI) {
        startUnoTimer(newState.unoPenaltyTarget, set, get);
        return; // Don't schedule AI until UNO timer resolves
      }
    }

    scheduleAITurn(newState, set, get);
  },

  drawCard: () => {
    const { gameState } = get();
    if (!gameState) return;

    const result = drawCardAction(gameState);
    if (!result) {
      // No cards to draw, pass
      const passed = passTurn(gameState);
      if (passed) {
        set({ gameState: passed });
        scheduleAITurn(passed, set, get);
      }
      return;
    }

    set({ gameState: result.state });

    // Check if drawn card is playable
    const playable = getCurrentPlayerPlayableCards(result.state);
    const drawnIsPlayable = playable.some((c) => c.id === result.drawnCard.id);

    if (!drawnIsPlayable) {
      const passed = passTurn(result.state);
      if (passed) {
        set({ gameState: passed });
        scheduleAITurn(passed, set, get);
      }
    }
    // If drawn card is playable, human can click it to play
  },

  callUnoAction: () => {
    const { gameState } = get();
    if (!gameState) return;

    const currentIdx = gameState.currentPlayerIndex;
    const newState = callUno(gameState, currentIdx);
    if (newState) {
      set({ gameState: newState, message: 'UNO!' });
      setTimeout(() => set({ message: null }), 1500);
    }
  },

  pressUnoButton: () => {
    const { gameState, unoTimerActive, unoTimerPlayerIndex, _unoTimerHandle } = get();
    if (!gameState || !unoTimerActive || unoTimerPlayerIndex === null) return;

    // Cancel the penalty timeout
    if (_unoTimerHandle) clearTimeout(_unoTimerHandle);

    // Call UNO in the engine
    const newState = callUno(gameState, unoTimerPlayerIndex);
    if (newState) {
      set({
        gameState: newState,
        unoTimerActive: false,
        unoTimerDeadline: null,
        unoTimerPlayerIndex: null,
        _unoTimerHandle: null,
        message: 'UNO!',
      });
      setTimeout(() => set({ message: null }), 1500);
      scheduleAITurn(newState, set, get);
    }
  },

  challengeUnoAction: (targetIndex: number) => {
    const { gameState } = get();
    if (!gameState) return;

    const currentIdx = gameState.currentPlayerIndex;
    const newState = challengeUno(gameState, currentIdx, targetIndex);
    if (newState) {
      set({ gameState: newState });
    }
  },

  endRoundAction: () => {
    const { gameState } = get();
    if (!gameState) return;

    const scored = endRound(gameState);
    if (scored) {
      set({ gameState: scored });
    }
  },

  startNewRoundAction: () => {
    const { gameState } = get();
    if (!gameState) return;

    const newRound = startNewRound(gameState);
    if (newRound) {
      set({ gameState: newRound });
      scheduleAITurn(newRound, set, get);
    }
  },

  openColorPicker: (cardIndex: number) => {
    set({ colorPickerOpen: true, pendingWildCardIndex: cardIndex });
  },

  closeColorPicker: () => {
    set({ colorPickerOpen: false, pendingWildCardIndex: null });
  },

  setMessage: (msg: string | null) => set({ message: msg }),

  resetGame: () => {
    const { _unoTimerHandle } = get();
    if (_unoTimerHandle) clearTimeout(_unoTimerHandle);
    set({
      gameState: null,
      aiThinking: false,
      colorPickerOpen: false,
      pendingWildCardIndex: null,
      message: null,
      gameMode: null,
      lastAiAction: null,
      unoTimerActive: false,
      unoTimerDeadline: null,
      unoTimerPlayerIndex: null,
      _unoTimerHandle: null,
    });
  },
}));

/** Starts a 4-second UNO timer for a human player who just dropped to 1 card. */
function startUnoTimer(
  playerIndex: number,
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
): void {
  const deadline = Date.now() + UNO_TIMER_MS;

  const handle = setTimeout(() => {
    const latest = get();
    if (!latest.gameState || !latest.unoTimerActive) return;

    // Time's up — apply penalty via challengeUno
    // Use the *next* player as the challenger (any non-target player works)
    const challengers = latest.gameState.players
      .map((_, i) => i)
      .filter((i) => i !== playerIndex);
    const challengerIdx = challengers[0] ?? 0;

    const penalised = challengeUno(latest.gameState, challengerIdx, playerIndex);
    if (penalised) {
      set({
        gameState: penalised,
        unoTimerActive: false,
        unoTimerDeadline: null,
        unoTimerPlayerIndex: null,
        _unoTimerHandle: null,
        message: 'Forgot to call UNO! Draw 2 cards!',
      });
      setTimeout(() => set({ message: null }), 2500);
      scheduleAITurn(penalised, set, get);
    } else {
      // Challenge didn't apply (edge case) — just clear timer and continue
      set({
        unoTimerActive: false,
        unoTimerDeadline: null,
        unoTimerPlayerIndex: null,
        _unoTimerHandle: null,
      });
      scheduleAITurn(latest.gameState, set, get);
    }
  }, UNO_TIMER_MS);

  set({
    unoTimerActive: true,
    unoTimerDeadline: deadline,
    unoTimerPlayerIndex: playerIndex,
    _unoTimerHandle: handle,
  });
}

/** Schedules AI turns if the current player is an AI. */
function scheduleAITurn(
  state: GameState,
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
): void {
  if (state.phase !== 'PLAYING') return;

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer?.isAI) return;

  set({ aiThinking: true });

  setTimeout(() => {
    const latestState = get().gameState;
    if (!latestState || latestState.phase !== 'PLAYING') {
      set({ aiThinking: false });
      return;
    }

    const currentIdx = latestState.currentPlayerIndex;
    const aiPlayer = latestState.players[currentIdx];
    if (!aiPlayer?.isAI) {
      set({ aiThinking: false });
      return;
    }

    let updatedState = latestState;
    const action = chooseAction(updatedState, currentIdx);

    if (action.type === AIActionType.PlayCard) {
      if (action.shouldCallUno) {
        const unoState = callUno(updatedState, currentIdx);
        if (unoState) {
          updatedState = unoState;
          set({ message: `${aiPlayer.name} calls UNO!` });
          setTimeout(() => set({ message: null }), 1500);
        }
      }

      const newState = playCard(updatedState, action.cardIndex!, action.chosenColor);
      if (newState) {
        set({ gameState: newState, aiThinking: false, lastAiAction: `${aiPlayer.name} played a card` });
        scheduleAITurn(newState, set, get);
        return;
      }
    }

    // Draw
    const drawResult = drawCardAction(updatedState);
    if (!drawResult) {
      const passed = passTurn(updatedState);
      if (passed) {
        set({ gameState: passed, aiThinking: false, lastAiAction: `${aiPlayer.name} passed` });
        scheduleAITurn(passed, set, get);
      }
      return;
    }

    updatedState = drawResult.state;
    set({ lastAiAction: `${aiPlayer.name} drew a card` });

    // Try to play drawn card
    const afterDraw = chooseAfterDraw(updatedState, currentIdx, drawResult.drawnCard);
    if (afterDraw && afterDraw.type === AIActionType.PlayCard) {
      if (afterDraw.shouldCallUno) {
        const unoState = callUno(updatedState, currentIdx);
        if (unoState) {
          updatedState = unoState;
          set({ message: `${aiPlayer.name} calls UNO!` });
          setTimeout(() => set({ message: null }), 1500);
        }
      }

      const newState = playCard(updatedState, afterDraw.cardIndex!, afterDraw.chosenColor);
      if (newState) {
        set({ gameState: newState, aiThinking: false, lastAiAction: `${aiPlayer.name} played a card` });
        scheduleAITurn(newState, set, get);
        return;
      }
    }

    // Pass
    const passed = passTurn(updatedState);
    if (passed) {
      set({ gameState: passed, aiThinking: false, lastAiAction: `${aiPlayer.name} passed` });
      scheduleAITurn(passed, set, get);
    }
  }, AI_TURN_DELAY_MS);
}
