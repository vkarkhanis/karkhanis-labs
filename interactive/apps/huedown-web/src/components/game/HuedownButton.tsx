import { useState, useEffect, useCallback } from 'react';
import { useGameStore } from '../../store/gameStore';
import { CARD_COLORS } from '../../theme/palette';

const TOTAL_MS = 4000;
const TICK_MS = 50;

export function HuedownButton() {
  const { huedownTimerActive, huedownTimerDeadline, pressHuedownButton } = useGameStore();
  const [remaining, setRemaining] = useState(TOTAL_MS);

  useEffect(() => {
    if (!huedownTimerActive || !huedownTimerDeadline) {
      setRemaining(TOTAL_MS);
      return;
    }

    const tick = () => {
      const left = Math.max(0, huedownTimerDeadline - Date.now());
      setRemaining(left);
    };

    tick();
    const interval = setInterval(tick, TICK_MS);
    return () => clearInterval(interval);
  }, [huedownTimerActive, huedownTimerDeadline]);

  const handleClick = useCallback(() => {
    pressHuedownButton();
  }, [pressHuedownButton]);

  if (!huedownTimerActive) return null;

  const fraction = remaining / TOTAL_MS;
  const seconds = Math.ceil(remaining / 1000);

  // SVG circular progress
  const size = 140;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fraction);

  // Color transitions: green → yellow → red
  const timerColor =
    fraction > 0.5
      ? CARD_COLORS.GREEN
      : fraction > 0.25
        ? CARD_COLORS.YELLOW
        : CARD_COLORS.RED;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      <div className="pointer-events-auto animate-bounce-in">
        <button
          onClick={handleClick}
          className="relative group focus:outline-none"
          aria-label="Call Huedown"
        >
          {/* Circular timer ring */}
          <svg
            width={size}
            height={size}
            className="absolute inset-0 -rotate-90"
          >
            {/* Background track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth={strokeWidth}
            />
            {/* Progress arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={timerColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke] duration-200"
            />
          </svg>

          {/* Button face */}
          <div
            className="w-[140px] h-[140px] rounded-full flex flex-col items-center justify-center
                       bg-huedown-red shadow-2xl border-4 border-white/30
                       hover:scale-110 active:scale-95 transition-transform duration-100
                       group-focus:ring-4 group-focus:ring-huedown-yellow"
          >
            <span className="text-2xl font-display text-white drop-shadow-lg leading-none">
              Huedown!
            </span>
            <span className="text-lg font-bold text-white/80 mt-1">{seconds}s</span>
          </div>
        </button>
      </div>
    </div>
  );
}
