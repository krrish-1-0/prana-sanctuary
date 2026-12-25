import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  X,
  Mic,
  Waves,
  Bell,
  Vibrate,
  KeyRound,
  Play,
} from 'lucide-react';
import type { AudioSettings, BinauralPreset, DroneTuning, VoiceGenderFilter, VoiceSettings } from '../types';
import { voiceEngine } from '../engines/voiceEngine';
import type { VoiceOption } from '../engines/voiceEngine';
import { audioEngine } from '../engines/audioEngine';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  audioSettings: AudioSettings;
  onChangeAudio: (next: AudioSettings) => void;
  voiceSettings: VoiceSettings;
  onChangeVoice: (next: VoiceSettings) => void;
  hapticsEnabled: boolean;
  onToggleHaptics: (val: boolean) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  onClose,
  audioSettings,
  onChangeAudio,
  voiceSettings,
  onChangeVoice,
  hapticsEnabled,
  onToggleHaptics,
}) => {
  const [voices, setVoices] = useState<VoiceOption[]>(() =>
    voiceEngine.getVoices(voiceSettings.genderFilter)
  );

  useEffect(() => {
    const refresh = () => setVoices(voiceEngine.getVoices(voiceSettings.genderFilter));
    refresh();
    return voiceEngine.subscribe(refresh);
  }, [voiceSettings.genderFilter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end backdrop-blur-sm"
      style={{ backgroundColor: 'var(--backdrop-scrim)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-md h-[100dvh] overflow-y-auto border-l p-5 sm:p-7 pb-12 space-y-6"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div
          className="flex items-center justify-between border-b pb-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h2
              className="font-serif-editorial text-2xl font-normal"
              style={{ color: 'var(--ink)' }}
            >
              Audio &amp; Voice
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              Procedural soundscapes &amp; synchronized guidance
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl btn-ghost"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Master Mute & Haptics */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeAudio({ ...audioSettings, masterMuted: !audioSettings.masterMuted })}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors"
            style={{
              backgroundColor: audioSettings.masterMuted ? 'var(--danger-soft)' : 'var(--sage-soft)',
              borderColor: audioSettings.masterMuted ? 'var(--danger-border)' : 'var(--sage-border)',
              color: audioSettings.masterMuted ? 'var(--danger)' : 'var(--sage-ink)',
            }}
          >
            {audioSettings.masterMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {audioSettings.masterMuted ? 'Muted (M)' : 'Audio Active'}
          </button>

          <button
            type="button"
            onClick={() => onToggleHaptics(!hapticsEnabled)}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors"
            style={{
              backgroundColor: hapticsEnabled ? 'var(--turmeric-soft)' : 'var(--surface-inset)',
              borderColor: hapticsEnabled ? 'var(--turmeric-border)' : 'var(--border)',
              color: hapticsEnabled ? 'var(--turmeric-ink)' : 'var(--ink-muted)',
            }}
          >
            <Vibrate className="w-4 h-4" />
            Haptics {hapticsEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {/* Independent Volume Mixer */}
        <section className="space-y-4 rounded-2xl sanctuary-inset p-5">
          <h3
            className="text-[11px] uppercase tracking-[0.16em] font-medium flex items-center gap-2"
            style={{ color: 'var(--ink-muted)' }}
          >
            <Waves className="w-4 h-4" style={{ color: 'var(--sage)' }} />
            Soundscape Mixer
          </h3>

          <SliderRow
            label="Voice Guidance"
            value={audioSettings.voiceVolume}
            onChange={(v) => onChangeAudio({ ...audioSettings, voiceVolume: v })}
          />
          <SliderRow
            label="Tibetan Singing Bowls"
            value={audioSettings.bowlVolume}
            onChange={(v) => onChangeAudio({ ...audioSettings, bowlVolume: v })}
            gold
          />
          <SliderRow
            label="Tanpura / Om Drone"
            value={audioSettings.droneVolume}
            onChange={(v) => onChangeAudio({ ...audioSettings, droneVolume: v })}
          />
          <SliderRow
            label="Solfeggio & Binaural"
            value={audioSettings.binauralVolume}
            onChange={(v) => onChangeAudio({ ...audioSettings, binauralVolume: v })}
          />

          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playSingingBowl(256, 4.2);
            }}
            className="w-full py-2.5 rounded-xl btn-turmeric-soft text-xs font-medium flex items-center justify-center gap-2"
          >
            <Bell className="w-3.5 h-3.5" />
            Strike Tibetan Singing Bowl
          </button>
        </section>

        {/* Tanpura Drone & Binaural Presets */}
        <section className="space-y-4 rounded-2xl sanctuary-inset p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Tanpura / Om Drone
              </div>
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Harmonic Sa-Pa-Sa resonance
              </div>
            </div>
            <input
              type="checkbox"
              checked={audioSettings.droneEnabled}
              onChange={(e) => {
                audioEngine.unlock();
                onChangeAudio({ ...audioSettings, droneEnabled: e.target.checked });
              }}
              className="w-4 h-4 cursor-pointer"
              style={{ accentColor: 'var(--sage)' }}
            />
          </div>
          <div className="flex gap-2">
            {(['C#', 'D'] as DroneTuning[]).map((t) => {
              const active = audioSettings.droneTuning === t && audioSettings.droneEnabled;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    onChangeAudio({ ...audioSettings, droneTuning: t, droneEnabled: true });
                  }}
                  className="flex-1 py-2 rounded-xl text-xs font-medium border transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--sage-soft)' : 'var(--surface)',
                    borderColor: active ? 'var(--sage-border)' : 'var(--border)',
                    color: active ? 'var(--sage-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {t} Tuning ({t === 'C#' ? '138.6 Hz' : '146.8 Hz'})
                </button>
              );
            })}
          </div>

          <div
            className="border-t pt-4 flex items-center justify-between gap-2"
            style={{ borderColor: 'var(--border)' }}
          >
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Solfeggio &amp; Binaural Waves
              </div>
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Headphones recommended for stereo Theta split
              </div>
            </div>
            <input
              type="checkbox"
              checked={audioSettings.binauralEnabled}
              onChange={(e) => {
                audioEngine.unlock();
                onChangeAudio({ ...audioSettings, binauralEnabled: e.target.checked });
              }}
              className="w-4 h-4 cursor-pointer"
              style={{ accentColor: 'var(--sage)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: '432hz', label: '432 Hz Healing' },
                { id: '528hz', label: '528 Hz Miracle' },
                { id: 'theta-4hz', label: '4 Hz Theta Deep' },
                { id: 'theta-6hz', label: '6 Hz Theta Calm' },
              ] as Array<{ id: BinauralPreset; label: string }>
            ).map((p) => {
              const active = audioSettings.binauralPreset === p.id && audioSettings.binauralEnabled;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    onChangeAudio({ ...audioSettings, binauralPreset: p.id, binauralEnabled: true });
                  }}
                  className="py-2 px-2 rounded-xl text-xs font-medium border transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--turmeric-soft)' : 'var(--surface)',
                    borderColor: active ? 'var(--turmeric-border)' : 'var(--border)',
                    color: active ? 'var(--turmeric-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Voice Guidance Engine */}
        <section className="space-y-4 rounded-2xl sanctuary-inset p-5">
          <div className="flex items-center justify-between">
            <h3
              className="text-[11px] uppercase tracking-[0.16em] font-medium flex items-center gap-2"
              style={{ color: 'var(--ink-muted)' }}
            >
              <Mic className="w-4 h-4" style={{ color: 'var(--sage)' }} />
              Voice Guidance
            </h3>
            <label
              className="flex items-center gap-2 text-xs cursor-pointer"
              style={{ color: 'var(--ink)' }}
            >
              <input
                type="checkbox"
                checked={voiceSettings.enabled}
                onChange={(e) => onChangeVoice({ ...voiceSettings, enabled: e.target.checked })}
                className="w-4 h-4"
                style={{ accentColor: 'var(--sage)' }}
              />
              Enabled
            </label>
          </div>

          <div className="flex gap-1.5">
            {(['all', 'female', 'male'] as VoiceGenderFilter[]).map((g) => {
              const active = voiceSettings.genderFilter === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() =>
                    onChangeVoice({ ...voiceSettings, genderFilter: g, selectedVoiceURI: '' })
                  }
                  className="flex-1 py-1.5 rounded-lg text-xs capitalize border transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--sage-soft)' : 'var(--surface)',
                    borderColor: active ? 'var(--sage-border)' : 'var(--border)',
                    color: active ? 'var(--sage-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {g === 'all' ? 'All Voices' : g}
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--ink-muted)' }}>
              Local Neural / Device Voice
            </label>
            <select
              value={voiceSettings.selectedVoiceURI}
              onChange={(e) => onChangeVoice({ ...voiceSettings, selectedVoiceURI: e.target.value })}
              className="w-full rounded-xl sanctuary-input px-3 py-2 text-xs"
            >
              <option value="">Auto-Select Best Natural Voice</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <SliderRow
            label={`Pace (${voiceSettings.rate.toFixed(2)}x)`}
            value={voiceSettings.rate}
            min={0.65}
            max={1.15}
            step={0.01}
            onChange={(v) => onChangeVoice({ ...voiceSettings, rate: v })}
          />
          <SliderRow
            label={`Warmth / Pitch (${voiceSettings.pitch.toFixed(2)})`}
            value={voiceSettings.pitch}
            min={0.75}
            max={1.15}
            step={0.01}
            onChange={(v) => onChangeVoice({ ...voiceSettings, pitch: v })}
          />

          <button
            type="button"
            onClick={() =>
              void voiceEngine.speak(
                'Sit comfortably, close your eyes, and relax your shoulders. Let us begin.',
                true
              )
            }
            className="w-full py-2.5 rounded-xl btn-sage-soft text-xs font-medium flex items-center justify-center gap-2"
          >
            <Play className="w-3.5 h-3.5" />
            Test Synchronized Voice
          </button>

          {/* Optional Pro AI Voice Hook */}
          <div
            className="border-t pt-4 space-y-2.5"
            style={{ borderColor: 'var(--border)' }}
          >
            <div
              className="flex items-center gap-1.5 text-xs font-medium"
              style={{ color: 'var(--turmeric-ink)' }}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Optional Studio AI Voice (ElevenLabs / OpenAI)
            </div>
            <p className="text-[11px] reading-prose" style={{ color: 'var(--ink-subtle)' }}>
              Paste an optional API key to stream studio neural voices. Stored locally in your browser; falls back seamlessly to local speech.
            </p>
            <select
              value={voiceSettings.provider}
              onChange={(e) =>
                onChangeVoice({
                  ...voiceSettings,
                  provider: e.target.value as VoiceSettings['provider'],
                })
              }
              className="w-full rounded-xl sanctuary-input px-3 py-2 text-xs"
            >
              <option value="browser">Local Neural Voice (Zero Setup)</option>
              <option value="elevenlabs">ElevenLabs Studio TTS</option>
              <option value="openai">OpenAI TTS (tts-1)</option>
            </select>

            {voiceSettings.provider === 'elevenlabs' && (
              <div className="space-y-2">
                <input
                  type="password"
                  placeholder="ElevenLabs API Key (xi-api-key)"
                  value={voiceSettings.elevenLabsApiKey}
                  onChange={(e) =>
                    onChangeVoice({ ...voiceSettings, elevenLabsApiKey: e.target.value })
                  }
                  className="w-full rounded-xl sanctuary-input px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Voice ID (default: Rachel)"
                  value={voiceSettings.elevenLabsVoiceId}
                  onChange={(e) =>
                    onChangeVoice({ ...voiceSettings, elevenLabsVoiceId: e.target.value })
                  }
                  className="w-full rounded-xl sanctuary-input px-3 py-2 text-xs"
                />
              </div>
            )}

            {voiceSettings.provider === 'openai' && (
              <div className="space-y-2">
                <input
                  type="password"
                  placeholder="OpenAI API Key (sk-...)"
                  value={voiceSettings.openAiApiKey}
                  onChange={(e) =>
                    onChangeVoice({ ...voiceSettings, openAiApiKey: e.target.value })
                  }
                  className="w-full rounded-xl sanctuary-input px-3 py-2 text-xs"
                />
                <select
                  value={voiceSettings.openAiVoice}
                  onChange={(e) =>
                    onChangeVoice({
                      ...voiceSettings,
                      openAiVoice: e.target.value as VoiceSettings['openAiVoice'],
                    })
                  }
                  className="w-full rounded-xl sanctuary-input px-3 py-2 text-xs"
                >
                  {['nova', 'shimmer', 'alloy', 'echo', 'fable', 'onyx'].map((v) => (
                    <option key={v} value={v}>
                      OpenAI Voice: {v}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

interface SliderRowProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  gold?: boolean;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.02,
  gold = false,
  onChange,
}) => (
  <div>
    <div className="flex justify-between text-xs mb-1.5">
      <span style={{ color: 'var(--ink)' }}>{label}</span>
      <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
        {max <= 1 && min === 0 ? `${Math.round(value * 100)}%` : value.toFixed(2)}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className={`w-full ${gold ? 'gold-slider' : ''}`}
    />
  </div>
);
