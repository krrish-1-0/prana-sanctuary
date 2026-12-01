import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-md glass-panel rounded-3xl p-6 border border-slate-700/60 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs uppercase tracking-widest text-teal-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {mode === 'before' ? 'Pre-Session Check-In' : 'Session Complete'}
            </span>
            <h3 className="text-lg font-semibold text-white mt-1">{sessionTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white"
            aria-label="Skip"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2">
            {mode === 'before' ? 'How does your mind feel right now?' : 'How do you feel after practice?'}
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {MOODS.map((m) => (
              <button
                key={m.val}
                type="button"
                onClick={() => setMood(m.val)}
                className={`py-2 px-1 rounded-xl text-xs font-medium border transition ${
                  mood === m.val
                    ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1.5">
            <span className="uppercase tracking-wider">Prana / Energy Level</span>
            <span className="text-amber-300 font-semibold">{energy} / 5</span>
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
            className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium hover:text-white transition"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => onConfirm(mood, energy)}
            className="flex-1 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold text-sm transition"
          >
            {mode === 'before' ? 'Enter Sanctuary' : 'Save Reflection'}
          </button>
        </div>
      </div>
    </div>
  );
};
