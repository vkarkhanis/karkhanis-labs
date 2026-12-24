import { motion, AnimatePresence } from 'framer-motion';
import { getTopDiscard } from '@ki/huedown-engine';
import { CardFace } from '../cards/CardFace';
import { CardBack } from '../cards/CardBack';
import { CARD_COLORS } from '../../theme/palette';
import { useGameStore } from '../../store/gameStore';
import { RotateCw, RotateCcw } from 'lucide-react';

const CURRENT_COLOR_MAP: Record<string, string> = CARD_COLORS;

export function GameBoard() {
  const { gameState, aiThinking, drawCard, hasDrawn, passAction, message } = useGameStore();

  if (!gameState) return null;

  const topCard = getTopDiscard(gameState);
  const drawPileCount = gameState.deck.drawPile.length;
  const isClockwise = gameState.direction === 'CLOCKWISE';
  const currentColor = gameState.currentColor;
  const currentColorHex = currentColor ? CURRENT_COLOR_MAP[currentColor] ?? '#666' : '#666';

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isHumanTurn = currentPlayer && !currentPlayer.isAI && !aiThinking;
  const canDraw = isHumanTurn && !hasDrawn;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Direction indicator */}
      <div className="flex items-center gap-2 text-white/40">
        {isClockwise ? <RotateCw size={18} /> : <RotateCcw size={18} />}
        <span className="text-sm font-medium">
          {isClockwise ? 'Clockwise' : 'Counter-clockwise'}
        </span>
      </div>

      {/* Current color indicator */}
      {currentColor && (
        <motion.div
          key={currentColor}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center gap-2"
        >
          <span className="text-sm text-white/50">Current color:</span>
          <div
            className="w-6 h-6 rounded-full border-2 border-white/30 shadow-lg"
            style={{ backgroundColor: currentColorHex }}
          />
        </motion.div>
      )}

      {/* Card piles */}
      <div className="flex items-center gap-12">
        {/* Draw pile */}
        <motion.div
          className="relative"
          whileHover={canDraw ? { scale: 1.05 } : undefined}
          whileTap={canDraw ? { scale: 0.95 } : undefined}
        >
          <CardBack
            width={100}
            height={150}
            onClick={canDraw ? drawCard : undefined}
            className={canDraw ? 'ring-2 ring-white/30 rounded-xl cursor-pointer' : ''}
          />
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-black/60 px-2 py-0.5 rounded text-xs text-white/60">
            {drawPileCount}
          </div>
        </motion.div>

        {/* Discard pile */}
        <div className="relative">
          <AnimatePresence mode="popLayout">
            {topCard && (
              <motion.div
                key={topCard.id}
                initial={{ scale: 0.3, opacity: 0, y: -60, rotate: -15 }}
                animate={{ scale: 1, opacity: 1, y: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                <CardFace card={topCard} width={100} height={150} />
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-black/60 px-2 py-0.5 rounded text-xs text-white/60">
            discard
          </div>
        </div>
      </div>

      {isHumanTurn && hasDrawn && (
        <button className="btn-secondary" onClick={passAction}>
          Pass
        </button>
      )}

      {/* AI thinking / action indicator */}
      <AnimatePresence mode="wait">
        {aiThinking && (
          <motion.div
            key="ai-thinking"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 text-huedown-yellow"
          >
            <div className="flex gap-1">
              <motion.div className="w-2 h-2 rounded-full bg-huedown-yellow" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} />
              <motion.div className="w-2 h-2 rounded-full bg-huedown-yellow" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} />
              <motion.div className="w-2 h-2 rounded-full bg-huedown-yellow" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} />
            </div>
            <span className="text-sm font-medium">
              {currentPlayer?.name ?? 'AI'} is thinking...
            </span>
          </motion.div>
        )}
        {message && !aiThinking && (
          <motion.div
            key="message"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="text-sm font-bold text-huedown-yellow"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
