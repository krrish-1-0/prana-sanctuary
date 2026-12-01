import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Sliders,
  X,
  SkipForward,
  CheckCircle2,
} from 'lucide-react';
import type {
  AudioSettings,
  BreathPhaseType,
  CustomRoutine,
  PracticeCategory,
  PranayamaProtocol,
} from '../types';
import {
  PRANAYAMA_PROTOCOLS,
  REIKI_CHAKRAS,
  SESSION_COMPLETE_CUE,
  SESSION_START_CUE,
} from '../data/protocols';
import { BreathVisualizer } from './BreathVisualizer';
import { ChakraBodyMap } from './ChakraBodyMap';
import { audioEngine } from '../engines/audioEngine';
import { voiceEngine } from '../engines/voiceEngine';
import { triggerCompletionHaptic, triggerPhaseHaptic } from '../engines/haptics';

export type ActiveSessionDescriptor =
  | {
      kind: 'pranayama';
      protocol: PranayamaProtocol;
      rounds: number;
    }
  | {
      kind: 'reiki';
      title: string;
      durationMinutes: number;
      chimeIntervalMinutes: number;
      spokenAffirmations: boolean;
    }
  | {
      kind: 'meditation';
      title: string;
      durationMinutes: number;
      bellIntervalMinutes: number;
    }
  | {
      kind: 'routine';
      routine: CustomRoutine;
    };

interface ActiveSessionOverlayProps {
  session: ActiveSessionDescriptor;
  audioSettings: AudioSettings;
  hapticsEnabled: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onComplete: (result: {
    title: string;
    category: PracticeCategory;
    durationSeconds: number;
  }) => void;
  onExit: () => void;
}

export const ActiveSessionOverlay: React.FC<ActiveSessionOverlayProps> = ({
  session,
  audioSettings,
  hapticsEnabled,
  onToggleMute,
  onOpenSettings,
  onComplete,
  onExit,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  // Stage index for multi-stage routines (or 0 for single session)
  const stages = useMemo(() => {
    if (session.kind === 'routine') {
      return session.routine.stages;
    }
    return null;
  }, [session]);

  const [stageIndex, setStageIndex] = useState(0);

  // Determine active stage descriptor
  const activeStage = useMemo((): ActiveSessionDescriptor => {
    if (session.kind !== 'routine' || !stages) return session;
    const st = stages[stageIndex];
    if (!st) return session;
    if (st.type === 'pranayama') {
      const proto =
        PRANAYAMA_PROTOCOLS.find((p) => p.id === st.protocolId) || PRANAYAMA_PROTOCOLS[0];
      const cycleSec = proto.steps.reduce((a, b) => a + b.durationSec, 0);
      const rounds = Math.max(1, Math.round((st.durationMinutes * 60) / Math.max(1, cycleSec)));
      return { kind: 'pranayama', protocol: proto, rounds };
    }
    if (st.type === 'reiki') {
      return {
        kind: 'reiki',
        title: st.label,
        durationMinutes: st.durationMinutes,
        chimeIntervalMinutes: 3,
        spokenAffirmations: true,
      };
    }
    return {
      kind: 'meditation',
      title: st.label,
      durationMinutes: st.durationMinutes,
      bellIntervalMinutes: 3,
    };
  }, [session, stages, stageIndex]);

  const sessionTitle =
    session.kind === 'routine'
      ? session.routine.name
      : session.kind === 'pranayama'
      ? session.protocol.name
      : session.title;

  const sessionCategory: PracticeCategory = session.kind;

  // Pranayama step/round state
  const [roundIdx, setRoundIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [stepElapsed, setStepElapsed] = useState(0);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const [reikiChakraIdx, setReikiChakraIdx] = useState(0);

  const lastTickRef = useRef<number>(performance.now());
  const lastStrokeSecRef = useRef<number>(-1);
  const lastChimeSlotRef = useRef<number>(0);
  const startedCueRef = useRef<boolean>(false);
  const lastPhaseCueKeyRef = useRef<string>('');
  const fadeTimerRef = useRef<number | null>(null);

  // Auto-fade controls after 3.5s of inactivity
  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    fadeTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 3500);
  }, []);

  useEffect(() => {
    bumpControls();
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, [bumpControls]);

  // Keyboard shortcuts: Space pause/resume, M mute, Escape exit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      bumpControls();
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onToggleMute();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        audioEngine.stopAllSessions();
        voiceEngine.stop();
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bumpControls, onToggleMute, onExit]);

  // Unlock audio & speak start cue once
  useEffect(() => {
    audioEngine.unlock();
    if (!startedCueRef.current) {
      startedCueRef.current = true;
      audioEngine.playSingingBowl(256, 4.5);
      void voiceEngine.speak(SESSION_START_CUE);
    }
    return () => {
      audioEngine.stopAllSessions();
      voiceEngine.stop();
    };
  }, []);

  // Trigger phase cue & audio effects whenever step/round/stage changes
  const triggerStepEffects = useCallback(
    (descriptor: ActiveSessionDescriptor, sIdx: number, rIdx: number, stIdx: number) => {
      if (descriptor.kind === 'pranayama') {
        const step = descriptor.protocol.steps[sIdx];
        if (!step) return;
        const cueKey = `p-${stIdx}-${rIdx}-${sIdx}`;
        if (lastPhaseCueKeyRef.current === cueKey) return;
        lastPhaseCueKeyRef.current = cueKey;

        // Avoid repeating start cue on very first step if start cue just played; wait 1.6s or speak directly on subsequent steps
        const isVeryFirstStep = stIdx === 0 && rIdx === 0 && sIdx === 0;
        if (isVeryFirstStep) {
          window.setTimeout(() => {
            void voiceEngine.speak(step.voiceCue);
          }, 2600);
        } else {
          void voiceEngine.speak(step.voiceCue);
        }

        if (step.chime) {
          audioEngine.playSingingBowl(step.phase === 'inhale' ? 341.3 : 256, 3.2);
        }
        if (step.humTone) {
          audioEngine.startHumTone();
        } else {
          audioEngine.stopHumTone();
        }
        triggerPhaseHaptic(step.phase, hapticsEnabled);
      } else if (descriptor.kind === 'reiki') {
        const chakra = REIKI_CHAKRAS[reikiChakraIdx] || REIKI_CHAKRAS[0];
        const cueKey = `r-${stIdx}-${reikiChakraIdx}`;
        if (lastPhaseCueKeyRef.current === cueKey) return;
        lastPhaseCueKeyRef.current = cueKey;

        audioEngine.playSingingBowl(chakra.frequencyHz, 4.5);
        triggerPhaseHaptic('reiki-position', hapticsEnabled);

        const text = descriptor.spokenAffirmations
          ? `Move your hands to the ${chakra.name}. ${chakra.handPlacement}. ${chakra.affirmation}`
          : `Move your hands to the ${chakra.name}. ${chakra.handPlacement}.`;

        if (stIdx === 0 && reikiChakraIdx === 0) {
          window.setTimeout(() => void voiceEngine.speak(text), 2800);
        } else {
          void voiceEngine.speak(text);
        }
      }
    },
    [hapticsEnabled, reikiChakraIdx]
  );

  // Trigger initial step effects on stage/step change
  useEffect(() => {
    if (isFinished) return;
    triggerStepEffects(activeStage, stepIdx, roundIdx, stageIndex);
  }, [activeStage, stepIdx, roundIdx, stageIndex, isFinished, triggerStepEffects]);

  const finishWholeSession = useCallback(
    (elapsedSec: number) => {
      setIsFinished(true);
      audioEngine.stopAllSessions();
      audioEngine.playSingingBowl(256, 5.5);
      triggerCompletionHaptic(hapticsEnabled);
      void voiceEngine.speak(SESSION_COMPLETE_CUE);
      onComplete({
        title: sessionTitle,
        category: sessionCategory,
        durationSeconds: Math.max(10, Math.round(elapsedSec)),
      });
    },
    [hapticsEnabled, onComplete, sessionCategory, sessionTitle]
  );

  // Main precision 60fps loop
  useEffect(() => {
    if (isPaused || isFinished) return;
    lastTickRef.current = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.25, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;

      setTotalElapsed((prev) => prev + dt);
      setStepElapsed((prev) => {
        const next = prev + dt;

        if (activeStage.kind === 'pranayama') {
          const step = activeStage.protocol.steps[stepIdx];
          if (!step) return next;

          // Kapalbhati 1Hz stroke pacer
          if (step.phase === 'kapalbhati-stroke') {
            const curSec = Math.floor(next);
            if (curSec !== lastStrokeSecRef.current && curSec < step.durationSec) {
              lastStrokeSecRef.current = curSec;
              audioEngine.playStrokeTick();
              triggerPhaseHaptic('kapalbhati-stroke', hapticsEnabled);
            }
          }

          if (next >= step.durationSec) {
            lastStrokeSecRef.current = -1;
            const nextStep = stepIdx + 1;
            if (nextStep < activeStage.protocol.steps.length) {
              setStepIdx(nextStep);
            } else {
              const nextRound = roundIdx + 1;
              if (nextRound < activeStage.rounds) {
                setRoundIdx(nextRound);
                setStepIdx(0);
              } else if (stages && stageIndex + 1 < stages.length) {
                setStageIndex((s) => s + 1);
                setRoundIdx(0);
                setStepIdx(0);
                lastChimeSlotRef.current = 0;
              } else {
                finishWholeSession(totalElapsed + dt);
              }
            }
            return 0;
          }
        } else if (activeStage.kind === 'reiki') {
          const totalStageSec = activeStage.durationMinutes * 60;
          const perChakraSec = totalStageSec / REIKI_CHAKRAS.length;
          const targetChakra = Math.min(
            REIKI_CHAKRAS.length - 1,
            Math.floor(next / perChakraSec)
          );
          if (targetChakra !== reikiChakraIdx) {
            setReikiChakraIdx(targetChakra);
          }

          // Interval singing bowl chime every chimeIntervalMinutes (default 3 min)
          const chimeEverySec = Math.max(60, activeStage.chimeIntervalMinutes * 60);
          const slot = Math.floor(next / chimeEverySec);
          if (slot > lastChimeSlotRef.current && next < totalStageSec - 5) {
            lastChimeSlotRef.current = slot;
            audioEngine.playSingingBowl(341.3, 4.2);
          }

          if (next >= totalStageSec) {
            if (stages && stageIndex + 1 < stages.length) {
              setStageIndex((s) => s + 1);
              setRoundIdx(0);
              setStepIdx(0);
              setReikiChakraIdx(0);
              lastChimeSlotRef.current = 0;
              return 0;
            } else {
              finishWholeSession(totalElapsed + dt);
            }
          }
        } else if (activeStage.kind === 'meditation') {
          const totalStageSec = activeStage.durationMinutes * 60;
          const bellEverySec = Math.max(60, activeStage.bellIntervalMinutes * 60);
          const slot = Math.floor(next / bellEverySec);
          if (slot > lastChimeSlotRef.current && next < totalStageSec - 5) {
            lastChimeSlotRef.current = slot;
            audioEngine.playSingingBowl(256, 4.5);
          }

          if (next >= totalStageSec) {
            if (stages && stageIndex + 1 < stages.length) {
              setStageIndex((s) => s + 1);
              setRoundIdx(0);
              setStepIdx(0);
              lastChimeSlotRef.current = 0;
              return 0;
            } else {
              finishWholeSession(totalElapsed + dt);
            }
          }
        }

        return next;
      });

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [
    activeStage,
    finishWholeSession,
    hapticsEnabled,
    isFinished,
    isPaused,
    reikiChakraIdx,
    roundIdx,
    stageIndex,
    stages,
    stepIdx,
    totalElapsed,
  ]);

  // Compute display values for Visualizer
  let vizPhase: BreathPhaseType = 'meditate';
  let vizLabel = 'Breathe Naturally';
  let vizProgress = 0.5;
  let vizRemaining = 0;
  let vizAccent = '#2DD4BF';
  let vizNostril = undefined;
  let strokeCount: number | undefined;
  let totalStrokes: number | undefined;
  let subLabel = '';

  if (activeStage.kind === 'pranayama') {
    const step = activeStage.protocol.steps[stepIdx] || activeStage.protocol.steps[0];
    vizPhase = step.phase;
    vizLabel = step.label;
    vizProgress = Math.min(1, stepElapsed / Math.max(0.1, step.durationSec));
    vizRemaining = Math.max(0, step.durationSec - stepElapsed);
    vizAccent = activeStage.protocol.accentColor;
    vizNostril = step.nostril;
    subLabel = `Round ${roundIdx + 1} of ${activeStage.rounds}`;
    if (step.phase === 'kapalbhati-stroke') {
      strokeCount = Math.min(step.durationSec, Math.floor(stepElapsed) + 1);
      totalStrokes = step.durationSec;
    }
  } else if (activeStage.kind === 'meditation') {
    const totalSec = activeStage.durationMinutes * 60;
    vizPhase = 'meditate';
    vizLabel = 'Deep Stillness';
    vizProgress = Math.min(1, stepElapsed / Math.max(1, totalSec));
    vizRemaining = Math.max(0, totalSec - stepElapsed);
    vizAccent = '#A78BFA';
    subLabel = `Interval Bell Every ${activeStage.bellIntervalMinutes}m`;
  }

  return (
    <div
      onMouseMove={bumpControls}
      onTouchStart={bumpControls}
      className="fixed inset-0 z-40 h-[100dvh] bg-[#060913] flex flex-col justify-between overflow-y-auto pb-[env(safe-area-inset-bottom)]"
    >
      {/* Top Bar (auto-fading) */}
      <header
        className={`relative z-10 flex items-center justify-between px-5 py-4 transition-opacity duration-700 ${
          controlsVisible || isFinished ? 'opacity-100' : 'opacity-15'
        }`}
      >
        <div>
          <div className="text-[11px] uppercase tracking-widest text-teal-400 font-semibold">
            {stages ? `Stage ${stageIndex + 1} of ${stages.length}` : activeStage.kind}
          </div>
          <h2 className="text-lg font-semibold text-white">{sessionTitle}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white transition"
            title="Mute / Unmute (M)"
          >
            {audioSettings.masterMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white transition"
            title="Audio & Voice Settings"
          >
            <Sliders className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.stopAllSessions();
              voiceEngine.stop();
              onExit();
            }}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-rose-300 transition"
            title="Exit Session (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center Sanctuary Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-2">
        {isFinished ? (
          <div className="glass-panel rounded-3xl p-8 max-w-md text-center space-y-4 border border-teal-400/30">
            <CheckCircle2 className="w-14 h-14 text-teal-400 mx-auto" />
            <h3 className="text-2xl font-semibold text-white">Practice Complete</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {SESSION_COMPLETE_CUE}
            </p>
            <button
              type="button"
              onClick={onExit}
              className="w-full py-3 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold text-sm transition"
            >
              Return to Sanctuary
            </button>
          </div>
        ) : activeStage.kind === 'reiki' ? (
          <div className="w-full max-w-4xl">
            <ChakraBodyMap
              activeChakraId={(REIKI_CHAKRAS[reikiChakraIdx] || REIKI_CHAKRAS[0]).id}
              onSelectChakra={(c) => {
                const idx = REIKI_CHAKRAS.findIndex((x) => x.id === c.id);
                if (idx >= 0) setReikiChakraIdx(idx);
              }}
              remainingSecondsInPosition={Math.max(
                0,
                (activeStage.durationMinutes * 60) / REIKI_CHAKRAS.length -
                  (stepElapsed % ((activeStage.durationMinutes * 60) / REIKI_CHAKRAS.length))
              )}
            />
          </div>
        ) : (
          <div className="w-full h-[46dvh] sm:h-[58vh] min-h-[250px] sm:min-h-[360px] max-w-3xl">
            <BreathVisualizer
              phase={vizPhase}
              phaseLabel={vizLabel}
              phaseProgress={vizProgress}
              remainingSeconds={vizRemaining}
              accentColor={vizAccent}
              isPaused={isPaused}
              nostril={vizNostril}
              strokeCount={strokeCount}
              totalStrokes={totalStrokes}
              subLabel={subLabel}
            />
          </div>
        )}
      </main>

      {/* Bottom Controls (auto-fading) */}
      {!isFinished && (
        <footer
          className={`relative z-10 px-5 py-5 flex flex-col items-center gap-3 transition-opacity duration-700 ${
            controlsVisible ? 'opacity-100' : 'opacity-15'
          }`}
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="px-6 py-3 rounded-2xl glass-panel border border-slate-700/70 text-white font-medium text-sm flex items-center gap-2 hover:border-teal-400/50 transition"
            >
              {isPaused ? <Play className="w-4 h-4 text-teal-400" /> : <Pause className="w-4 h-4 text-amber-300" />}
              {isPaused ? 'Resume (Space)' : 'Pause (Space)'}
            </button>

            {stages && stageIndex + 1 < stages.length && (
              <button
                type="button"
                onClick={() => {
                  setStageIndex((s) => s + 1);
                  setRoundIdx(0);
                  setStepIdx(0);
                  setStepElapsed(0);
                  setReikiChakraIdx(0);
                  lastChimeSlotRef.current = 0;
                }}
                className="px-4 py-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition"
              >
                <SkipForward className="w-4 h-4" />
                Next Stage
              </button>
            )}

            <button
              type="button"
              onClick={() => finishWholeSession(totalElapsed)}
              className="px-4 py-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-teal-300 text-xs font-medium transition"
            >
              Finish Early
            </button>
          </div>

          <div className="text-[11px] text-slate-500 tracking-wider">
            Shortcuts: <span className="text-slate-400">Space</span> Pause/Resume •{' '}
            <span className="text-slate-400">M</span> Mute •{' '}
            <span className="text-slate-400">Esc</span> Exit
          </div>
        </footer>
      )}
    </div>
  );
};
