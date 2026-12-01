import type { VoiceGenderFilter, VoiceSettings } from '../types';

export interface VoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  genderGuess: 'female' | 'male' | 'neutral';
  score: number;
}

const FEMALE_HINTS = [
  'female', 'aria', 'jenny', 'samantha', 'victoria', 'karen', 'moira', 'tessa',
  'veena', 'neerja', 'sonia', 'libby', 'natasha', 'ava', 'allison', 'susan',
  'zira', 'hazel', 'heera', 'kalpana', 'aditi', 'raveena', 'shimmer', 'nova',
];

const MALE_HINTS = [
  'male', 'daniel', 'ryan', 'rishi', 'prabhat', 'george', 'arthur', 'oliver',
  'david', 'mark', 'guy', 'christopher', 'eric', 'steffan', 'andrew', 'brian',
  'onyx', 'echo', 'fable',
];

function guessGender(name: string): 'female' | 'male' | 'neutral' {
  const lower = name.toLowerCase();
  if (FEMALE_HINTS.some((h) => lower.includes(h))) return 'female';
  if (MALE_HINTS.some((h) => lower.includes(h))) return 'male';
  return 'neutral';
}

function scoreVoice(v: SpeechSynthesisVoice): number {
  const n = v.name.toLowerCase();
  let score = 0;
  if (v.lang.toLowerCase().startsWith('en')) score += 40;
  if (n.includes('natural')) score += 50;
  if (n.includes('neural')) score += 45;
  if (n.includes('online')) score += 30;
  if (n.includes('google')) score += 25;
  if (n.includes('microsoft')) score += 20;
  if (n.includes('samantha') || n.includes('ava') || n.includes('aria') || n.includes('jenny') || n.includes('rishi') || n.includes('daniel')) {
    score += 20;
  }
  if (v.localService) score += 5;
  return score;
}

class SynchronizedVoiceEngine {
  private settings: VoiceSettings = {
    enabled: true,
    provider: 'browser',
    genderFilter: 'all',
    selectedVoiceURI: '',
    rate: 0.82,
    pitch: 0.92,
    elevenLabsApiKey: '',
    elevenLabsVoiceId: '21m00Tcm4TlvDq8ikWAM', // Rachel default
    openAiApiKey: '',
    openAiVoice: 'nova',
  };

  private masterMuted = false;
  private volume = 0.9;
  private voices: VoiceOption[] = [];
  private listeners = new Set<() => void>();
  private currentAudio: HTMLAudioElement | null = null;
  private blobCache = new Map<string, string>();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.refreshVoices();
      });
    }
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public refreshVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const raw = window.speechSynthesis.getVoices();
    const mapped: VoiceOption[] = raw
      .filter((v) => v.lang.toLowerCase().startsWith('en') || v.lang.toLowerCase().startsWith('hi') || v.lang.toLowerCase().startsWith('sa'))
      .map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        genderGuess: guessGender(v.name),
        score: scoreVoice(v),
      }))
      .sort((a, b) => b.score - a.score);

    this.voices = mapped.length > 0 ? mapped : raw.map((v) => ({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      genderGuess: guessGender(v.name),
      score: scoreVoice(v),
    }));

    this.notify();
  }

  public getVoices(genderFilter: VoiceGenderFilter = 'all'): VoiceOption[] {
    if (genderFilter === 'all') return this.voices;
    const filtered = this.voices.filter((v) => v.genderGuess === genderFilter);
    return filtered.length > 0 ? filtered : this.voices;
  }

  public getBestVoice(genderFilter: VoiceGenderFilter, preferredURI?: string): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const raw = window.speechSynthesis.getVoices();
    if (raw.length === 0) return null;

    if (preferredURI) {
      const exact = raw.find((v) => v.voiceURI === preferredURI);
      if (exact) return exact;
    }

    const candidates = this.getVoices(genderFilter);
    if (candidates.length > 0) {
      const top = raw.find((v) => v.voiceURI === candidates[0].voiceURI);
      if (top) return top;
    }
    return raw[0];
  }

  public updateSettings(next: VoiceSettings, volume: number, masterMuted: boolean): void {
    this.settings = { ...next };
    this.volume = volume;
    this.masterMuted = masterMuted;
  }

  public stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }

  public async speak(text: string, force = false): Promise<void> {
    if (!text.trim()) return;
    if (!force && (!this.settings.enabled || this.masterMuted || this.volume <= 0.01)) {
      return;
    }

    // Always cancel prior cue immediately so phase transitions stay synced
    this.stop();

    if (this.settings.provider === 'elevenlabs' && this.settings.elevenLabsApiKey.trim()) {
      const ok = await this.speakElevenLabs(text);
      if (ok) return;
    }

    if (this.settings.provider === 'openai' && this.settings.openAiApiKey.trim()) {
      const ok = await this.speakOpenAI(text);
      if (ok) return;
    }

    this.speakBrowser(text);
  }

  private speakBrowser(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = this.getBestVoice(this.settings.genderFilter, this.settings.selectedVoiceURI);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = this.settings.rate || 0.82;
    utterance.pitch = this.settings.pitch || 0.92;
    utterance.volume = Math.max(0, Math.min(1, this.volume));
    window.speechSynthesis.speak(utterance);
  }

  private async speakElevenLabs(text: string): Promise<boolean> {
    const voiceId = this.settings.elevenLabsVoiceId.trim() || '21m00Tcm4TlvDq8ikWAM';
    const cacheKey = `11:${voiceId}:${text}`;
    try {
      let objectUrl = this.blobCache.get(cacheKey);
      if (!objectUrl) {
        const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': this.settings.elevenLabsApiKey.trim(),
          },
          body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.72, similarity_boost: 0.75 },
          }),
        });
        if (!res.ok) return false;
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        this.blobCache.set(cacheKey, objectUrl);
      }
      await this.playAudioUrl(objectUrl);
      return true;
    } catch {
      return false;
    }
  }

  private async speakOpenAI(text: string): Promise<boolean> {
    const voice = this.settings.openAiVoice || 'nova';
    const cacheKey = `oai:${voice}:${text}`;
    try {
      let objectUrl = this.blobCache.get(cacheKey);
      if (!objectUrl) {
        const res = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.settings.openAiApiKey.trim()}`,
          },
          body: JSON.stringify({
            model: 'tts-1',
            input: text,
            voice,
            speed: 0.88,
          }),
        });
        if (!res.ok) return false;
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        this.blobCache.set(cacheKey, objectUrl);
      }
      await this.playAudioUrl(objectUrl);
      return true;
    } catch {
      return false;
    }
  }

  private playAudioUrl(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, this.volume));
      this.currentAudio = audio;
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error('Audio playback failed'));
      audio.play().catch(reject);
    });
  }
}

export const voiceEngine = new SynchronizedVoiceEngine();
