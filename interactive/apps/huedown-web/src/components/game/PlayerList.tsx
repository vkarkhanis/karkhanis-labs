import type { Player } from '@ki/huedown-engine';
import { Bot, User } from 'lucide-react';

interface PlayerListProps {
  players: Player[];
  currentPlayerIndex: number;
  scores: Record<string, number>;
}

export function PlayerList({ players, currentPlayerIndex, scores }: PlayerListProps) {
  return (
    <div className="glass-panel p-4 space-y-2">
      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">Players</h3>
      {players.map((player, i) => {
        const isActive = i === currentPlayerIndex;
        const score = scores[player.id] ?? 0;

        return (
          <div
            key={player.id}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200
              ${isActive ? 'bg-white/15 ring-2 ring-huedown-yellow' : 'bg-white/5'}
            `}
          >
            {/* Icon */}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center
              ${isActive ? 'bg-huedown-yellow text-black' : 'bg-white/10 text-white/60'}
            `}>
              {player.isAI ? <Bot size={16} /> : <User size={16} />}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={`font-semibold truncate ${isActive ? 'text-huedown-yellow' : 'text-white'}`}>
                  {player.name}
                </span>
                {player.isAI && (
                  <span className="text-xs bg-white/10 px-1.5 py-0.5 rounded text-white/50">AI</span>
                )}
              </div>
              <div className="text-xs text-white/40">
                {score} pts
                {player.hand.length === 1 && (
                  <span className="ml-2 font-bold text-huedown-yellow animate-pulse">Last card!</span>
                )}
              </div>
            </div>

            {/* Card count */}
            <div className={`text-lg font-bold ${isActive ? 'text-huedown-yellow' : 'text-white/60'}`}>
              {player.hand.length}
              <span className="text-xs ml-0.5 font-normal">{player.hand.length === 1 ? 'card' : 'cards'}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
