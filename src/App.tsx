import { useEffect, useState } from 'react';
import {
  Wind,
  Sparkles,
  Moon,
  Sun,
  Layers,
  BarChart3,
  Sliders,
  Volume2,
  VolumeX,
  Play,
  Flame,
  Clock,
  Mic,
  ArrowLeft,
  Zap,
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
  saveAnalytics,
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
import { ActiveSessionOverlay } from './components/ActiveSessionOverlay';
import type { ActiveSessionDescriptor } from './components/ActiveSessionOverlay';
import { MoodCheckModal } from './components/MoodCheckModal';
import { AmbientAudioDock } from './components/AmbientAudioDock';

type TabId = 'pranayama' | 'reiki' | 'meditation' | 'routines' | 'analytics';
type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'prana_sanctuary_theme_v1';
const QUICKSTART_STORAGE_KEY = 'prana_sanctuary_quickstart_v1';
const HUB_URL = 'https://my-website-profiles.vercel.app';

function loadThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('pranayama');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [skipMoodPrompt, setSkipMoodPrompt] = useState<boolean>(() => {
    try { return localStorage.getItem(QUICKSTART_STORAGE_KEY) === 'true'; } catch { return false; }
  });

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

  // Apply dark/light class to root HTML element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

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

  useEffect(() => {
    try { localStorage.setItem(QUICKSTART_STORAGE_KEY, String(skipMoodPrompt)); } catch {}
  }, [skipMoodPrompt]);

  // Global shortcuts: M mute, 1-5 tabs, Esc close drawer/modal
  useEffect(() => {
    if (activeSession) return;
    const TAB_ORDER: TabId[] = ['pranayama', 'reiki', 'meditation', 'routines', 'analytics'];
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        if (pendingSession) setPendingSession(null);
      } else if (e.key.toLowerCase() === 'm') {
        setAudioSettings((prev) => ({ ...prev, masterMuted: !prev.masterMuted }));
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && ['1', '2', '3', '4', '5'].includes(e.key)) {
        setActiveTab(TAB_ORDER[Number(e.key) - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSession, settingsOpen, pendingSession]);

  const initiateSession = (desc: ActiveSessionDescriptor) => {
    audioEngine.unlock();
    if (skipMoodPrompt) {
      setMoodBefore(null);
      setActiveSession(desc);
      return;
    }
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
        sanskritName: `Sama Vritti · ${boxSeconds}-${boxSeconds}-${boxSeconds}-${boxSeconds}`,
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
    <div
      className="min-h-screen relative overflow-x-hidden sanctuary-grain"
      style={{ backgroundColor: 'var(--canvas)', color: 'var(--ink)' }}
    >
      {/* Top Navigation */}
      <header
        className="sticky top-0 z-30 backdrop-blur-xl border-b"
        style={{
          backgroundColor: 'var(--surface-translucent)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div
              className="w-10 h-10 rounded-full border flex items-center justify-center"
              style={{
                backgroundColor: 'var(--sage-soft)',
                borderColor: 'var(--sage-border)',
              }}
            >
              <span
                className="font-sanskrit text-lg leading-none"
                style={{ color: 'var(--sage-ink)' }}
              >
                ॐ
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1
                  className="font-serif-editorial text-lg sm:text-xl font-normal tracking-wide leading-tight"
                  style={{ color: 'var(--ink)' }}
                >
                  Prana Sanctuary
                </h1>
                <a
                  href={HUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
                  title="Return to Studio Hub"
                >
                  <ArrowLeft className="w-2.5 h-2.5" />
                  Hub
                </a>
              </div>
              <p
                className="font-sanskrit text-[11px] tracking-wide leading-tight mt-0.5"
                style={{ color: 'var(--ink-muted)' }}
              >
                प्राणायाम · रेकी · ध्यान
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div
              className="hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-full border text-xs"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--ink-muted)',
              }}
            >
              <span className="flex items-center gap-1.5" style={{ color: 'var(--turmeric-ink)' }}>
                <Flame className="w-3.5 h-3.5" /> {streakDays}d
              </span>
              <span style={{ color: 'var(--border-strong)' }}>|</span>
              <span className="flex items-center gap-1.5" style={{ color: 'var(--sage-ink)' }}>
                <Clock className="w-3.5 h-3.5" /> {totalMinutes}m
              </span>
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="p-2.5 rounded-xl btn-ghost"
              title={theme === 'dark' ? 'Switch to sage-cream light mode' : 'Switch to forest-espresso night mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" style={{ color: 'var(--turmeric-ink)' }} />
              ) : (
                <Moon className="w-4 h-4" style={{ color: 'var(--sage-ink)' }} />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setAudioSettings((prev) => ({ ...prev, masterMuted: !prev.masterMuted }))
              }
              className="p-2.5 rounded-xl btn-ghost"
              style={{
                color: audioSettings.masterMuted ? 'var(--danger)' : 'var(--sage-ink)',
              }}
              title="Toggle Mute (M)"
              aria-label="Toggle mute"
            >
              {audioSettings.masterMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-3.5 py-2 rounded-xl btn-ghost text-xs font-medium flex items-center gap-2"
            >
              <Sliders className="w-3.5 h-3.5" style={{ color: 'var(--sage)' }} />
              <span className="hidden sm:inline" style={{ color: 'var(--ink)' }}>
                Sound &amp; Voice
              </span>
              {voiceSettings.enabled && (
                <Mic className="w-3.5 h-3.5" style={{ color: 'var(--turmeric)' }} />
              )}
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <nav className="max-w-6xl mx-auto px-3 sm:px-6 flex gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar pb-3">
          {(
            [
              { id: 'pranayama', label: 'Pranayama', icon: Wind },
              { id: 'reiki', label: 'Reiki Healing', icon: Sparkles },
              { id: 'meditation', label: 'Meditation & CO₂', icon: Moon },
              { id: 'routines', label: 'Routines', icon: Layers },
              { id: 'analytics', label: 'Journal', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="px-4 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors border"
                style={{
                  backgroundColor: active ? 'var(--sage-soft)' : 'transparent',
                  borderColor: active ? 'var(--sage-border)' : 'transparent',
                  color: active ? 'var(--sage-ink)' : 'var(--ink-muted)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-28">
        {activeTab === 'pranayama' && (
          <div className="space-y-8">
            {/* Serene Editorial Intro */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="space-y-1.5 max-w-xl">
                <p
                  className="font-sanskrit text-sm"
                  style={{ color: 'var(--turmeric-ink)' }}
                >
                  प्राणस्य इदं वशं सर्वम्
                </p>
                <h2
                  className="font-serif-editorial text-3xl sm:text-4xl font-normal tracking-tight leading-tight"
                  style={{ color: 'var(--ink)' }}
                >
                  Return to steady breath
                </h2>
                <p
                  className="text-sm reading-prose pt-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Choose a classical pranayama rhythm below. Each practice guides Puraka, Kumbhaka, and Rechaka with soft singing bowl chimes and synchronized voice cues.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    const quickProto = buildCustomProtocol('3-Minute Calm Reset', 4, 2, 6, 0, 15);
                    audioEngine.unlock();
                    setMoodBefore(null);
                    setActiveSession({ kind: 'pranayama', protocol: quickProto, rounds: 15 });
                  }}
                  className="px-4 py-2 rounded-full btn-sage text-xs font-medium flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Instant 3-Min Calm
                </button>
                <button
                  type="button"
                  onClick={() => setSkipMoodPrompt((v) => !v)}
                  className="px-3 py-2 rounded-full btn-ghost text-xs font-medium flex items-center gap-1.5"
                  style={skipMoodPrompt ? { borderColor: 'var(--sage-border)', color: 'var(--sage-ink)' } : undefined}
                  aria-pressed={skipMoodPrompt}
                  title="Launch sessions immediately without pre-session mood check-in"
                >
                  {skipMoodPrompt ? 'Quick Start: On' : 'Mood Check: On'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {PRANAYAMA_PROTOCOLS.map((proto) => (
                <article
                  key={proto.id}
                  className="sanctuary-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between hover:border-[var(--sage-border)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: proto.accentColor }}
                      />
                      <span
                        className="text-[11px] uppercase tracking-[0.14em]"
                        style={{ color: 'var(--ink-subtle)' }}
                      >
                        {proto.defaultRounds} rounds
                      </span>
                    </div>

                    <h3
                      className="mt-4 font-serif-editorial text-2xl font-normal leading-snug"
                      style={{ color: 'var(--ink)' }}
                    >
                      {proto.name}
                    </h3>
                    <p
                      className="text-xs mt-1 tracking-wide"
                      style={{ color: 'var(--sage-ink)' }}
                    >
                      {proto.sanskritName}
                    </p>
                    <p
                      className="mt-3.5 text-sm reading-prose"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {proto.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {proto.benefits.map((b) => (
                        <span
                          key={b}
                          className="px-2.5 py-0.5 rounded-full text-[11px] border"
                          style={{
                            backgroundColor: 'var(--surface-inset)',
                            borderColor: 'var(--border)',
                            color: 'var(--ink-muted)',
                          }}
                        >
                          {b}
                        </span>
                      ))}
                    </div>

                    {/* Inline Customizers for Box Breathing & Kapalbhati */}
                    {proto.customizable === 'box' && (
                      <div className="mt-5 p-3.5 rounded-2xl sanctuary-inset">
                        <div className="flex justify-between text-xs mb-2">
                          <span style={{ color: 'var(--ink-muted)' }}>Box Ratio Duration</span>
                          <span
                            className="font-medium tabular-nums"
                            style={{ color: 'var(--sage-ink)' }}
                          >
                            {boxSeconds}s each
                          </span>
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
                      <div className="mt-5 p-3.5 rounded-2xl sanctuary-inset">
                        <div
                          className="text-xs mb-2"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          Strokes Per Round
                        </div>
                        <div className="flex gap-2">
                          {([30, 50, 100] as const).map((cnt) => {
                            const selected = kapalbhatiStrokes === cnt;
                            return (
                              <button
                                key={cnt}
                                type="button"
                                onClick={() => setKapalbhatiStrokes(cnt)}
                                className="flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors tabular-nums"
                                style={{
                                  backgroundColor: selected
                                    ? 'var(--turmeric-soft)'
                                    : 'var(--surface)',
                                  borderColor: selected
                                    ? 'var(--turmeric-border)'
                                    : 'var(--border)',
                                  color: selected
                                    ? 'var(--turmeric-ink)'
                                    : 'var(--ink-muted)',
                                }}
                              >
                                {cnt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => launchPranayama(proto)}
                    className="mt-6 w-full py-3 rounded-2xl btn-sage-soft font-medium text-sm flex items-center justify-center gap-2"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Begin Practice
                  </button>
                </article>
              ))}

              {/* Custom Ratio Builder Card */}
              <article
                className="sanctuary-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between"
                style={{ borderColor: 'var(--turmeric-border)' }}
              >
                <div>
                  <span
                    className="text-[11px] uppercase tracking-[0.16em] font-medium"
                    style={{ color: 'var(--turmeric-ink)' }}
                  >
                    Custom Ratio
                  </span>
                  <h3
                    className="mt-3 font-serif-editorial text-2xl font-normal leading-snug"
                    style={{ color: 'var(--ink)' }}
                  >
                    Personalized Pranayama
                  </h3>
                  <p
                    className="mt-2 text-sm reading-prose"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    Tailor your exact Puraka, Antara Kumbhaka, Rechaka, and Bahya Kumbhaka durations.
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {(
                      [
                        { key: 'inhale', label: 'Puraka · In (s)' },
                        { key: 'holdIn', label: 'Hold In (s)' },
                        { key: 'exhale', label: 'Rechaka · Out (s)' },
                        { key: 'holdOut', label: 'Pause Out (s)' },
                      ] as const
                    ).map((f) => (
                      <div key={f.key} className="p-3 rounded-xl sanctuary-inset">
                        <label
                          className="block text-[11px] mb-1.5"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {f.label}
                        </label>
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
                          className="w-full sanctuary-input rounded-lg px-2.5 py-1.5 text-sm tabular-nums"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between p-3 rounded-xl sanctuary-inset">
                    <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                      Rounds
                    </span>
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
                      className="w-20 sanctuary-input rounded-lg px-2.5 py-1 text-sm text-center tabular-nums"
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
                  className="mt-6 w-full py-3 rounded-2xl btn-turmeric font-medium text-sm flex items-center justify-center gap-2 tabular-nums"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Start {customRatio.inhale}-{customRatio.holdIn}-{customRatio.exhale}-{customRatio.holdOut}
                </button>
              </article>
            </div>
          </div>
        )}

        {activeTab === 'reiki' && (
          <div className="space-y-6">
            <div className="sanctuary-panel rounded-3xl p-6 sm:p-9 space-y-8">
              <div
                className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b pb-6"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="space-y-1.5 max-w-xl">
                  <p
                    className="font-sanskrit text-sm"
                    style={{ color: 'var(--turmeric-ink)' }}
                  >
                    सप्त चक्र ध्यान · Seven Centers
                  </p>
                  <h2
                    className="font-serif-editorial text-3xl font-normal leading-tight"
                    style={{ color: 'var(--ink)' }}
                  >
                    Reiki Self-Healing Sanctuary
                  </h2>
                  <p
                    className="text-sm reading-prose pt-1"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    Guided hand placements through all seven energy centers, paced with Tibetan singing bowl chimes every three minutes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="flex rounded-full p-1 border"
                    style={{
                      backgroundColor: 'var(--surface-inset)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    {([15, 30, 60] as const).map((mins) => {
                      const active = reikiDuration === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setReikiDuration(mins)}
                          className="px-4 py-1.5 rounded-full text-xs font-medium transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--sage)' : 'transparent',
                            color: active ? 'var(--accent-ink)' : 'var(--ink-muted)',
                          }}
                        >
                          {mins} min
                        </button>
                      );
                    })}
                  </div>

                  <label
                    className="flex items-center gap-2 text-xs cursor-pointer px-3.5 py-2 rounded-full border"
                    style={{
                      backgroundColor: 'var(--surface-inset)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={reikiAffirmations}
                      onChange={(e) => setReikiAffirmations(e.target.checked)}
                      className="w-3.5 h-3.5"
                      style={{ accentColor: 'var(--sage)' }}
                    />
                    Affirmations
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
                    className="px-5 py-2.5 rounded-full btn-sage font-medium text-sm flex items-center gap-2"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Begin Session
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
            <div className="sanctuary-panel rounded-3xl p-6 sm:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-2 max-w-xl">
                <p
                  className="font-sanskrit text-sm"
                  style={{ color: 'var(--sage-ink)' }}
                >
                  ध्यान · Deep Stillness
                </p>
                <h2
                  className="font-serif-editorial text-3xl font-normal leading-tight"
                  style={{ color: 'var(--ink)' }}
                >
                  Silent &amp; Ambient Meditation
                </h2>
                <p
                  className="text-sm reading-prose pt-1"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Sit in quiet awareness accompanied by gentle singing bowl interval bells. Layer a warm Tanpura drone or 4–6 Hz Theta tone from the ambient bar below.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 w-full lg:w-auto">
                <div className="p-3 rounded-2xl sanctuary-inset min-w-[130px]">
                  <label
                    className="block text-xs uppercase tracking-[0.16em] mb-1.5"
                    style={{ color: 'var(--ink-subtle)' }}
                  >
                    Duration
                  </label>
                  <select
                    value={meditationMinutes}
                    onChange={(e) => setMeditationMinutes(parseInt(e.target.value, 10))}
                    className="w-full sanctuary-input rounded-lg px-2.5 py-1.5 text-sm"
                  >
                    {[5, 10, 15, 20, 30, 45, 60].map((m) => (
                      <option key={m} value={m}>
                        {m} minutes
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 rounded-2xl sanctuary-inset min-w-[130px]">
                  <label
                    className="block text-xs uppercase tracking-[0.16em] mb-1.5"
                    style={{ color: 'var(--ink-subtle)' }}
                  >
                    Interval Bell
                  </label>
                  <select
                    value={meditationBellInterval}
                    onChange={(e) => setMeditationBellInterval(parseInt(e.target.value, 10))}
                    className="w-full sanctuary-input rounded-lg px-2.5 py-1.5 text-sm"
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
                  className="col-span-2 px-6 py-3.5 rounded-2xl btn-sage font-medium text-sm flex items-center justify-center gap-2"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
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

        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            analytics={analytics}
            onImportAnalytics={(next) => {
              saveAnalytics(next);
              setAnalytics(next);
            }}
            onResetAnalytics={() => {
              const empty = { totalMindfulSeconds: 0, longestBreathHoldSeconds: 0, sessions: [] };
              saveAnalytics(empty);
              setAnalytics(empty);
            }}
          />
        )}
      </main>

      {/* Discreet Calm Ambient Audio Dock */}
      {!activeSession && (
        <AmbientAudioDock
          audioSettings={audioSettings}
          onChangeAudio={setAudioSettings}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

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
