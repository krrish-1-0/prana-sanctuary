import React from 'react';
import { REIKI_CHAKRAS } from '../data/protocols';
import type { ChakraPosition } from '../types';

interface ChakraBodyMapProps {
  activeChakraId: string;
  onSelectChakra?: (chakra: ChakraPosition) => void;
  remainingSecondsInPosition?: number;
}

export const ChakraBodyMap: React.FC<ChakraBodyMapProps> = ({
  activeChakraId,
  onSelectChakra,
  remainingSecondsInPosition,
}) => {
  const activeChakra = REIKI_CHAKRAS.find((c) => c.id === activeChakraId) || REIKI_CHAKRAS[0];

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center w-full max-w-4xl mx-auto">
      {/* Interactive SVG Silhouette */}
      <div className="relative flex items-center justify-center py-2 sm:py-4">
        <div
          className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full blur-3xl opacity-25 pointer-events-none transition-colors duration-700"
          style={{ backgroundColor: activeChakra.color }}
        />
        <svg viewBox="0 0 220 320" className="w-44 h-64 sm:w-60 sm:h-80 drop-shadow-[0_0_24px_rgba(45,212,191,0.18)]">
          {/* Meditating Silhouette */}
          <defs>
            <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(148, 163, 184, 0.28)" />
              <stop offset="100%" stopColor="rgba(45, 212, 191, 0.12)" />
            </linearGradient>
          </defs>

          {/* Head */}
          <circle cx="110" cy="48" r="22" fill="url(#bodyGrad)" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" />
          {/* Torso & Lotus Pose */}
          <path
            d="M88 76 C70 84, 58 118, 52 155 C48 182, 40 212, 26 238 C20 250, 34 264, 58 264 L162 264 C186 264, 200 250, 194 238 C180 212, 172 182, 168 155 C162 118, 150 84, 132 76 Z"
            fill="url(#bodyGrad)"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.2"
          />

          {/* Central Sushumna Channel */}
          <line
            x1="110"
            y1="26"
            x2="110"
            y2="252"
            stroke="rgba(234, 179, 8, 0.35)"
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />

          {/* 7 Chakra Nodes */}
          {REIKI_CHAKRAS.map((chakra) => {
            const cy = 22 + (chakra.yPercent / 100) * 290;
            const isActive = chakra.id === activeChakra.id;
            return (
              <g
                key={chakra.id}
                className={onSelectChakra ? 'cursor-pointer' : ''}
                onClick={() => onSelectChakra?.(chakra)}
              >
                {isActive && (
                  <>
                    <circle cx="110" cy={cy} r="22" fill={chakra.color} opacity="0.18">
                      <animate attributeName="r" values="16;26;16" dur="2.8s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.28;0.08;0.28" dur="2.8s" repeatCount="indefinite" />
                    </circle>
                    {/* Hand placement indicator */}
                    <path
                      d={`M84 ${cy} Q96 ${cy - 10} 104 ${cy} M136 ${cy} Q124 ${cy - 10} 116 ${cy}`}
                      stroke="#EAB308"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </>
                )}
                <circle
                  cx="110"
                  cy={cy}
                  r={isActive ? 9 : 5.5}
                  fill={chakra.color}
                  stroke={isActive ? '#FFFFFF' : 'rgba(255,255,255,0.45)'}
                  strokeWidth={isActive ? 2 : 1}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Active Chakra Details & Selector */}
      <div className="space-y-4 text-left">
        <div className="glass-panel rounded-2xl p-5 border border-slate-700/50">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="w-3.5 h-3.5 rounded-full shadow-lg"
                style={{ backgroundColor: activeChakra.color, boxShadow: `0 0 12px ${activeChakra.color}` }}
              />
              <div>
                <h3 className="text-lg font-semibold text-white">{activeChakra.name}</h3>
                <p className="text-xs uppercase tracking-widest text-slate-400">
                  {activeChakra.sanskritName} • {activeChakra.frequencyHz} Hz
                </p>
              </div>
            </div>
            {typeof remainingSecondsInPosition === 'number' && (
              <div className="text-right">
                <div className="text-2xl font-light text-teal-300 tabular-nums">
                  {formatTime(remainingSecondsInPosition)}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-slate-400">Position Left</div>
              </div>
            )}
          </div>

          <div className="mt-4 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="text-[11px] uppercase tracking-wider text-amber-400 font-medium mb-1">
              Hand Position
            </div>
            <p className="text-sm text-slate-200">{activeChakra.handPlacement}</p>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-teal-950/30 border border-teal-500/20">
            <div className="text-[11px] uppercase tracking-wider text-teal-300 font-medium mb-1">
              Healing Affirmation
            </div>
            <p className="text-sm italic text-slate-200">“{activeChakra.affirmation}”</p>
          </div>
        </div>

        {/* Quick Chakra Pills */}
        <div className="flex flex-wrap gap-1.5">
          {REIKI_CHAKRAS.map((c) => {
            const active = c.id === activeChakra.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectChakra?.(c)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 border ${
                  active
                    ? 'bg-slate-800 text-white border-teal-400/50 shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name.replace(' Chakra', '')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
