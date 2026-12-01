import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, RotateCcw, Award, Wind, ArrowRight } from 'lucide-react';
import { getBreathHoldRecommendation } from '../data/protocols';
import { audioEngine } from '../engines/audioEngine';
import { voiceEngine } from '../engines/voiceEngine';

interface BreathHoldTrainerProps {
  longestHoldSeconds: number;
  onRecordHold: (seconds: number) => void;
  onStartRecommended: (ratio: { inhale: number; holdIn: number; exhale: number; holdOut: number }) => void;
}

export const BreathHoldTrainer: React.FC<BreathHoldTrainerProps> = ({
  longestHoldSeconds,
  onRecordHold,
  onStartRecommended,
}) => {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [lastResult, setLastResult] = useState<number | null>(null);
  const startRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now() - elapsed * 1000;
    const tick = () => {
      setElapsed((performance.now() - startRef.current) / 1000);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  const handleStart = () => {
    audioEngine.unlock();
    audioEngine.playSingingBowl(288, 3.2);
    void voiceEngine.speak('Take a comfortable breath in, exhale naturally, and hold gently.');
    setElapsed(0);
    setLastResult(null);
    setRunning(true);
  };

  const handleStop = () => {
    setRunning(false);
    cancelAnimationFrame(rafRef.current);
    const finalSec = Math.round(elapsed * 10) / 10;
    setLastResult(finalSec);
    audioEngine.playSingingBowl(341.3, 3.8);
    void voiceEngine.speak('Release gently and breathe normally.');
    if (finalSec >= 3) {
      onRecordHold(finalSec);
    }
  };

  const handleReset = () => {
    setRunning(false);
    setElapsed(0);
    setLastResult(null);
  };

  const evalSeconds = lastResult ?? longestHoldSeconds;
  const recommendation = evalSeconds > 0 ? getBreathHoldRecommendation(evalSeconds) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Interactive Breath-Hold Timer */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-between text-center border border-slate-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-400/25 text-teal-300 text-xs uppercase tracking-widest">
            <Wind className="w-3.5 h-3.5" />
            CO2 Tolerance & Lung Capacity Test
          </div>
          <h3 className="mt-3 text-xl font-semibold text-white">Breath-Hold Retention Trainer</h3>
          <p className="mt-1.5 text-sm text-slate-400 max-w-md">
            Exhale softly and hold without strain until your first natural urge to breathe. Never force retention.
          </p>
        </div>

        {/* Circular Gauge */}
        <div className="my-8 relative w-52 h-52 flex items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full border-2 transition-all duration-500 ${
              running
                ? 'border-amber-400/70 shadow-[0_0_45px_rgba(234,179,8,0.28)] scale-105'
                : 'border-teal-400/30'
            }`}
          />
          <div className="absolute inset-3 rounded-full bg-slate-950/80 border border-slate-800 flex flex-col items-center justify-center">
            <div className="text-5xl font-light text-white tabular-nums">
              {elapsed.toFixed(1)}
              <span className="text-lg text-slate-400 ml-0.5">s</span>
            </div>
            <div className="mt-1 text-xs uppercase tracking-widest text-slate-400">
              {running ? 'Holding...' : lastResult !== null ? 'Recorded' : 'Ready'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          {!running ? (
            <button
              type="button"
              onClick={handleStart}
              className="px-6 py-3 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold text-sm flex items-center gap-2 shadow-[0_0_24px_rgba(45,212,191,0.35)] transition"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Retention Test
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm flex items-center gap-2 shadow-[0_0_24px_rgba(234,179,8,0.35)] transition"
            >
              <Square className="w-4 h-4 fill-current" />
              Release & Save Score
            </button>
          )}

          {(elapsed > 0 || lastResult !== null) && !running && (
            <button
              type="button"
              onClick={handleReset}
              className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition"
              title="Reset"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Personalized Ratio Recommendation */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col justify-between border border-slate-800/80">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-amber-300 font-semibold flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              Personal Best: {longestHoldSeconds.toFixed(1)}s
            </span>
          </div>

          <h3 className="mt-4 text-xl font-semibold text-white">Adaptive Pranayama Prescription</h3>

          {recommendation ? (
            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800">
                <div className="text-xs uppercase tracking-wider text-teal-300 font-medium">
                  Classification
                </div>
                <div className="text-lg font-semibold text-white mt-0.5">{recommendation.level}</div>
                <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{recommendation.summary}</p>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Inhale', val: recommendation.recommendedRatio.inhale },
                  { label: 'Hold', val: recommendation.recommendedRatio.holdIn },
                  { label: 'Exhale', val: recommendation.recommendedRatio.exhale },
                  { label: 'Pause', val: recommendation.recommendedRatio.holdOut },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-2xl font-light text-teal-300 tabular-nums">{item.val}s</div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-400 mt-0.5">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              Complete a quick breath-hold test on the left to measure your baseline CO2 tolerance and unlock a tailored Pranayama ratio.
            </p>
          )}
        </div>

        {recommendation && (
          <button
            type="button"
            onClick={() => onStartRecommended(recommendation.recommendedRatio)}
            className="mt-6 w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-teal-400/20 to-amber-400/20 hover:from-teal-400/30 hover:to-amber-400/30 border border-teal-400/40 text-white font-medium text-sm flex items-center justify-center gap-2 transition"
          >
            Start Recommended {recommendation.recommendedRatio.inhale}-
            {recommendation.recommendedRatio.holdIn}-{recommendation.recommendedRatio.exhale}-
            {recommendation.recommendedRatio.holdOut} Session
            <ArrowRight className="w-4 h-4 text-teal-300" />
          </button>
        )}
      </div>
    </div>
  );
};
