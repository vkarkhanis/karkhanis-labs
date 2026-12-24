import { useEffect, useState, useCallback, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { GameBoard } from '../components/game/GameBoard';
import { PlayerHand } from '../components/game/PlayerHand';
import { PlayerList } from '../components/game/PlayerList';
import { ColorPicker } from '../components/game/ColorPicker';
import { HuedownButton } from '../components/game/HuedownButton';
import { TurnOverlay } from '../components/game/TurnOverlay';
import { GameOverDialog } from '../components/game/GameOverDialog';
import type { CardColor } from '@ki/huedown-engine';

export function GameScreen() {
  const navigate = useNavigate();
  const {
    gameState,
    aiThinking,
    colorPickerOpen,
    pendingWildCardIndex,
    message,
    gameMode,
    playCardAction,
    closeColorPicker,
    resetGame,
  } = useGameStore();

  // Local MP turn overlay state — show overlay between human turns. From round 2 this screen
  // opens with another player possibly holding the device, so it starts behind the overlay.
  const [turnReady, setTurnReady] = useState(
    () => !(gameState?.phase === 'PLAYING' && gameState.roundNumber > 1),
  );
  const [prevPlayerIndex, setPrevPlayerIndex] = useState<number | null>(null);

  // Redirect to home if no game active
  useEffect(() => {
    if (!gameState) {
      navigate('/');
    }
  }, [gameState, navigate]);

  // Navigate to score screen on round end (not game over — that shows dialog)
  useEffect(() => {
    if (gameState?.phase === 'ROUND_END') {
      const timer = setTimeout(() => navigate('/score'), 1500);
      return () => clearTimeout(timer);
    }
  }, [gameState?.phase, navigate]);

  // Local MP: show overlay when turn changes to a different human player
  useEffect(() => {
    if (!gameState || gameMode !== 'LOCAL_MULTIPLAYER') return;
    const currentIdx = gameState.currentPlayerIndex;
    const currentPlayer = gameState.players[currentIdx];
    if (!currentPlayer?.isAI && prevPlayerIndex !== null && prevPlayerIndex !== currentIdx) {
      setTurnReady(false);
    }
    setPrevPlayerIndex(currentIdx);
  }, [gameState?.currentPlayerIndex, gameMode]);

  const handleTurnReady = useCallback(() => {
    setTurnReady(true);
  }, []);

  if (!gameState) return null;

  const humanPlayerIndex = gameMode === 'LOCAL_MULTIPLAYER'
    ? gameState.currentPlayerIndex
    : gameState.players.findIndex((p) => !p.isAI);
  const humanPlayer = humanPlayerIndex >= 0 ? gameState.players[humanPlayerIndex] : null;
  const isHumanTurn = gameState.currentPlayerIndex === humanPlayerIndex && !aiThinking;

  const handleColorSelect = (color: CardColor) => {
    if (pendingWildCardIndex !== null) {
      playCardAction(pendingWildCardIndex, color);
    }
  };

  // The first click of a double-click can move something else under the pointer,
  // so the repeat click must not reach it
  const ignoreRepeatClick = (e: MouseEvent) => {
    if (e.detail > 1) e.stopPropagation();
  };

  // Game over state
  const isGameOver = gameState.phase === 'GAME_OVER';
  const gameWinner = gameState.gameWinner !== null ? gameState.players[gameState.gameWinner] : null;

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-board-feltDark via-board-felt to-board-feltDark flex"
      onClickCapture={ignoreRepeatClick}
    >
      {/* Left sidebar — player list */}
      <div className="w-48 lg:w-64 p-3 lg:p-4 flex flex-col gap-3 lg:gap-4 shrink-0">
        <PlayerList
          players={gameState.players}
          currentPlayerIndex={gameState.currentPlayerIndex}
          scores={gameState.scores}
        />

        {/* Round info */}
        <div className="glass-panel p-3 lg:p-4">
          <div className="text-xs lg:text-sm text-white/50">Round {gameState.roundNumber}</div>
          {isHumanTurn && (
            <div className="text-xs lg:text-sm text-huedown-yellow font-semibold mt-1">Your turn!</div>
          )}
          {aiThinking && (
            <div className="text-xs lg:text-sm text-white/40 mt-1 animate-pulse">AI is thinking...</div>
          )}
        </div>

        {/* Back to menu */}
        <button
          className="btn-secondary text-xs lg:text-sm"
          onClick={() => {
            resetGame();
            navigate('/');
          }}
        >
          Quit Game
        </button>
      </div>

      {/* Main game area */}
      <div className="flex-1 flex flex-col items-center justify-between py-4 lg:py-8 min-w-0">
        {/* Game board (piles + direction) */}
        <div className="flex-1 flex items-center justify-center">
          <GameBoard />
        </div>

        {/* Human player's hand */}
        {humanPlayer && (
          <div className="w-full max-w-2xl px-4 lg:px-8 pb-4">
            <div className="text-center text-xs lg:text-sm text-white/40 mb-2">
              {humanPlayer.name} — {humanPlayer.hand.length} card{humanPlayer.hand.length !== 1 ? 's' : ''}
            </div>
            <PlayerHand
              cards={humanPlayer.hand}
              isCurrentPlayer={gameState.currentPlayerIndex === humanPlayerIndex}
              playerIndex={humanPlayerIndex}
            />
          </div>
        )}
      </div>

      {/* Color picker modal */}
      {colorPickerOpen && (
        <ColorPicker onSelect={handleColorSelect} onCancel={closeColorPicker} />
      )}

      {/* Huedown button with countdown timer */}
      <HuedownButton />

      {/* Local MP turn overlay */}
      {gameMode === 'LOCAL_MULTIPLAYER' && !turnReady && !aiThinking && (
        <TurnOverlay onReady={handleTurnReady} />
      )}

      {/* Game over dialog with confetti */}
      {isGameOver && gameWinner && (
        <GameOverDialog
          winnerName={gameWinner.name}
          winnerScore={gameState.scores[gameWinner.id] ?? 0}
          onPlayAgain={() => {
            resetGame();
            navigate('/lobby');
          }}
          onHome={() => {
            resetGame();
            navigate('/');
          }}
        />
      )}

      {/* Toast message */}
      <AnimatePresence>
        {message && !isGameOver && (
          <motion.div
            key="toast"
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-50
                       bg-huedown-yellow text-black font-bold px-6 py-3 rounded-xl shadow-lg
                       text-lg"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
