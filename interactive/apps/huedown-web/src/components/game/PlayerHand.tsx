import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Card } from '@ki/huedown-engine';
import { CardFace } from '../cards/CardFace';
import { useGameStore } from '../../store/gameStore';
import { getCurrentPlayerPlayableCards } from '@ki/huedown-engine';

interface PlayerHandProps {
  cards: Card[];
  isCurrentPlayer: boolean;
  playerIndex: number;
}

export function PlayerHand({ cards, isCurrentPlayer, playerIndex }: PlayerHandProps) {
  const { gameState, aiThinking, openColorPicker, playCardAction } = useGameStore();
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);

  const playableCards = isCurrentPlayer && gameState ? getCurrentPlayerPlayableCards(gameState) : [];
  const playableIds = new Set(playableCards.map((c) => c.id));
  const isHumanTurn = isCurrentPlayer && gameState !== null && !gameState.players[playerIndex]?.isAI && !aiThinking;

  const handleCardClick = useCallback((card: Card, index: number) => {
    if (!isHumanTurn) return;

    // A played card can still be clicked while it animates out, but its position now
    // belongs to another card, maybe in the next player's hand
    const latest = useGameStore.getState().gameState;
    const latestHand = latest?.players[latest.currentPlayerIndex]?.hand;
    if (latestHand?.[index]?.id !== card.id) return;

    // Invalid move — shake the card
    if (!playableIds.has(card.id)) {
      setShakingCardId(card.id);
      setTimeout(() => setShakingCardId(null), 400);
      return;
    }

    // If wild card, open color picker
    if (card.type === 'WILD' || card.type === 'WILD_DRAW_FOUR') {
      openColorPicker(index);
      return;
    }

    playCardAction(index);
  }, [isHumanTurn, playableIds, openColorPicker, playCardAction]);

  if (!gameState) return null;

  // Fan layout: cards overlap with slight rotation for aesthetic
  const totalCards = cards.length;
  const maxSpread = Math.min(totalCards * 40, 600);
  const cardWidth = 80;

  return (
    <div className="relative flex items-end justify-center" style={{ minHeight: 140 }}>
      <AnimatePresence mode="popLayout">
        {cards.map((card, i) => {
          const isPlayable = playableIds.has(card.id);
          const offset = totalCards > 1
            ? (i - (totalCards - 1) / 2) * Math.min(40, maxSpread / totalCards)
            : 0;
          const rotation = totalCards > 1
            ? (i - (totalCards - 1) / 2) * 2
            : 0;
          const isShaking = shakingCardId === card.id;

          return (
            <motion.div
              key={card.id}
              layout
              initial={{ opacity: 0, y: 60, scale: 0.5 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                x: offset,
                rotate: rotation,
              }}
              exit={{ opacity: 0, y: -80, scale: 0.8, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className={`absolute ${isShaking ? 'animate-card-shake' : ''}`}
              style={{ zIndex: i }}
            >
              <CardFace
                card={card}
                width={cardWidth}
                height={120}
                playable={isHumanTurn && isPlayable}
                disabled={!isHumanTurn}
                onClick={() => handleCardClick(card, i)}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
