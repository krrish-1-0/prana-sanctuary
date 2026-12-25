import React, { useState } from 'react';
import { Leaf, X } from 'lucide-react';

interface MoodCheckModalProps {
  mode: 'before' | 'after';
  sessionTitle: string;
  onConfirm: (mood: number, energy: number) => void;
  onSkip: () => void;
}

const MOODS = [
  { val: 1, label: 'Drained' },
  { val: 2, label: 'Tense' },
  { val: 3, label: 'Steady' },
  { val: 4, label: 'Calm' },
  { val: 5, label: 'Radiant' },
];

export const MoodCheckModal: React.FC<MoodCheckModalProps> = ({
  mode,
  sessionTitle,
  onConfirm,
  onSkip,
}) => {
  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      style={{ backgroundColor: 'var(--backdrop-scrim)' }}
    >
      <div className="w-full max-w-md sanctuary-panel rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="text-[10px] uppercase tracking-[0.2em] flex items-center gap-1.5 font-medium"
              style={{ color: 'var(--sage-ink)' }}
            >
              <Leaf className="w-3.5 h-3.5" />
              {mode === 'before' ? 'Pre-Session Check-In' : 'Post-Practice Reflection'}
            </span>
            <h3
              className="font-serif-editorial text-2xl font-normal mt-1 leading-tight"
              style={{ color: 'var(--ink)' }}
            >
              {sessionTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--ink-subtle)' }}
            aria-label="Skip"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label
            className="block text-[11px] uppercase tracking-[0.16em] mb-2.5"
            style={{ color: 'var(--ink-muted)' }}
          >
            {mode === 'before'
              ? 'How does your mind feel right now?'
              : 'How do you feel after practice?'}
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {MOODS.map((m) => {
              const selected = mood === m.val;
              return (
                <button
                  key={m.val}
                  type="button"
                  onClick={() => setMood(m.val)}
                  className="py-2.5 px-1 rounded-xl text-xs font-medium border transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--sage-soft)' : 'var(--surface-inset)',
                    borderColor: selected ? 'var(--sage-border)' : 'var(--border)',
                    color: selected ? 'var(--sage-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-2">
            <span
              className="uppercase tracking-[0.16em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              Prana / Energy Level
            </span>
            <span
              className="font-medium tabular-nums"
              style={{ color: 'var(--turmeric-ink)' }}
            >
              {energy} / 5
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={energy}
            onChange={(e) => setEnergy(parseInt(e.target.value, 10))}
            className="w-full gold-slider"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2.5 rounded-xl btn-ghost text-xs font-medium"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => onConfirm(mood, energy)}
            className="flex-1 py-2.5 rounded-xl btn-sage font-medium text-sm"
          >
            {mode === 'before' ? 'Enter Sanctuary' : 'Save Reflection'}
          </button>
        </div>
      </div>
    </div>
  );
};
