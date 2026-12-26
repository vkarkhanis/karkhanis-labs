import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  AIActionType,
  GameMode,
  GamePhase,
  callHuedown,
  challengeHuedown,
  chooseAction,
  chooseAfterDraw,
  createGame,
  drawCardAction,
  endRound,
  passTurn,
  playCard,
  startNewRound,
  type AIAction,
  type GameState,
} from '../../src';

/** Plays a whole Classic game and returns a fingerprint of every state on the way. */
function playGame(players: number, seed: number) {
  const hash = createHash('sha256');
  let states = 0;
  let state = createGame({
    mode: GameMode.LocalMultiplayer,
    playerNames: Array.from({ length: players }, (_, i) => `Player ${i + 1}`),
    aiPlayerCount: 0,
    seed,
  });
  const reach = (next: GameState | null) => {
    if (!next) throw new Error(`The game stopped after ${states} states`);
    state = next;
    states++;
    hash.update(JSON.stringify(state));
  };
  const play = (action: AIAction) => {
    const player = state.currentPlayerIndex;
    // Every fifth state, the player forgets to call and is caught
    if (action.shouldCallHuedown && states % 5 !== 0) reach(callHuedown(state, player));
    reach(playCard(state, action.cardIndex!, action.chosenColor));
    const caught = state.huedownPenaltyTarget;
    if (caught !== null) reach(challengeHuedown(state, (caught + 1) % players, caught));
  };

  reach(state);
  while (state.phase !== GamePhase.GameOver) {
    const player = state.currentPlayerIndex;
    const action = chooseAction(state, player);
    if (state.phase === GamePhase.RoundEnd) {
      reach(endRound(state));
      if (state.phase === GamePhase.RoundEnd) reach(startNewRound(state));
    } else if (action.type === AIActionType.PlayCard) {
      play(action);
    } else {
      const draw = drawCardAction(state);
      if (draw) reach(draw.state);
      const afterDraw = draw && chooseAfterDraw(state, player, draw.drawnCard);
      if (afterDraw) play(afterDraw);
      else reach(passTurn(state));
    }
  }
  return { states, fingerprint: hash.digest('hex').slice(0, 16) };
}

/** Recorded from the engine as it was before it could run other games (KI-48). */
const RECORDED = [
  { players: 2, seed: 1, states: 1072, fingerprint: '4a175fc17c18b717' },
  { players: 2, seed: 42, states: 1339, fingerprint: '103d0b9f2a98020c' },
  { players: 3, seed: 1, states: 855, fingerprint: '157870938cc4ef88' },
  { players: 3, seed: 42, states: 982, fingerprint: '23deb6c28739996b' },
  { players: 4, seed: 1, states: 1390, fingerprint: '85170775153cfbf4' },
  { players: 4, seed: 42, states: 855, fingerprint: '85a4047c6f305c6d' },
  { players: 7, seed: 1, states: 934, fingerprint: 'b27a57574bcc9046' },
  { players: 7, seed: 42, states: 419, fingerprint: '2b3d642562955530' },
  { players: 10, seed: 1, states: 702, fingerprint: 'eef6df095ad92d8e' },
  { players: 10, seed: 42, states: 1348, fingerprint: '41374175735310f0' },
];

describe('Huedown Classic, move by move', () => {
  it.each(RECORDED)('$players players, seed $seed', ({ players, seed, ...recorded }) => {
    expect(playGame(players, seed)).toEqual(recorded);
  });
});
