import type { AnalyticsState, AudioSettings, CustomRoutine, SessionRecord, VoiceSettings } from '../types';

const KEYS = {
  ANALYTICS: 'prana_sanctuary_analytics_v1',
  ROUTINES: 'prana_sanctuary_routines_v1',
  AUDIO: 'prana_sanctuary_audio_v1',
  VOICE: 'prana_sanctuary_voice_v1',
  HAPTICS: 'prana_sanctuary_haptics_v1',
};

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterMuted: false,
  voiceVolume: 0.9,
  bowlVolume: 0.72,
  droneVolume: 0.45,
  binauralVolume: 0.35,
  droneTuning: 'C#',
  binauralPreset: '432hz',
  droneEnabled: false,
  binauralEnabled: false,
};

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  enabled: true,
  provider: 'browser',
  genderFilter: 'all',
  selectedVoiceURI: '',
  rate: 0.82,
  pitch: 0.92,
  elevenLabsApiKey: '',
  elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM',
  openAiApiKey: '',
  openAiVoice: 'nova',
};

const DEFAULT_ROUTINES: CustomRoutine[] = [
  {
    id: 'starter-evening-reset',
    name: 'Evening Nervous System Reset',
    description: 'Anulom Vilom balance → 4-7-8 Deep Sleep Prep → Heart Chakra Reiki',
    createdAt: new Date().toISOString(),
    stages: [
      { id: 'st-1', type: 'pranayama', protocolId: 'anulom-vilom', label: 'Anulom Vilom', durationMinutes: 3 },
      { id: 'st-2', type: 'pranayama', protocolId: '4-7-8-relax', label: '4-7-8 Deep Relaxation', durationMinutes: 4 },
      { id: 'st-3', type: 'reiki', protocolId: 'reiki-15', label: 'Reiki Healing Flow', durationMinutes: 6 },
    ],
  },
];

export function loadAnalytics(): AnalyticsState {
  try {
    const raw = localStorage.getItem(KEYS.ANALYTICS);
    if (raw) {
      return JSON.parse(raw) as AnalyticsState;
    }
  } catch {
    // ignore
  }
  return { totalMindfulSeconds: 0, longestBreathHoldSeconds: 0, sessions: [] };
}

export function saveAnalytics(state: AnalyticsState): void {
  try {
    localStorage.setItem(KEYS.ANALYTICS, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function recordSession(record: SessionRecord): AnalyticsState {
  const current = loadAnalytics();
  const next: AnalyticsState = {
    totalMindfulSeconds: current.totalMindfulSeconds + Math.max(0, record.durationSeconds),
    longestBreathHoldSeconds: Math.max(
      current.longestBreathHoldSeconds,
      record.breathHoldSeconds || 0
    ),
    sessions: [record, ...current.sessions].slice(0, 120),
  };
  saveAnalytics(next);
  return next;
}

export function loadRoutines(): CustomRoutine[] {
  try {
    const raw = localStorage.getItem(KEYS.ROUTINES);
    if (raw) {
      const parsed = JSON.parse(raw) as CustomRoutine[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ROUTINES;
}

export function saveRoutines(routines: CustomRoutine[]): void {
  try {
    localStorage.setItem(KEYS.ROUTINES, JSON.stringify(routines));
  } catch {
    // ignore
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(KEYS.AUDIO);
    if (raw) return { ...DEFAULT_AUDIO_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_AUDIO_SETTINGS;
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(KEYS.AUDIO, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(KEYS.VOICE);
    if (raw) return { ...DEFAULT_VOICE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_VOICE_SETTINGS;
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  try {
    localStorage.setItem(KEYS.VOICE, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadHapticsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(KEYS.HAPTICS);
    if (raw !== null) return raw === 'true';
  } catch {
    // ignore
  }
  return true;
}

export function saveHapticsEnabled(val: boolean): void {
  try {
    localStorage.setItem(KEYS.HAPTICS, String(val));
  } catch {
    // ignore
  }
}

export function calculateStreakDays(sessions: SessionRecord[]): number {
  if (sessions.length === 0) return 0;
  const daySet = new Set(
    sessions.map((s) => {
      const d = new Date(s.dateISO);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  );

  let streak = 0;
  const cursor = new Date();
  // Check today or yesterday as start
  const todayKey = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
  if (!daySet.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (daySet.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getLast7DaysHeatmap(sessions: SessionRecord[]): Array<{
  label: string;
  dateKey: string;
  minutes: number;
}> {
  const result: Array<{ label: string; dateKey: string; minutes: number }> = [];
  const totals = new Map<string, number>();

  sessions.forEach((s) => {
    const d = new Date(s.dateISO);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    totals.set(key, (totals.get(key) || 0) + s.durationSeconds / 60);
  });

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    result.push({
      label: dayNames[d.getDay()],
      dateKey: key,
      minutes: Math.round(totals.get(key) || 0),
    });
  }
  return result;
}
