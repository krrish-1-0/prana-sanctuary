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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center w-full max-w-4xl mx-auto">
      {/* Interactive Minimalist Silhouette */}
      <div className="relative flex items-center justify-center py-4">
        <div
          className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full pointer-events-none transition-all duration-700"
          style={{
            backgroundColor: activeChakra.color,
            opacity: 0.08,
            filter: 'blur(40px)',
          }}
        />
        <svg viewBox="0 0 220 320" className="w-48 h-68 sm:w-60 sm:h-84 relative z-10">
          <defs>
            <linearGradient id="ashramBodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--body-fill-top)" />
              <stop offset="100%" stopColor="var(--body-fill-bottom)" />
            </linearGradient>
          </defs>

          {/* Subtle Lotus Halo Behind Crown */}
          <circle
            cx="110"
            cy="48"
            r="34"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="2 5"
          />

          {/* Head */}
          <circle
            cx="110"
            cy="48"
            r="22"
            fill="url(#ashramBodyGrad)"
            stroke="var(--body-stroke)"
            strokeWidth="1.2"
          />
          {/* Torso & Lotus Pose */}
          <path
            d="M88 76 C70 84, 58 118, 52 155 C48 182, 40 212, 26 238 C20 250, 34 264, 58 264 L162 264 C186 264, 200 250, 194 238 C180 212, 172 182, 168 155 C162 118, 150 84, 132 76 Z"
            fill="url(#ashramBodyGrad)"
            stroke="var(--body-stroke)"
            strokeWidth="1.2"
          />

          {/* Central Sushumna Channel */}
          <line
            x1="110"
            y1="26"
            x2="110"
            y2="252"
            stroke="var(--sushumna)"
            strokeWidth="1.2"
            strokeDasharray="3 5"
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
                    <circle cx="110" cy={cy} r="20" fill={chakra.color} opacity="0.14">
                      <animate
                        attributeName="r"
                        values="15;24;15"
                        dur="4.4s"
                        repeatCount="indefinite"
                        keySplines="0.4 0 0.2 1; 0.4 0 0.2 1"
                        calcMode="spline"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.22;0.06;0.22"
                        dur="4.4s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    {/* Calm Hand Placement Arcs */}
                    <path
                      d={`M84 ${cy} Q95 ${cy - 9} 103 ${cy} M136 ${cy} Q125 ${cy - 9} 117 ${cy}`}
                      stroke="var(--turmeric)"
                      strokeWidth="1.5"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </>
                )}
                <circle
                  cx="110"
                  cy={cy}
                  r={isActive ? 8 : 5}
                  fill={chakra.color}
                  stroke={isActive ? 'var(--surface)' : 'var(--border-strong)'}
                  strokeWidth={isActive ? 2 : 1}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Active Chakra Details & Selector */}
      <div className="space-y-5 text-left">
        <div className="sanctuary-panel rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0 border"
                style={{
                  backgroundColor: activeChakra.color,
                  borderColor: 'var(--border-strong)',
                }}
              />
              <div>
                <h3
                  className="font-serif-editorial text-2xl font-normal leading-tight"
                  style={{ color: 'var(--ink)' }}
                >
                  {activeChakra.name}
                </h3>
                <p
                  className="text-[11px] uppercase tracking-[0.16em] mt-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span className="font-sanskrit normal-case text-xs mr-1.5" style={{ color: 'var(--turmeric-ink)' }}>
                    {activeChakra.sanskritName}
                  </span>
                  · {activeChakra.frequencyHz} Hz
                </p>
              </div>
            </div>

            {typeof remainingSecondsInPosition === 'number' && (
              <div className="text-right shrink-0">
                <div
                  className="font-serif-editorial text-3xl font-light tabular-nums leading-none"
                  style={{ color: 'var(--sage-ink)' }}
                >
                  {formatTime(remainingSecondsInPosition)}
                </div>
                <div
                  className="text-[10px] uppercase tracking-[0.16em] mt-1"
                  style={{ color: 'var(--ink-subtle)' }}
                >
                  Remaining
                </div>
              </div>
            )}
          </div>

          <div
            className="pt-4 border-t space-y-1.5"
            style={{ borderColor: 'var(--border)' }}
          >
            <div
              className="text-[10px] uppercase tracking-[0.18em] font-medium"
              style={{ color: 'var(--turmeric-ink)' }}
            >
              Hand Placement
            </div>
            <p className="text-sm reading-prose" style={{ color: 'var(--ink)' }}>
              {activeChakra.handPlacement}
            </p>
          </div>

          <div
            className="p-4 rounded-2xl border"
            style={{
              backgroundColor: 'var(--sage-soft)',
              borderColor: 'var(--sage-border)',
            }}
          >
            <div
              className="text-[10px] uppercase tracking-[0.18em] font-medium mb-1.5"
              style={{ color: 'var(--sage-ink)' }}
            >
              Quiet Affirmation
            </div>
            <p
              className="font-serif-editorial italic text-base sm:text-lg reading-prose"
              style={{ color: 'var(--ink)' }}
            >
              “{activeChakra.affirmation}”
            </p>
          </div>
        </div>

        {/* Calm Chakra Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {REIKI_CHAKRAS.map((c) => {
            const active = c.id === activeChakra.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectChakra?.(c)}
                className="px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-2 border"
                style={{
                  backgroundColor: active ? 'var(--surface-2)' : 'transparent',
                  borderColor: active ? 'var(--sage-border)' : 'var(--border)',
                  color: active ? 'var(--ink)' : 'var(--ink-muted)',
                }}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
                {c.name.replace(' Chakra', '')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
