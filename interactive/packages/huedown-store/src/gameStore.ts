import {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  callHuedown,
  challengeHuedown,
  endRound,
  startNewRound,
  getCurrentPlayerPlayableCards,
  chooseAction,
  chooseAfterDraw,
  AIActionType,
} from '@ki/huedown-engine';
import type { AIAction, CardColor, GameConfig, GameState } from '@ki/huedown-engine';

export interface GameStore {
  /** Current game state (null if no game active) */
  gameState: GameState | null;
  /** Whether an AI turn is in progress */
  aiThinking: boolean;
  /** Color picker open? */
  colorPickerOpen: boolean;
  /** Card index waiting for color selection */
  pendingWildCardIndex: number | null;
  /** Whether the current player has drawn a playable card and may play or pass */
  hasDrawn: boolean;
  /** Message to show temporarily */
  message: string | null;
  /** Game mode for turn enforcement */
  gameMode: 'SINGLE_PLAYER' | 'LOCAL_MULTIPLAYER' | null;
  /** Last AI action description for visualization */
  lastAiAction: string | null;
  /** Whether the Huedown timer is active for the human player */
  huedownTimerActive: boolean;
  /** Deadline timestamp (ms) for the Huedown button press */
  huedownTimerDeadline: number | null;
  /** Index of the player who must press Huedown */
  huedownTimerPlayerIndex: number | null;
  /** Handle for the penalty timeout so we can cancel it */
  _huedownTimerHandle: ReturnType<typeof setTimeout> | null;
  /** How often a computer player forgets to call Huedown, from 0 (never) to 1. An app can change it */
  aiForgetChance: number;
  /** The computer player who forgot to call Huedown and can still be caught */
  catchTargetIndex: number | null;
  /** When the chance to catch them ends (ms) */
  catchDeadline: number | null;
  /** Handle for the end of that chance so we can cancel it */
  _catchHandle: ReturnType<typeof setTimeout> | null;
  /** When the game was paused (ms), or null while it runs. Countdowns stand still at this time */
  pausedAt: number | null;
  /** Handle for the computer's next turn so we can cancel it */
  _aiTurnHandle: ReturnType<typeof setTimeout> | null;

  // Actions
  startGame: (config: GameConfig) => void;
  playCardAction: (cardIndex: number, chosenColor?: CardColor) => void;
  drawCard: () => void;
  passAction: () => void;
  callHuedownAction: () => void;
  pressHuedownButton: () => void;
  challengeHuedownAction: (targetIndex: number) => void;
  /** Catches the computer player who forgot to call Huedown. They draw 2 cards */
  catchAction: () => void;
  /** Stops the countdowns and the computer players, for example while the app is in the background */
  pauseGame: () => void;
  resumeGame: () => void;
  endRoundAction: () => void;
  startNewRoundAction: () => void;
  openColorPicker: (cardIndex: number) => void;
  closeColorPicker: () => void;
  setMessage: (msg: string | null) => void;
  resetGame: () => void;
}

type SetState = (partial: Partial<GameStore>) => void;
type GetState = () => GameStore;

const AI_TURN_DELAY_MS = 1000;
/** Time to call Huedown, and to catch a computer player who forgot. */
export const HUEDOWN_TIMER_MS = 4000;

const NO_HUEDOWN_TIMER = {
  huedownTimerActive: false,
  huedownTimerDeadline: null,
  huedownTimerPlayerIndex: null,
  _huedownTimerHandle: null,
};

const NO_CATCH = { catchTargetIndex: null, catchDeadline: null, _catchHandle: null };

/**
 * The game's starting state and actions. Each app passes this to its own copy of zustand's `create`,
 * so this package works with any React version: `create<GameStore>()(createGameStore)`.
 */
export const createGameStore = (set: SetState, get: GetState): GameStore => ({
  gameState: null,
  aiThinking: false,
  colorPickerOpen: false,
  pendingWildCardIndex: null,
  hasDrawn: false,
  message: null,
  gameMode: null,
  lastAiAction: null,
  _aiTurnHandle: null,
  aiForgetChance: 0,
  pausedAt: null,
  ...NO_HUEDOWN_TIMER,
  ...NO_CATCH,

  startGame: (config: GameConfig) => {
    cancelTimers(get);

    const state = createGame(config);
    set({
      ...NO_HUEDOWN_TIMER,
      ...NO_CATCH,
      pausedAt: null,
      gameState: state,
      aiThinking: false,
      hasDrawn: false,
      message: null,
      gameMode: config.mode as 'SINGLE_PLAYER' | 'LOCAL_MULTIPLAYER',
      lastAiAction: null,
    });
    // Check if AI goes first
    scheduleAITurn(state, set, get);
  },

  playCardAction: (cardIndex: number, chosenColor?: CardColor) => {
    const { gameState } = get();
    if (!gameState) return;

    let newState = playCard(gameState, cardIndex, chosenColor);
    if (!newState) {
      set({ message: 'Invalid move!' });
      setTimeout(() => set({ message: null }), 2000);
      return;
    }

    const settled = settleHuedownTimer(gameState, set, get);
    if (settled !== gameState) {
      newState = playCard(settled, cardIndex, chosenColor);
      if (!newState) {
        // After a Skip, a player's own penalty cards can make their Wild Draw Four illegal
        set({ colorPickerOpen: false, pendingWildCardIndex: null });
        return;
      }
    }

    closeCatch(set, get);
    set({
      gameState: newState,
      colorPickerOpen: false,
      pendingWildCardIndex: null,
      hasDrawn: false,
    });

    // Check if human just dropped to 1 card and didn't call Huedown yet → start timer
    if (newState.huedownPenaltyTarget !== null) {
      const targetPlayer = newState.players[newState.huedownPenaltyTarget];
      if (targetPlayer && !targetPlayer.isAI) {
        startHuedownTimer(newState.huedownPenaltyTarget, set, get);
        return; // Don't schedule AI until Huedown timer resolves
      }
    }

    scheduleAITurn(newState, set, get);
  },

  drawCard: () => {
    const { gameState, hasDrawn } = get();
    if (!gameState || hasDrawn) return;

    closeCatch(set, get);
    const settled = settleHuedownTimer(gameState, set, get);
    const result = drawCardAction(settled);
    if (!result) {
      // No cards to draw, pass
      endTurn(settled, set, get);
      return;
    }

    set({ gameState: result.state });

    // Check if drawn card is playable
    const playable = getCurrentPlayerPlayableCards(result.state);
    const drawnIsPlayable = playable.some((c) => c.id === result.drawnCard.id);

    if (drawnIsPlayable) {
      // The player can now play a card or pass
      set({ hasDrawn: true });
    } else {
      endTurn(result.state, set, get);
    }
  },

  passAction: () => {
    const { gameState, hasDrawn } = get();
    if (!gameState || !hasDrawn) return;

    endTurn(gameState, set, get);
  },

  callHuedownAction: () => {
    const { gameState } = get();
    if (!gameState) return;

    const currentIdx = gameState.currentPlayerIndex;
    const newState = callHuedown(gameState, currentIdx);
    if (newState) {
      set({ gameState: newState, message: 'Huedown!' });
      setTimeout(() => set({ message: null }), 1500);
    }
  },

  pressHuedownButton: () => {
    const { gameState, huedownTimerActive, huedownTimerPlayerIndex, _huedownTimerHandle } = get();
    if (!gameState || !huedownTimerActive || huedownTimerPlayerIndex === null) return;

    // Cancel the penalty timeout
    if (_huedownTimerHandle) clearTimeout(_huedownTimerHandle);

    // Call Huedown in the engine
    const newState = callHuedown(gameState, huedownTimerPlayerIndex);
    if (newState) {
      set({
        gameState: newState,
        ...NO_HUEDOWN_TIMER,
        message: 'Huedown!',
      });
      setTimeout(() => set({ message: null }), 1500);
      scheduleAITurn(newState, set, get);
    }
  },

  challengeHuedownAction: (targetIndex: number) => {
    const { gameState } = get();
    if (!gameState) return;

    const currentIdx = gameState.currentPlayerIndex;
    const newState = challengeHuedown(gameState, currentIdx, targetIndex);
    if (newState) {
      set({ gameState: newState });
    }
  },

  catchAction: () => {
    const { gameState, catchTargetIndex } = get();
    if (!gameState || catchTargetIndex === null) return;

    closeCatch(set, get);
    const caught = applyHuedownPenalty(gameState, catchTargetIndex);
    if (!caught) return;

    const { name } = gameState.players[catchTargetIndex]!;
    set({ gameState: caught, message: `${name} was caught and draws 2 cards!` });
    setTimeout(() => set({ message: null }), 2500);
    scheduleAITurn(caught, set, get);
  },

  pauseGame: () => {
    if (!get().gameState || get().pausedAt !== null) return;
    cancelTimers(get);
    set({ pausedAt: Date.now() });
  },

  resumeGame: () => {
    const { gameState, pausedAt } = get();
    if (!gameState || pausedAt === null) return;
    set({ pausedAt: null });

    const { huedownTimerPlayerIndex, huedownTimerDeadline, catchTargetIndex, catchDeadline } =
      get();
    if (huedownTimerPlayerIndex !== null) {
      startHuedownTimer(huedownTimerPlayerIndex, set, get, huedownTimerDeadline! - pausedAt);
    } else if (catchTargetIndex !== null) {
      startCatch(catchTargetIndex, set, get, catchDeadline! - pausedAt);
    } else {
      scheduleAITurn(gameState, set, get);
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
      set({ gameState: newRound, hasDrawn: false });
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
    cancelTimers(get);
    set({
      gameState: null,
      aiThinking: false,
      colorPickerOpen: false,
      pendingWildCardIndex: null,
      hasDrawn: false,
      message: null,
      gameMode: null,
      lastAiAction: null,
      pausedAt: null,
      ...NO_HUEDOWN_TIMER,
      ...NO_CATCH,
    });
  },
});

/** Stops the countdowns and the computer's next turn, so none of them reaches into another game. */
function cancelTimers(get: GetState): void {
  const { _huedownTimerHandle, _catchHandle, _aiTurnHandle } = get();
  if (_huedownTimerHandle) clearTimeout(_huedownTimerHandle);
  if (_catchHandle) clearTimeout(_catchHandle);
  if (_aiTurnHandle) clearTimeout(_aiTurnHandle);
}

/** Ends the current player's turn without playing a card. */
function endTurn(state: GameState, set: SetState, get: GetState): void {
  const passed = passTurn(state);
  if (!passed) return;

  set({ gameState: passed, hasDrawn: false, colorPickerOpen: false, pendingWildCardIndex: null });
  scheduleAITurn(passed, set, get);
}

/** Gives the penalty for a missed Huedown call, or returns null if none is due. */
function applyHuedownPenalty(state: GameState, playerIndex: number): GameState | null {
  // The engine needs a challenger, and any other player will do
  const challengerIndex = playerIndex === 0 ? 1 : 0;
  return challengeHuedown(state, challengerIndex, playerIndex);
}

/**
 * Ends a running Huedown timer because someone is making a move. The player who has not called
 * Huedown by then takes the penalty. Returns the state to make the move on.
 */
function settleHuedownTimer(state: GameState, set: SetState, get: GetState): GameState {
  const { huedownTimerPlayerIndex, _huedownTimerHandle } = get();
  if (huedownTimerPlayerIndex === null) return state;

  if (_huedownTimerHandle) clearTimeout(_huedownTimerHandle);
  set(NO_HUEDOWN_TIMER);

  const penalised = applyHuedownPenalty(state, huedownTimerPlayerIndex);
  if (!penalised) return state;

  const { name } = state.players[huedownTimerPlayerIndex]!;
  set({ gameState: penalised, message: `${name} did not call Huedown and draws 2 cards!` });
  setTimeout(() => set({ message: null }), 2500);
  return penalised;
}

/** Gives the person time to catch a computer player who forgot to call. The next computer waits. */
function startCatch(
  playerIndex: number,
  set: SetState,
  get: GetState,
  ms: number = HUEDOWN_TIMER_MS,
): void {
  const handle = setTimeout(() => {
    set(NO_CATCH);
    const { gameState } = get();
    if (gameState) scheduleAITurn(gameState, set, get);
  }, ms);

  set({ catchTargetIndex: playerIndex, catchDeadline: Date.now() + ms, _catchHandle: handle });
}

/** Ends the chance to catch a computer player, because they were caught or somebody moved. */
function closeCatch(set: SetState, get: GetState): void {
  const { _catchHandle } = get();
  if (_catchHandle) clearTimeout(_catchHandle);
  set(NO_CATCH);
}

/** Starts the Huedown timer for a human player who just dropped to 1 card. */
function startHuedownTimer(
  playerIndex: number,
  set: SetState,
  get: GetState,
  ms: number = HUEDOWN_TIMER_MS,
): void {
  const deadline = Date.now() + ms;

  const handle = setTimeout(() => {
    const latest = get();
    if (!latest.gameState || !latest.huedownTimerActive) return;

    // Time's up
    const penalised = applyHuedownPenalty(latest.gameState, playerIndex);
    if (penalised) {
      set({
        gameState: penalised,
        ...NO_HUEDOWN_TIMER,
        message: 'Forgot to call Huedown! Draw 2 cards!',
      });
      setTimeout(() => set({ message: null }), 2500);
      scheduleAITurn(penalised, set, get);
    } else {
      // Challenge didn't apply (edge case) — just clear timer and continue
      set(NO_HUEDOWN_TIMER);
      scheduleAITurn(latest.gameState, set, get);
    }
  }, ms);

  set({
    huedownTimerActive: true,
    huedownTimerDeadline: deadline,
    huedownTimerPlayerIndex: playerIndex,
    _huedownTimerHandle: handle,
  });
}

/** Schedules AI turns if the current player is an AI. */
function scheduleAITurn(state: GameState, set: SetState, get: GetState): void {
  if (state.phase !== 'PLAYING' || get().pausedAt !== null) return;

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer?.isAI) return;

  const handle = setTimeout(() => {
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

    const action = chooseAction(latestState, currentIdx);
    if (playAsComputer(latestState, action, set, get)) return;

    // Draw
    const drawResult = drawCardAction(latestState);
    if (!drawResult) {
      const passed = passTurn(latestState);
      if (passed) {
        set({ gameState: passed, aiThinking: false, lastAiAction: `${aiPlayer.name} passed` });
        scheduleAITurn(passed, set, get);
      }
      return;
    }

    const updatedState = drawResult.state;
    set({ lastAiAction: `${aiPlayer.name} drew a card` });

    // Try to play drawn card
    const afterDraw = chooseAfterDraw(updatedState, currentIdx, drawResult.drawnCard);
    if (afterDraw && playAsComputer(updatedState, afterDraw, set, get)) return;

    // Pass
    const passed = passTurn(updatedState);
    if (passed) {
      set({ gameState: passed, aiThinking: false, lastAiAction: `${aiPlayer.name} passed` });
      scheduleAITurn(passed, set, get);
    }
  }, AI_TURN_DELAY_MS);

  set({ aiThinking: true, _aiTurnHandle: handle });
}

/** Plays the card a computer player chose, calling Huedown if they remember. False if it can't be played. */
function playAsComputer(state: GameState, action: AIAction, set: SetState, get: GetState): boolean {
  if (action.type !== AIActionType.PlayCard) return false;

  const playerIndex = state.currentPlayerIndex;
  const { name } = state.players[playerIndex]!;
  const calls = !!action.shouldCallHuedown && Math.random() >= get().aiForgetChance;
  const ready = calls ? callHuedown(state, playerIndex)! : state;

  const newState = playCard(ready, action.cardIndex!, action.chosenColor);
  if (!newState) return false;

  if (calls) {
    set({ message: `${name} calls Huedown!` });
    setTimeout(() => set({ message: null }), 1500);
  }
  set({ gameState: newState, aiThinking: false, lastAiAction: `${name} played a card` });

  if (newState.huedownPenaltyTarget === playerIndex) startCatch(playerIndex, set, get);
  else scheduleAITurn(newState, set, get);
  return true;
}
