export type PracticeCategory = 'pranayama' | 'reiki' | 'meditation' | 'breath-hold' | 'routine';

export type BreathPhaseType =
  | 'inhale'
  | 'hold-in'
  | 'exhale'
  | 'hold-out'
  | 'kapalbhati-stroke'
  | 'reiki-position'
  | 'meditate';

export type NostrilSide = 'left' | 'right' | 'both' | 'none';

export interface BreathStep {
  id: string;
  phase: BreathPhaseType;
  label: string;
  durationSec: number;
  voiceCue: string;
  nostril?: NostrilSide;
  chime?: boolean;
  humTone?: boolean;
}

export interface PranayamaProtocol {
  id: string;
  name: string;
  sanskritName?: string;
  category: 'pranayama';
  description: string;
  benefits: string[];
  accentColor: string;
  defaultRounds: number;
  steps: BreathStep[];
  customizable?: 'box' | 'kapalbhati' | 'custom-ratio';
}

export interface ChakraPosition {
  id: string;
  name: string;
  sanskritName: string;
  color: string;
  handPlacement: string;
  affirmation: string;
  /** Normalized coordinates on the body SVG (0-100) */
  yPercent: number;
  frequencyHz: number;
}

export interface ReikiSessionConfig {
  id: string;
  name: string;
  durationMinutes: 15 | 30 | 60;
  chimeIntervalMinutes: number;
  spokenAffirmations: boolean;
}

export interface RoutineStage {
  id: string;
  type: 'pranayama' | 'reiki' | 'meditation';
  protocolId: string;
  label: string;
  durationMinutes: number;
  /** Optional custom ratio override */
  customRatio?: {
    inhale: number;
    holdIn: number;
    exhale: number;
    holdOut: number;
  };
}

export interface CustomRoutine {
  id: string;
  name: string;
  description: string;
  stages: RoutineStage[];
  createdAt: string;
}

export type DroneTuning = 'C#' | 'D' | 'off';
export type BinauralPreset = '432hz' | '528hz' | 'theta-4hz' | 'theta-6hz' | 'off';

export interface AudioSettings {
  masterMuted: boolean;
  voiceVolume: number; // 0..1
  bowlVolume: number; // 0..1
  droneVolume: number; // 0..1
  binauralVolume: number; // 0..1
  droneTuning: DroneTuning;
  binauralPreset: BinauralPreset;
  droneEnabled: boolean;
  binauralEnabled: boolean;
}

export type VoiceProvider = 'browser' | 'elevenlabs' | 'openai';
export type VoiceGenderFilter = 'all' | 'female' | 'male';

export interface VoiceSettings {
  enabled: boolean;
  provider: VoiceProvider;
  genderFilter: VoiceGenderFilter;
  selectedVoiceURI: string;
  rate: number; // default 0.82
  pitch: number; // default 0.92
  elevenLabsApiKey: string;
  elevenLabsVoiceId: string;
  openAiApiKey: string;
  openAiVoice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
}

export interface SessionRecord {
  id: string;
  dateISO: string;
  title: string;
  category: PracticeCategory;
  durationSeconds: number;
  moodBefore?: number; // 1..5
  moodAfter?: number; // 1..5
  energyBefore?: number; // 1..5
  energyAfter?: number; // 1..5
  breathHoldSeconds?: number;
}

export interface AnalyticsState {
  totalMindfulSeconds: number;
  longestBreathHoldSeconds: number;
  sessions: SessionRecord[];
}
