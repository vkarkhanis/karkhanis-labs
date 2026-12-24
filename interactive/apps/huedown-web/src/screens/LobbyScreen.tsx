import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { ArrowLeft, Plus, Minus, Users, Bot } from 'lucide-react';
import type { GameMode } from '@ki/huedown-engine';

type Mode = 'single' | 'local';

/** The next "Player N" name that nobody in the list has. */
function nextPlayerName(names: string[]): string {
  const taken = new Set(names.map((n) => n.trim()));
  let number = names.length + 1;
  while (taken.has(`Player ${number}`)) number++;
  return `Player ${number}`;
}

export function LobbyScreen() {
  const navigate = useNavigate();
  const { startGame } = useGameStore();

  const [mode, setMode] = useState<Mode>('single');
  const [playerName, setPlayerName] = useState('Player 1');
  const [playerNames, setPlayerNames] = useState<string[]>(['Player 1', 'Player 2']);
  const [aiCount, setAiCount] = useState(1);

  const localNames = playerNames.map((n) => n.trim()).filter((n) => n !== '');
  const needsMoreNames = mode === 'local' && localNames.length < 2;

  const handleStart = () => {
    if (mode === 'single') {
      startGame({
        mode: 'SINGLE_PLAYER' as GameMode,
        playerNames: [playerName.trim() || 'Player 1'],
        aiPlayerCount: aiCount,
      });
    } else {
      startGame({
        mode: 'LOCAL_MULTIPLAYER' as GameMode,
        playerNames: localNames,
        aiPlayerCount: 0,
      });
    }
    navigate('/game');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-board-feltDark via-board-felt to-board-feltDark flex items-center justify-center">
      <div className="glass-panel p-8 w-full max-w-md">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            className="text-white/50 hover:text-white transition-colors"
            onClick={() => navigate('/')}
            aria-label="Back"
          >
            <ArrowLeft size={24} />
          </button>
          <h2 className="font-display text-2xl text-white">Game Setup</h2>
        </div>

        {/* Mode selection */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          <button
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all
              ${mode === 'single' ? 'border-huedown-yellow bg-huedown-yellow/10 text-huedown-yellow' : 'border-white/10 text-white/50 hover:border-white/30'}
            `}
            onClick={() => setMode('single')}
          >
            <Bot size={28} />
            <span className="font-semibold text-sm">vs AI</span>
          </button>
          <button
            className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all
              ${mode === 'local' ? 'border-huedown-yellow bg-huedown-yellow/10 text-huedown-yellow' : 'border-white/10 text-white/50 hover:border-white/30'}
            `}
            onClick={() => setMode('local')}
          >
            <Users size={28} />
            <span className="font-semibold text-sm">Local MP</span>
          </button>
        </div>

        {/* Single Player config */}
        {mode === 'single' && (
          <div className="space-y-4 mb-8">
            <div>
              <label className="text-sm text-white/60 mb-1 block">Your Name</label>
              <input
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2.5 text-white
                           placeholder-white/30 focus:outline-none focus:border-huedown-yellow transition-colors"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your name"
                maxLength={20}
              />
            </div>
            <div>
              <label className="text-sm text-white/60 mb-1 block">AI Opponents</label>
              <div className="flex items-center gap-4">
                <button
                  className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors disabled:opacity-30"
                  onClick={() => setAiCount(Math.max(1, aiCount - 1))}
                  disabled={aiCount <= 1}
                >
                  <Minus size={18} />
                </button>
                <span className="text-2xl font-bold text-white w-8 text-center">{aiCount}</span>
                <button
                  className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors disabled:opacity-30"
                  onClick={() => setAiCount(Math.min(9, aiCount + 1))}
                  disabled={aiCount >= 9}
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Local Multiplayer config */}
        {mode === 'local' && (
          <div className="space-y-3 mb-8">
            <label className="text-sm text-white/60 block">Player Names</label>
            {playerNames.map((name, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-white/40 text-sm w-6">{i + 1}.</span>
                <input
                  className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white
                             placeholder-white/30 focus:outline-none focus:border-huedown-yellow transition-colors"
                  value={name}
                  onChange={(e) => {
                    const updated = [...playerNames];
                    updated[i] = e.target.value;
                    setPlayerNames(updated);
                  }}
                  placeholder={`Player ${i + 1}`}
                  maxLength={20}
                />
                {playerNames.length > 2 && (
                  <button
                    className="text-white/30 hover:text-huedown-red transition-colors"
                    onClick={() => setPlayerNames(playerNames.filter((_, j) => j !== i))}
                  >
                    <Minus size={16} />
                  </button>
                )}
              </div>
            ))}
            {playerNames.length < 10 && (
              <button
                className="text-white/50 hover:text-white text-sm flex items-center gap-1 transition-colors"
                onClick={() => setPlayerNames([...playerNames, nextPlayerName(playerNames)])}
              >
                <Plus size={14} /> Add player
              </button>
            )}
          </div>
        )}

        {needsMoreNames && (
          <p role="alert" className="text-sm text-huedown-yellow mb-3">
            Enter at least 2 player names to start.
          </p>
        )}

        {/* Start button */}
        <button
          className="btn-primary w-full text-center disabled:opacity-40 disabled:cursor-not-allowed"
          onClick={handleStart}
          disabled={needsMoreNames}
        >
          Start Game
        </button>
      </div>
    </div>
  );
}
