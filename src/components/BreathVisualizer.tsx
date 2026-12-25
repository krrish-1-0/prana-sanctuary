import React from 'react';
import type { BreathPhaseType, NostrilSide } from '../types';

interface BreathVisualizerProps {
  phase: BreathPhaseType;
  phaseLabel: string;
  phaseProgress: number; // 0..1
  remainingSeconds: number;
  accentColor: string;
  isPaused: boolean;
  nostril?: NostrilSide;
  strokeCount?: number;
  totalStrokes?: number;
  subLabel?: string;
}

const PHASE_META: Record<
  BreathPhaseType,
  { devanagari: string; sanskrit: string; tone: 'sage' | 'turmeric' }
> = {
  inhale: { devanagari: 'पूरक', sanskrit: 'Puraka · Inhale', tone: 'sage' },
  'hold-in': { devanagari: 'कुम्भक', sanskrit: 'Antara Kumbhaka · Hold', tone: 'turmeric' },
  exhale: { devanagari: 'रेचक', sanskrit: 'Rechaka · Exhale', tone: 'sage' },
  'hold-out': { devanagari: 'शून्य', sanskrit: 'Bahya Kumbhaka · Rest', tone: 'turmeric' },
  'kapalbhati-stroke': { devanagari: 'कपालभाति', sanskrit: 'Kapalbhati · Kriya', tone: 'turmeric' },
  'reiki-position': { devanagari: 'रेकी', sanskrit: 'Reiki · Healing', tone: 'sage' },
  meditate: { devanagari: 'ध्यान', sanskrit: 'Dhyana · Stillness', tone: 'sage' },
};

export const BreathVisualizer: React.FC<BreathVisualizerProps> = ({
  phase,
  phaseLabel,
  phaseProgress,
  remainingSeconds,
  isPaused,
  nostril,
  strokeCount,
  totalStrokes,
  subLabel,
}) => {
  const meta = PHASE_META[phase] || PHASE_META.meditate;
  const clamped = Math.max(0, Math.min(1, phaseProgress));

  // Smooth organic scale driven by breath phase with cubic-bezier(0.4, 0, 0.2, 1)
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  let breathScale = 0.86;
  if (phase === 'inhale') {
    breathScale = 0.68 + 0.34 * ease(clamped);
  } else if (phase === 'hold-in') {
    breathScale = 1.02;
  } else if (phase === 'exhale') {
    breathScale = 1.02 - 0.34 * ease(clamped);
  } else if (phase === 'hold-out') {
    breathScale = 0.68;
  } else if (phase === 'kapalbhati-stroke') {
    const pulse = (remainingSeconds % 1);
    breathScale = 0.78 + pulse * 0.14;
  } else {
    breathScale = 0.86;
  }

  const isHold = phase === 'hold-in' || phase === 'hold-out' || phase === 'kapalbhati-stroke';
  const strokeVar = meta.tone === 'turmeric' ? 'var(--turmeric)' : 'var(--sage)';
  const softVar = meta.tone === 'turmeric' ? 'var(--turmeric-soft)' : 'var(--sage-soft)';
  const borderVar = meta.tone === 'turmeric' ? 'var(--turmeric-border)' : 'var(--sage-border)';
  const inkVar = meta.tone === 'turmeric' ? 'var(--turmeric-ink)' : 'var(--sage-ink)';

  // SVG progress ring geometry
  const radius = 148;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[420px] flex flex-col items-center justify-center select-none">
      {/* Phase Trio Strip (Puraka / Kumbhaka / Rechaka) */}
      <div
        className="mb-4 sm:mb-6 flex items-center gap-2 sm:gap-5 px-4 py-1.5 rounded-full border"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        {(
          [
            { key: 'puraka', label: 'Puraka', active: phase === 'inhale', tone: 'sage' },
            {
              key: 'kumbhaka',
              label: 'Kumbhaka',
              active: phase === 'hold-in' || phase === 'hold-out',
              tone: 'turmeric',
            },
            {
              key: 'rechaka',
              label: 'Rechaka',
              active: phase === 'exhale' || phase === 'kapalbhati-stroke',
              tone: 'sage',
            },
          ] as const
        ).map((item, idx) => (
          <React.Fragment key={item.key}>
            {idx > 0 && (
              <span
                className="w-1 h-1 rounded-full"
                style={{ backgroundColor: 'var(--border-strong)' }}
              />
            )}
            <span
              className="text-[11px] uppercase tracking-[0.18em] transition-colors duration-500"
              style={{
                color: item.active
                  ? item.tone === 'turmeric'
                    ? 'var(--turmeric-ink)'
                    : 'var(--sage-ink)'
                  : 'var(--ink-subtle)',
                fontWeight: item.active ? 600 : 400,
              }}
            >
              {item.label}
            </span>
          </React.Fragment>
        ))}
      </div>

      {/* Serene Concentric Breath Anchor */}
      <div className="relative w-[290px] h-[290px] sm:w-[356px] sm:h-[356px] flex items-center justify-center">
        {/* Static Hairline Progress Ring */}
        <svg
          viewBox="0 0 320 320"
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        >
          <circle
            cx="160"
            cy="160"
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
          />
          <circle
            cx="160"
            cy="160"
            r={radius}
            fill="none"
            stroke={strokeVar}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              opacity: 0.78,
              transition: isPaused
                ? 'none'
                : 'stroke-dashoffset 140ms linear, stroke 600ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
          {/* Cardinal serene ticks */}
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 160 + Math.cos(rad) * (radius - 6);
            const y1 = 160 + Math.sin(rad) * (radius - 6);
            const x2 = 160 + Math.cos(rad) * (radius + 6);
            const y2 = 160 + Math.sin(rad) * (radius + 6);
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--border-strong)"
                strokeWidth="1"
              />
            );
          })}
        </svg>

        {/* Breathing Organic Halo & Inner Sanctuary Sphere */}
        <div
          className="relative w-[228px] h-[228px] sm:w-[274px] sm:h-[274px] flex items-center justify-center"
          style={{
            transform: `scale(${breathScale})`,
            transition: isPaused
              ? 'none'
              : 'transform 320ms cubic-bezier(0.4, 0, 0.2, 1)',
            willChange: 'transform',
          }}
        >
          {/* Outer gentle lotus halo */}
          <div
            className="absolute inset-0 rounded-full border"
            style={{
              backgroundColor: softVar,
              borderColor: borderVar,
              opacity: isHold ? 0.9 : 0.72,
              transition:
                'background-color 700ms cubic-bezier(0.4, 0, 0.2, 1), border-color 700ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />

          {/* Subtle middle ring */}
          <div
            className="absolute inset-5 sm:inset-6 rounded-full border"
            style={{
              borderColor: 'var(--border-strong)',
              opacity: 0.75,
            }}
          />

          {/* Soft 8-petal minimalist sacred lotus linework */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-2 w-[calc(100%-1rem)] h-[calc(100%-1rem)] pointer-events-none"
            style={{ opacity: isHold ? 0.36 : 0.24, transition: 'opacity 600ms cubic-bezier(0.4, 0, 0.2, 1)' }}
          >
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <ellipse
                key={angle}
                cx="100"
                cy="68"
                rx="22"
                ry="42"
                fill="none"
                stroke={strokeVar}
                strokeWidth="0.9"
                transform={`rotate(${angle} 100 100)`}
              />
            ))}
          </svg>

          {/* Calm core vessel */}
          <div
            className="w-[146px] h-[146px] sm:w-[172px] sm:h-[172px] rounded-full border"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: borderVar,
              transition: 'border-color 700ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        </div>

        {/* Center Countdown & Clear Phase Indicator */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6 text-center">
          <span
            className="font-sanskrit text-base sm:text-lg leading-none mb-1.5 transition-colors duration-500"
            style={{ color: inkVar }}
          >
            {meta.devanagari}
          </span>

          <div
            className="font-serif-editorial text-5xl sm:text-6xl font-light tracking-tight tabular-nums leading-none"
            style={{ color: 'var(--ink)' }}
          >
            {Math.max(0, Math.ceil(remainingSeconds))}
            <span
              className="text-lg sm:text-xl font-normal ml-0.5"
              style={{ color: 'var(--ink-muted)' }}
            >
              s
            </span>
          </div>

          <div
            className="mt-2 text-[11px] uppercase tracking-[0.16em]"
            style={{ color: 'var(--ink-muted)' }}
          >
            {isPaused ? 'Paused' : meta.sanskrit.split(' · ')[0]}
          </div>
        </div>
      </div>

      {/* Bottom Calm Phase Caption & Nostril Indicator */}
      <div className="mt-4 sm:mt-5 text-center space-y-2 max-w-md px-4">
        {nostril && nostril !== 'none' && (
          <div
            className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full border text-[11px] uppercase tracking-[0.16em]"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink-muted)',
            }}
          >
            <span
              className="w-2 h-2 rounded-full transition-colors duration-300"
              style={{
                backgroundColor:
                  nostril === 'left' || nostril === 'both'
                    ? 'var(--sage)'
                    : 'var(--border-strong)',
              }}
            />
            <span>
              {nostril === 'left'
                ? 'Left · Ida'
                : nostril === 'right'
                ? 'Right · Pingala'
                : 'Both Closed'}
            </span>
            <span
              className="w-2 h-2 rounded-full transition-colors duration-300"
              style={{
                backgroundColor:
                  nostril === 'right' || nostril === 'both'
                    ? 'var(--turmeric)'
                    : 'var(--border-strong)',
              }}
            />
          </div>
        )}

        <p
          className="font-serif-editorial text-xl sm:text-2xl font-normal tracking-tight"
          style={{ color: 'var(--ink)' }}
        >
          {phaseLabel}
        </p>

        {typeof strokeCount === 'number' && typeof totalStrokes === 'number' && (
          <p
            className="text-xs uppercase tracking-[0.16em] tabular-nums"
            style={{ color: 'var(--turmeric-ink)' }}
          >
            Stroke {strokeCount} of {totalStrokes}
          </p>
        )}

        {subLabel && (
          <p
            className="text-xs uppercase tracking-[0.16em]"
            style={{ color: 'var(--ink-subtle)' }}
          >
            {subLabel}
          </p>
        )}
      </div>
    </div>
  );
};
