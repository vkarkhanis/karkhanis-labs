import { useNavigate } from 'react-router-dom';
import { HUE_ORDER } from '@ki/huedown-theme';
import { CardBack } from '../components/cards/CardBack';

export function HomeScreen() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-board-feltDark via-board-felt to-board-feltDark flex flex-col items-center justify-center relative overflow-hidden">
      {/* Decorative background cards */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <div className="absolute top-10 left-10 rotate-12">
          <CardBack width={120} height={180} />
        </div>
        <div className="absolute top-20 right-20 -rotate-12">
          <CardBack width={100} height={150} />
        </div>
        <div className="absolute bottom-10 left-1/4 rotate-6">
          <CardBack width={110} height={165} />
        </div>
        <div className="absolute bottom-20 right-1/3 -rotate-6">
          <CardBack width={90} height={135} />
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center gap-8">
        {/* Logo */}
        <div className="text-center">
          <h1 className="font-display text-6xl sm:text-8xl text-huedown-yellow drop-shadow-lg tracking-tight">
            Huedown
          </h1>
          <p className="text-white/40 text-lg mt-2 font-medium tracking-wider">
            KARKHANIS INTERACTIVE
          </p>
        </div>

        {/* Card fan decoration */}
        <div className="flex gap-1 my-4">
          {HUE_ORDER.map((color, i) => (
            <div
              key={color}
              className="w-12 h-18 rounded-lg shadow-lg"
              style={{
                backgroundColor: color,
                transform: `translateY(${(i - 1.5) * 12}px)`,
                width: 48,
                height: 72,
              }}
            />
          ))}
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-4 w-64">
          <button
            className="btn-primary text-center"
            onClick={() => navigate('/lobby')}
          >
            New Game
          </button>
        </div>

        {/* Version */}
        <p className="text-white/20 text-xs mt-8">v0.0.1</p>
      </div>
    </div>
  );
}
