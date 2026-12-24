import { useEffect, useState } from 'react';
import { Trophy, Home, RotateCcw } from 'lucide-react';
import { HUE_ORDER, PAPER } from '../../theme/palette';

interface Confetto {
  id: number;
  x: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
}

const CONFETTI_COLORS = [...HUE_ORDER, PAPER];

function generateConfetti(count: number): Confetto[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 2,
    duration: 2 + Math.random() * 3,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]!,
    size: 6 + Math.random() * 8,
  }));
}

interface GameOverDialogProps {
  winnerName: string;
  winnerScore: number;
  onPlayAgain: () => void;
  onHome: () => void;
}

export function GameOverDialog({ winnerName, winnerScore, onPlayAgain, onHome }: GameOverDialogProps) {
  const [confetti] = useState(() => generateConfetti(50));
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Confetti layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {confetti.map((c) => (
          <div
            key={c.id}
            className="absolute top-0 animate-confetti-fall"
            style={{
              left: `${c.x}%`,
              animationDelay: `${c.delay}s`,
              animationDuration: `${c.duration}s`,
            }}
          >
            <div
              className="rounded-sm animate-confetti-spin"
              style={{
                width: c.size,
                height: c.size * 0.6,
                backgroundColor: c.color,
              }}
            />
          </div>
        ))}
      </div>

      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Dialog */}
      <div
        className={`relative glass-panel p-10 text-center max-w-md transition-all duration-500 ${
          visible ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
        }`}
      >
        <Trophy className="mx-auto text-huedown-yellow mb-4 drop-shadow-lg" size={64} />

        <h2 className="font-display text-4xl text-huedown-yellow mb-2">
          Game Over!
        </h2>

        <p className="text-2xl text-white font-semibold mb-1">
          {winnerName} wins!
        </p>
        <p className="text-white/60 mb-8">
          Final score: <span className="text-huedown-yellow font-bold">{winnerScore}</span> points
        </p>

        <div className="flex gap-3">
          <button
            className="btn-primary flex-1 flex items-center justify-center gap-2"
            onClick={onPlayAgain}
          >
            <RotateCcw size={18} /> Play Again
          </button>
          <button
            className="btn-secondary flex items-center justify-center gap-2"
            onClick={onHome}
          >
            <Home size={18} /> Home
          </button>
        </div>
      </div>
    </div>
  );
}
