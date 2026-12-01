import React, { useEffect, useState } from 'react';
import {
  Volume2,
  VolumeX,
  X,
  Mic,
  Sparkles,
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div className="w-full sm:max-w-md h-[100dvh] overflow-y-auto glass-panel border-l border-slate-800 p-5 sm:p-6 pb-10 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-400" />
              Sanctuary Audio & Voice
            </h2>
            <p className="text-xs text-slate-400">
              100% live procedural soundscapes & synchronized voice
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900/80 text-slate-300 hover:text-white border border-slate-800"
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
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition ${
              audioSettings.masterMuted
                ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                : 'bg-slate-900/70 border-slate-700/60 text-teal-300'
            }`}
          >
            {audioSettings.masterMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {audioSettings.masterMuted ? 'Muted (M)' : 'Audio Active'}
          </button>

          <button
            type="button"
            onClick={() => onToggleHaptics(!hapticsEnabled)}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition ${
              hapticsEnabled
                ? 'bg-teal-950/40 border-teal-500/40 text-teal-300'
                : 'bg-slate-900/70 border-slate-800 text-slate-400'
            }`}
          >
            <Vibrate className="w-4 h-4" />
            Haptics {hapticsEnabled ? 'On' : 'Off'}
          </button>
        </div>

        {/* Independent Volume Mixer */}
        <section className="space-y-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 p-4">
          <h3 className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-2">
            <Waves className="w-4 h-4 text-teal-400" />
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
            className="w-full py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium flex items-center justify-center gap-2 transition"
          >
            <Bell className="w-3.5 h-3.5" />
            Strike Tibetan Singing Bowl
          </button>
        </section>

        {/* Tanpura Drone & Binaural Presets */}
        <section className="space-y-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">Tanpura / Om Drone</div>
              <div className="text-xs text-slate-400">Harmonic Sa-Pa-Sa resonance</div>
            </div>
            <input
              type="checkbox"
              checked={audioSettings.droneEnabled}
              onChange={(e) => {
                audioEngine.unlock();
                onChangeAudio({ ...audioSettings, droneEnabled: e.target.checked });
              }}
              className="w-4 h-4 accent-teal-400 cursor-pointer"
            />
          </div>
          <div className="flex gap-2">
            {(['C#', 'D'] as DroneTuning[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  onChangeAudio({ ...audioSettings, droneTuning: t, droneEnabled: true });
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition ${
                  audioSettings.droneTuning === t && audioSettings.droneEnabled
                    ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t} Tuning ({t === 'C#' ? '138.6 Hz' : '146.8 Hz'})
              </button>
            ))}
          </div>

          <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">Solfeggio & Binaural Waves</div>
              <div className="text-xs text-slate-400">Use headphones for stereo Theta split</div>
            </div>
            <input
              type="checkbox"
              checked={audioSettings.binauralEnabled}
              onChange={(e) => {
                audioEngine.unlock();
                onChangeAudio({ ...audioSettings, binauralEnabled: e.target.checked });
              }}
              className="w-4 h-4 accent-teal-400 cursor-pointer"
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
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  audioEngine.unlock();
                  onChangeAudio({ ...audioSettings, binauralPreset: p.id, binauralEnabled: true });
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition ${
                  audioSettings.binauralPreset === p.id && audioSettings.binauralEnabled
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>

        {/* Voice Guidance Engine */}
        <section className="space-y-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-2">
              <Mic className="w-4 h-4 text-teal-400" />
              Synchronized Voice Engine
            </h3>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={voiceSettings.enabled}
                onChange={(e) => onChangeVoice({ ...voiceSettings, enabled: e.target.checked })}
                className="w-4 h-4 accent-teal-400"
              />
              Enabled
            </label>
          </div>

          {/* Gender Filter */}
          <div className="flex gap-1.5">
            {(['all', 'female', 'male'] as VoiceGenderFilter[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChangeVoice({ ...voiceSettings, genderFilter: g, selectedVoiceURI: '' })}
                className={`flex-1 py-1.5 rounded-lg text-xs capitalize border transition ${
                  voiceSettings.genderFilter === g
                    ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                {g === 'all' ? 'All Voices' : g}
              </button>
            ))}
          </div>

          {/* Browser Voice Selector */}
          <div>
            <label className="block text-xs text-slate-400 mb-1">Local Neural / Device Voice</label>
            <select
              value={voiceSettings.selectedVoiceURI}
              onChange={(e) => onChangeVoice({ ...voiceSettings, selectedVoiceURI: e.target.value })}
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-teal-400/50"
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
            className="w-full py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-200 text-xs font-medium flex items-center justify-center gap-2 transition"
          >
            <Play className="w-3.5 h-3.5" />
            Test Synchronized Voice
          </button>

          {/* Optional Pro AI Voice Hook */}
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
              <KeyRound className="w-3.5 h-3.5" />
              Optional Pro AI Studio Voice (ElevenLabs / OpenAI)
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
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
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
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
                  onChange={(e) => onChangeVoice({ ...voiceSettings, elevenLabsApiKey: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
                />
                <input
                  type="text"
                  placeholder="Voice ID (default: Rachel)"
                  value={voiceSettings.elevenLabsVoiceId}
                  onChange={(e) => onChangeVoice({ ...voiceSettings, elevenLabsVoiceId: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
                />
              </div>
            )}

            {voiceSettings.provider === 'openai' && (
              <div className="space-y-2">
                <input
                  type="password"
                  placeholder="OpenAI API Key (sk-...)"
                  value={voiceSettings.openAiApiKey}
                  onChange={(e) => onChangeVoice({ ...voiceSettings, openAiApiKey: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
                />
                <select
                  value={voiceSettings.openAiVoice}
                  onChange={(e) =>
                    onChangeVoice({
                      ...voiceSettings,
                      openAiVoice: e.target.value as VoiceSettings['openAiVoice'],
                    })
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200"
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
    <div className="flex justify-between text-xs mb-1">
      <span className="text-slate-300">{label}</span>
      <span className="text-slate-400 tabular-nums">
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
