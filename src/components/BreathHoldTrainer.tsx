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
      <div className="sanctuary-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-between text-center">
        <div>
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] uppercase tracking-[0.16em]"
            style={{
              backgroundColor: 'var(--sage-soft)',
              borderColor: 'var(--sage-border)',
              color: 'var(--sage-ink)',
            }}
          >
            <Wind className="w-3.5 h-3.5" />
            CO₂ Tolerance &amp; Retention
          </div>
          <h3
            className="mt-4 font-serif-editorial text-2xl font-normal"
            style={{ color: 'var(--ink)' }}
          >
            Breath-Hold Retention Trainer
          </h3>
          <p
            className="mt-2 text-sm reading-prose max-w-md mx-auto"
            style={{ color: 'var(--ink-muted)' }}
          >
            Exhale softly and hold without strain until your first natural urge to breathe. Never force retention.
          </p>
        </div>

        {/* Calm Circular Gauge */}
        <div className="my-8 relative w-52 h-52 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full border transition-all duration-700"
            style={{
              borderColor: running ? 'var(--turmeric-border)' : 'var(--border-strong)',
              backgroundColor: running ? 'var(--turmeric-soft)' : 'transparent',
              transform: running ? 'scale(1.04)' : 'scale(1)',
            }}
          />
          <div
            className="absolute inset-3.5 rounded-full border flex flex-col items-center justify-center"
            style={{
              backgroundColor: 'var(--surface-inset)',
              borderColor: 'var(--border)',
            }}
          >
            <span
              className="font-sanskrit text-sm mb-1"
              style={{ color: running ? 'var(--turmeric-ink)' : 'var(--sage-ink)' }}
            >
              {running ? 'कुम्भक' : 'शान्ति'}
            </span>
            <div
              className="font-serif-editorial text-5xl font-light tabular-nums leading-none"
              style={{ color: 'var(--ink)' }}
            >
              {elapsed.toFixed(1)}
              <span className="text-lg ml-0.5" style={{ color: 'var(--ink-muted)' }}>
                s
              </span>
            </div>
            <div
              className="mt-2 text-[10px] uppercase tracking-[0.18em]"
              style={{ color: 'var(--ink-subtle)' }}
            >
              {running ? 'Holding' : lastResult !== null ? 'Recorded' : 'Ready'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          {!running ? (
            <button
              type="button"
              onClick={handleStart}
              className="px-6 py-3 rounded-2xl btn-sage font-medium text-sm flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Retention Test
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="px-6 py-3 rounded-2xl btn-turmeric font-medium text-sm flex items-center gap-2"
            >
              <Square className="w-4 h-4 fill-current" />
              Release &amp; Save Score
            </button>
          )}

          {(elapsed > 0 || lastResult !== null) && !running && (
            <button
              type="button"
              onClick={handleReset}
              className="p-3 rounded-2xl btn-ghost"
              title="Reset"
              aria-label="Reset timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Personalized Ratio Recommendation */}
      <div className="sanctuary-panel rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
        <div>
          <span
            className="text-[11px] uppercase tracking-[0.16em] font-medium inline-flex items-center gap-1.5"
            style={{ color: 'var(--turmeric-ink)' }}
          >
            <Award className="w-4 h-4" />
            Personal Best: {longestHoldSeconds.toFixed(1)}s
          </span>

          <h3
            className="mt-4 font-serif-editorial text-2xl font-normal"
            style={{ color: 'var(--ink)' }}
          >
            Adaptive Pranayama Prescription
          </h3>

          {recommendation ? (
            <div className="mt-5 space-y-5">
              <div className="p-5 rounded-2xl sanctuary-inset space-y-1.5">
                <div
                  className="text-[10px] uppercase tracking-[0.18em] font-medium"
                  style={{ color: 'var(--sage-ink)' }}
                >
                  Classification
                </div>
                <div
                  className="font-serif-editorial text-xl font-normal"
                  style={{ color: 'var(--ink)' }}
                >
                  {recommendation.level}
                </div>
                <p
                  className="text-sm reading-prose pt-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {recommendation.summary}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-2.5 text-center">
                {[
                  { label: 'Puraka', sub: 'Inhale', val: recommendation.recommendedRatio.inhale },
                  { label: 'Kumbhaka', sub: 'Hold', val: recommendation.recommendedRatio.holdIn },
                  { label: 'Rechaka', sub: 'Exhale', val: recommendation.recommendedRatio.exhale },
                  { label: 'Shunya', sub: 'Pause', val: recommendation.recommendedRatio.holdOut },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-2xl sanctuary-inset">
                    <div
                      className="font-serif-editorial text-2xl font-light tabular-nums leading-none"
                      style={{ color: 'var(--sage-ink)' }}
                    >
                      {item.val}s
                    </div>
                    <div
                      className="text-[10px] uppercase tracking-[0.12em] mt-1.5"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {item.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p
              className="mt-4 text-sm reading-prose"
              style={{ color: 'var(--ink-muted)' }}
            >
              Complete a quiet breath-hold test to measure your baseline CO₂ tolerance and receive a tailored Pranayama ratio aligned with your natural capacity.
            </p>
          )}
        </div>

        {recommendation && (
          <button
            type="button"
            onClick={() => onStartRecommended(recommendation.recommendedRatio)}
            className="mt-6 w-full py-3.5 px-5 rounded-2xl btn-sage-soft font-medium text-sm flex items-center justify-center gap-2"
          >
            Start {recommendation.recommendedRatio.inhale}-
            {recommendation.recommendedRatio.holdIn}-{recommendation.recommendedRatio.exhale}-
            {recommendation.recommendedRatio.holdOut} Session
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
