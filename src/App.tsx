import { useEffect, useState } from 'react';
import {
  Wind,
  Sparkles,
  Moon,
  Layers,
  BarChart3,
  Sliders,
  Volume2,
  VolumeX,
  Play,
  Flame,
  Clock,
  Mic,
} from 'lucide-react';
import type {
  AnalyticsState,
  AudioSettings,
  CustomRoutine,
  PracticeCategory,
  PranayamaProtocol,
  VoiceSettings,
} from './types';
import {
  PRANAYAMA_PROTOCOLS,
  REIKI_CHAKRAS,
  buildCustomProtocol,
} from './data/protocols';
import {
  loadAnalytics,
  loadAudioSettings,
  loadHapticsEnabled,
  loadRoutines,
  loadVoiceSettings,
  recordSession,
  saveAudioSettings,
  saveHapticsEnabled,
  saveRoutines,
  saveVoiceSettings,
  calculateStreakDays,
} from './engines/storage';
import { audioEngine } from './engines/audioEngine';
import { voiceEngine } from './engines/voiceEngine';
import { SettingsDrawer } from './components/SettingsDrawer';
import { BreathHoldTrainer } from './components/BreathHoldTrainer';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { RoutineBuilder } from './components/RoutineBuilder';
import { ChakraBodyMap } from './components/ChakraBodyMap';
import {
  ActiveSessionOverlay,
} from './components/ActiveSessionOverlay';
import type { ActiveSessionDescriptor } from './components/ActiveSessionOverlay';
import { MoodCheckModal } from './components/MoodCheckModal';

type TabId = 'pranayama' | 'reiki' | 'meditation' | 'routines' | 'analytics';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('pranayama');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => loadHapticsEnabled());
  const [analytics, setAnalytics] = useState<AnalyticsState>(() => loadAnalytics());
  const [routines, setRoutines] = useState<CustomRoutine[]>(() => loadRoutines());

  // Pranayama inline customizers
  const [boxSeconds, setBoxSeconds] = useState(4);
  const [kapalbhatiStrokes, setKapalbhatiStrokes] = useState<30 | 50 | 100>(30);
  const [customRatio, setCustomRatio] = useState({
    inhale: 4,
    holdIn: 4,
    exhale: 6,
    holdOut: 2,
    rounds: 6,
  });

  // Reiki config
  const [reikiDuration, setReikiDuration] = useState<15 | 30 | 60>(15);
  const [reikiAffirmations, setReikiAffirmations] = useState(true);
  const [previewChakraId, setPreviewChakraId] = useState(REIKI_CHAKRAS[3].id); // Heart default

  // Meditation config
  const [meditationMinutes, setMeditationMinutes] = useState(15);
  const [meditationBellInterval, setMeditationBellInterval] = useState(5);

  // Active session & Mood check-in state
  const [pendingSession, setPendingSession] = useState<ActiveSessionDescriptor | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSessionDescriptor | null>(null);
  const [moodBefore, setMoodBefore] = useState<{ mood: number; energy: number } | null>(null);
  const [completedSummary, setCompletedSummary] = useState<{
    title: string;
    category: PracticeCategory;
    durationSeconds: number;
  } | null>(null);

  // Sync audio & voice engines with state
  useEffect(() => {
    saveAudioSettings(audioSettings);
    audioEngine.updateSettings(audioSettings);
  }, [audioSettings]);

  useEffect(() => {
    saveVoiceSettings(voiceSettings);
    voiceEngine.updateSettings(voiceSettings, audioSettings.voiceVolume, audioSettings.masterMuted);
  }, [voiceSettings, audioSettings.voiceVolume, audioSettings.masterMuted]);

  useEffect(() => {
    saveHapticsEnabled(hapticsEnabled);
  }, [hapticsEnabled]);

  // Global 'M' mute shortcut when not in an input
  useEffect(() => {
    if (activeSession) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key.toLowerCase() === 'm') {
        setAudioSettings((prev) => ({ ...prev, masterMuted: !prev.masterMuted }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSession]);

  const initiateSession = (desc: ActiveSessionDescriptor) => {
    audioEngine.unlock();
    setPendingSession(desc);
  };

  const getSessionTitle = (desc: ActiveSessionDescriptor) => {
    if (desc.kind === 'pranayama') return desc.protocol.name;
    if (desc.kind === 'routine') return desc.routine.name;
    return desc.title;
  };

  const launchPranayama = (proto: PranayamaProtocol) => {
    let finalProto = proto;
    if (proto.id === 'box-breathing') {
      finalProto = {
        ...proto,
        sanskritName: `Sama Vritti • ${boxSeconds}-${boxSeconds}-${boxSeconds}-${boxSeconds}`,
        steps: proto.steps.map((s) => ({ ...s, durationSec: boxSeconds })),
      };
    } else if (proto.id === 'kapalbhati') {
      finalProto = {
        ...proto,
        steps: proto.steps.map((s) =>
          s.phase === 'kapalbhati-stroke' ? { ...s, durationSec: kapalbhatiStrokes } : s
        ),
      };
    }
    initiateSession({
      kind: 'pranayama',
      protocol: finalProto,
      rounds: finalProto.defaultRounds,
    });
  };

  const handleRecordBreathHold = (seconds: number) => {
    const next = recordSession({
      id: `hold-${Date.now()}`,
      dateISO: new Date().toISOString(),
      title: 'CO2 Tolerance Breath-Hold Test',
      category: 'breath-hold',
      durationSeconds: Math.round(seconds),
      breathHoldSeconds: seconds,
    });
    setAnalytics(next);
  };

  const streakDays = calculateStreakDays(analytics.sessions);
  const totalMinutes = Math.round(analytics.totalMindfulSeconds / 60);

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 relative overflow-x-hidden">
      {/* Subtle Ambient Sanctuary Glows */}
      <div className="pointer-events-none fixed -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-teal-500/10 blur-[140px]" />
      <div className="pointer-events-none fixed top-1/3 -right-40 w-[460px] h-[460px] rounded-full bg-amber-500/8 blur-[140px]" />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#060913]/80 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-400/25 to-amber-400/20 border border-teal-400/40 flex items-center justify-center shadow-[0_0_20px_rgba(45,212,191,0.2)]">
              <Sparkles className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-semibold tracking-wide text-white leading-tight">
                PRANA SANCTUARY
              </h1>
              <p className="text-[11px] uppercase tracking-widest text-slate-400">
                Pranayama • Reiki • Deep Meditation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-300">
              <span className="flex items-center gap-1 text-amber-300">
                <Flame className="w-3.5 h-3.5" /> {streakDays}d streak
              </span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1 text-teal-300">
                <Clock className="w-3.5 h-3.5" /> {totalMinutes}m mindful
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setAudioSettings((prev) => ({ ...prev, masterMuted: !prev.masterMuted }))
              }
              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white transition"
              title="Toggle Mute (M)"
            >
              {audioSettings.masterMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-teal-300" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 text-xs font-medium text-slate-200 flex items-center gap-2 transition"
            >
              <Sliders className="w-4 h-4 text-teal-400" />
              <span className="hidden sm:inline">Sound & Voice</span>
              {voiceSettings.enabled && <Mic className="w-3.5 h-3.5 text-amber-300" />}
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <nav className="max-w-7xl mx-auto px-3 sm:px-6 flex gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
          {(
            [
              { id: 'pranayama', label: 'Pranayama', icon: Wind },
              { id: 'reiki', label: 'Reiki Healing', icon: Sparkles },
              { id: 'meditation', label: 'Meditation & CO2', icon: Moon },
              { id: 'routines', label: 'Routine Builder', icon: Layers },
              { id: 'analytics', label: 'Prana Analytics', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap transition border ${
                  active
                    ? 'bg-teal-400/15 border-teal-400/45 text-teal-200 shadow-[0_0_18px_rgba(45,212,191,0.12)]'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'pranayama' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {PRANAYAMA_PROTOCOLS.map((proto) => (
                <div
                  key={proto.id}
                  className="glass-panel rounded-3xl p-6 flex flex-col justify-between border border-slate-800/80 hover:border-teal-400/35 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: proto.accentColor,
                          boxShadow: `0 0 12px ${proto.accentColor}`,
                        }}
                      />
                      <span className="text-[11px] uppercase tracking-widest text-slate-400">
                        {proto.defaultRounds} Rounds
                      </span>
                    </div>

                    <h3 className="mt-3 text-xl font-semibold text-white">{proto.name}</h3>
                    <p className="text-xs text-teal-300/90 mt-0.5">{proto.sanskritName}</p>
                    <p className="mt-3 text-sm text-slate-400 leading-relaxed">{proto.description}</p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {proto.benefits.map((b) => (
                        <span
                          key={b}
                          className="px-2.5 py-0.5 rounded-full text-[11px] bg-slate-900/80 border border-slate-800 text-slate-300"
                        >
                          {b}
                        </span>
                      ))}
                    </div>

                    {/* Inline Customizers for Box Breathing & Kapalbhati */}
                    {proto.customizable === 'box' && (
                      <div className="mt-4 p-3 rounded-2xl bg-slate-900/70 border border-slate-800">
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-slate-300">Box Ratio Duration</span>
                          <span className="text-teal-300 font-semibold">{boxSeconds}s each</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={12}
                          step={1}
                          value={boxSeconds}
                          onChange={(e) => setBoxSeconds(parseInt(e.target.value, 10))}
                          className="w-full"
                        />
                      </div>
                    )}

                    {proto.customizable === 'kapalbhati' && (
                      <div className="mt-4 p-3 rounded-2xl bg-slate-900/70 border border-slate-800">
                        <div className="text-xs text-slate-300 mb-2">Strokes Per Round</div>
                        <div className="flex gap-2">
                          {([30, 50, 100] as const).map((cnt) => (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() => setKapalbhatiStrokes(cnt)}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition ${
                                kapalbhatiStrokes === cnt
                                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                              }`}
                            >
                              {cnt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => launchPranayama(proto)}
                    className="mt-6 w-full py-3 rounded-2xl bg-teal-400/15 hover:bg-teal-400 hover:text-slate-950 border border-teal-400/40 text-teal-200 font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Begin Practice
                  </button>
                </div>
              ))}

              {/* Custom Ratio Builder Card */}
              <div className="glass-panel rounded-3xl p-6 flex flex-col justify-between border border-amber-400/25">
                <div>
                  <span className="text-[11px] uppercase tracking-widest text-amber-300 font-semibold">
                    Custom Ratio Builder
                  </span>
                  <h3 className="mt-2 text-xl font-semibold text-white">Personalized Pranayama</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Tailor your exact inhale, retention, exhalation, and pause durations.
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {(
                      [
                        { key: 'inhale', label: 'Inhale (s)' },
                        { key: 'holdIn', label: 'Hold In (s)' },
                        { key: 'exhale', label: 'Exhale (s)' },
                        { key: 'holdOut', label: 'Pause (s)' },
                      ] as const
                    ).map((f) => (
                      <div key={f.key} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                        <label className="block text-[11px] text-slate-400 mb-1">{f.label}</label>
                        <input
                          type="number"
                          min={f.key === 'inhale' || f.key === 'exhale' ? 2 : 0}
                          max={30}
                          value={customRatio[f.key]}
                          onChange={(e) =>
                            setCustomRatio((prev) => ({
                              ...prev,
                              [f.key]: Math.max(0, parseInt(e.target.value, 10) || 0),
                            }))
                          }
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-sm text-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <span className="text-xs text-slate-300">Rounds</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={customRatio.rounds}
                      onChange={(e) =>
                        setCustomRatio((prev) => ({
                          ...prev,
                          rounds: Math.max(1, parseInt(e.target.value, 10) || 1),
                        }))
                      }
                      className="w-20 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-sm text-white text-center"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const customProto = buildCustomProtocol(
                      'Custom Breath Ratio',
                      customRatio.inhale,
                      customRatio.holdIn,
                      customRatio.exhale,
                      customRatio.holdOut,
                      customRatio.rounds
                    );
                    initiateSession({
                      kind: 'pranayama',
                      protocol: customProto,
                      rounds: customRatio.rounds,
                    });
                  }}
                  className="mt-6 w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start {customRatio.inhale}-{customRatio.holdIn}-{customRatio.exhale}-{customRatio.holdOut}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reiki' && (
          <div className="space-y-8">
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800/80 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                  <h2 className="text-2xl font-semibold text-white">Reiki Self-Healing & Energy Timer</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Guided 7-Chakra hand positions with Tibetan singing bowl chimes every 3 minutes
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
                    {([15, 30, 60] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setReikiDuration(mins)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                          reikiDuration === mins
                            ? 'bg-teal-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {mins} Min
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-800">
                    <input
                      type="checkbox"
                      checked={reikiAffirmations}
                      onChange={(e) => setReikiAffirmations(e.target.checked)}
                      className="w-4 h-4 accent-teal-400"
                    />
                    Spoken Affirmations
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      initiateSession({
                        kind: 'reiki',
                        title: `${reikiDuration}-Minute Reiki Chakra Healing`,
                        durationMinutes: reikiDuration,
                        chimeIntervalMinutes: 3,
                        spokenAffirmations: reikiAffirmations,
                      })
                    }
                    className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-semibold text-sm flex items-center gap-2 shadow-[0_0_24px_rgba(45,212,191,0.3)] transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Begin Reiki Session
                  </button>
                </div>
              </div>

              <ChakraBodyMap
                activeChakraId={previewChakraId}
                onSelectChakra={(c) => setPreviewChakraId(c.id)}
              />
            </div>
          </div>
        )}

        {activeTab === 'meditation' && (
          <div className="space-y-8">
            {/* Silent / Ambient Meditation Timer */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <span className="text-xs uppercase tracking-widest text-violet-300 font-semibold">
                  Deep Meditation Sanctuary
                </span>
                <h2 className="text-2xl font-semibold text-white">Silent & Ambient Meditation Timer</h2>
                <p className="text-sm text-slate-400">
                  Enter pure stillness with gentle Tibetan singing bowl interval bells. Pair with our 4–7 Hz Theta binaural waves or Tanpura drone in Sound & Voice.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <label className="block text-[11px] text-slate-400 mb-1">Duration (min)</label>
                  <select
                    value={meditationMinutes}
                    onChange={(e) => setMeditationMinutes(parseInt(e.target.value, 10))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-sm text-white"
                  >
                    {[5, 10, 15, 20, 30, 45, 60].map((m) => (
                      <option key={m} value={m}>
                        {m} minutes
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <label className="block text-[11px] text-slate-400 mb-1">Interval Bell</label>
                  <select
                    value={meditationBellInterval}
                    onChange={(e) => setMeditationBellInterval(parseInt(e.target.value, 10))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-sm text-white"
                  >
                    {[1, 3, 5, 10, 15].map((m) => (
                      <option key={m} value={m}>
                        Every {m} min
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    initiateSession({
                      kind: 'meditation',
                      title: `${meditationMinutes}-Minute Deep Meditation`,
                      durationMinutes: meditationMinutes,
                      bellIntervalMinutes: meditationBellInterval,
                    })
                  }
                  className="col-span-2 px-6 py-3.5 rounded-2xl bg-violet-400 hover:bg-violet-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Begin Stillness
                </button>
              </div>
            </div>

            {/* CO2 Tolerance & Breath Hold Trainer */}
            <BreathHoldTrainer
              longestHoldSeconds={analytics.longestBreathHoldSeconds}
              onRecordHold={handleRecordBreathHold}
              onStartRecommended={(ratio) => {
                const proto = buildCustomProtocol(
                  'Adaptive CO2 Prescription',
                  ratio.inhale,
                  ratio.holdIn,
                  ratio.exhale,
                  ratio.holdOut,
                  6
                );
                initiateSession({ kind: 'pranayama', protocol: proto, rounds: 6 });
              }}
            />
          </div>
        )}

        {activeTab === 'routines' && (
          <RoutineBuilder
            routines={routines}
            onSaveRoutines={(next) => {
              setRoutines(next);
              saveRoutines(next);
            }}
            onStartRoutine={(routine) => initiateSession({ kind: 'routine', routine })}
          />
        )}

        {activeTab === 'analytics' && <AnalyticsDashboard analytics={analytics} />}
      </main>

      {/* Pre-Session Mood Check-In */}
      {pendingSession && (
        <MoodCheckModal
          mode="before"
          sessionTitle={getSessionTitle(pendingSession)}
          onConfirm={(mood, energy) => {
            setMoodBefore({ mood, energy });
            setActiveSession(pendingSession);
            setPendingSession(null);
          }}
          onSkip={() => {
            setMoodBefore(null);
            setActiveSession(pendingSession);
            setPendingSession(null);
          }}
        />
      )}

      {/* Active Full-Screen Sanctuary Session */}
      {activeSession && (
        <ActiveSessionOverlay
          session={activeSession}
          audioSettings={audioSettings}
          hapticsEnabled={hapticsEnabled}
          onToggleMute={() =>
            setAudioSettings((prev) => ({ ...prev, masterMuted: !prev.masterMuted }))
          }
          onOpenSettings={() => setSettingsOpen(true)}
          onComplete={(summary) => {
            setCompletedSummary(summary);
          }}
          onExit={() => {
            setActiveSession(null);
          }}
        />
      )}

      {/* Post-Session Mood Reflection */}
      {completedSummary && !activeSession && (
        <MoodCheckModal
          mode="after"
          sessionTitle={completedSummary.title}
          onConfirm={(mood, energy) => {
            const next = recordSession({
              id: `sess-${Date.now()}`,
              dateISO: new Date().toISOString(),
              title: completedSummary.title,
              category: completedSummary.category,
              durationSeconds: completedSummary.durationSeconds,
              moodBefore: moodBefore?.mood,
              energyBefore: moodBefore?.energy,
              moodAfter: mood,
              energyAfter: energy,
            });
            setAnalytics(next);
            setCompletedSummary(null);
          }}
          onSkip={() => {
            const next = recordSession({
              id: `sess-${Date.now()}`,
              dateISO: new Date().toISOString(),
              title: completedSummary.title,
              category: completedSummary.category,
              durationSeconds: completedSummary.durationSeconds,
              moodBefore: moodBefore?.mood,
              energyBefore: moodBefore?.energy,
            });
            setAnalytics(next);
            setCompletedSummary(null);
          }}
        />
      )}

      {/* Soundscape & Voice Settings Drawer */}
      <SettingsDrawer
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        audioSettings={audioSettings}
        onChangeAudio={setAudioSettings}
        voiceSettings={voiceSettings}
        onChangeVoice={setVoiceSettings}
        hapticsEnabled={hapticsEnabled}
        onToggleHaptics={setHapticsEnabled}
      />
    </div>
  );
}

export default App;
