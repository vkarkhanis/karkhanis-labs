import { useGameStore } from '../../store/gameStore';

interface TurnOverlayProps {
  onReady: () => void;
}

export function TurnOverlay({ onReady }: TurnOverlayProps) {
  const { gameState } = useGameStore();

  if (!gameState) return null;

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  if (!currentPlayer) return null;

  return (
    <div className="fixed inset-0 z-40 bg-board-feltDark/95 backdrop-blur-sm flex items-center justify-center">
      <div className="glass-panel p-10 text-center max-w-sm">
        <div className="text-white/40 text-sm uppercase tracking-wider mb-4">
          Pass the device to
        </div>
        <h2 className="font-display text-4xl text-huedown-yellow mb-6">
          {currentPlayer.name}
        </h2>
        <p className="text-white/50 text-sm mb-8">
          Make sure only {currentPlayer.name} can see the screen before continuing.
        </p>
        <button
          className="btn-primary w-full text-center"
          onClick={onReady}
          aria-label="Ready"
        >
          I&apos;m Ready!
        </button>
      </div>
    </div>
  );
}
