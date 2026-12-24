import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { calculateRoundScore } from '@ki/huedown-engine';
import { Trophy, ArrowRight, Home } from 'lucide-react';

export function ScoreScreen() {
  const navigate = useNavigate();
  const { gameState, endRoundAction, startNewRoundAction, resetGame } = useGameStore();

  useEffect(() => {
    if (!gameState) navigate('/');
  }, [gameState, navigate]);

  if (!gameState) return null;

  const isGameOver = gameState.phase === 'GAME_OVER';
  const roundWinner = gameState.roundWinner !== null ? gameState.players[gameState.roundWinner] : null;
  const gameWinner = gameState.gameWinner !== null ? gameState.players[gameState.gameWinner] : null;

  // Calculate round scores for display
  const scoreResult = gameState.phase === 'ROUND_END' ? calculateRoundScore(gameState) : null;

  // The round is scored when Next Round is clicked, so until then add its points for display only
  const sortedScores = gameState.players
    .map((p, i) => ({
      name: p.name,
      score:
        (gameState.scores[p.id] ?? 0) + (i === scoreResult?.winnerIndex ? scoreResult.roundPoints : 0),
      id: p.id,
      isAI: p.isAI,
    }))
    .sort((a, b) => b.score - a.score);

  const handleNextRound = () => {
    // Score and restart in one step, so a second click finds no finished round to score again
    endRoundAction();
    startNewRoundAction();
    navigate('/game');
  };

  const handlePlayAgain = () => {
    resetGame();
    navigate('/lobby');
  };

  const handleHome = () => {
    resetGame();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-board-feltDark via-board-felt to-board-feltDark flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="glass-panel p-6 lg:p-8 w-full max-w-lg"
      >
        {/* Header */}
        {isGameOver && gameWinner ? (
          <div className="text-center mb-8">
            <Trophy className="mx-auto text-huedown-yellow mb-4" size={48} />
            <h2 className="font-display text-3xl text-huedown-yellow">Game Over!</h2>
            <p className="text-xl text-white mt-2">
              {gameWinner.name} wins with {gameState.scores[gameWinner.id] ?? 0} points!
            </p>
          </div>
        ) : (
          <div className="text-center mb-8">
            <h2 className="font-display text-2xl text-white">Round {gameState.roundNumber} Complete</h2>
            {roundWinner && (
              <p className="text-lg text-huedown-yellow mt-2">
                {roundWinner.name} wins the round!
              </p>
            )}
          </div>
        )}

        {/* Round score breakdown */}
        {scoreResult && (
          <div className="mb-6">
            <h3 className="text-sm text-white/50 uppercase tracking-wider mb-3">Round Points</h3>
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}
              className="text-center text-2xl font-bold text-huedown-yellow mb-2"
            >
              +{scoreResult.roundPoints}
            </motion.div>
            <div className="space-y-1">
              {scoreResult.breakdown.filter((b) => b.cardCount > 0).map((entry, i) => (
                <motion.div
                  key={entry.playerId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex justify-between text-sm text-white/60"
                >
                  <span>{entry.playerName}</span>
                  <span>{entry.points} pts ({entry.cardCount} cards)</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Cumulative scoreboard */}
        <div className="mb-8">
          <h3 className="text-sm text-white/50 uppercase tracking-wider mb-3">Scoreboard</h3>
          <div className="space-y-2">
            {sortedScores.map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.08 }}
                className={`flex items-center justify-between px-4 py-3 rounded-lg
                  ${i === 0 ? 'bg-huedown-yellow/10 border border-huedown-yellow/30' : 'bg-white/5'}
                `}
              >
                <div className="flex items-center gap-3">
                  <span className="text-white/40 font-bold w-6">#{i + 1}</span>
                  <span className={`font-semibold ${i === 0 ? 'text-huedown-yellow' : 'text-white'}`}>
                    {entry.name}
                  </span>
                  {entry.isAI && (
                    <span className="text-xs bg-white/10 px-1.5 py-0.5 rounded text-white/50">AI</span>
                  )}
                </div>
                <span className={`text-lg font-bold ${i === 0 ? 'text-huedown-yellow' : 'text-white/70'}`}>
                  {entry.score}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          {isGameOver ? (
            <>
              <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={handlePlayAgain}>
                Play Again
              </button>
              <button className="btn-secondary flex items-center justify-center gap-2" onClick={handleHome}>
                <Home size={18} /> Home
              </button>
            </>
          ) : (
            <>
              <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={handleNextRound}>
                Next Round <ArrowRight size={18} />
              </button>
              <button className="btn-secondary flex items-center justify-center gap-2" onClick={handleHome}>
                <Home size={18} /> Quit
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
