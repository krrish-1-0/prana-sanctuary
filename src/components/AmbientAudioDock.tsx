import React, { useState } from 'react';
import { Bell, ChevronDown, ChevronUp, Sliders, Volume2, VolumeX, Waves } from 'lucide-react';
import type { AudioSettings, BinauralPreset, DroneTuning } from '../types';
import { audioEngine } from '../engines/audioEngine';

interface AmbientAudioDockProps {
  audioSettings: AudioSettings;
  onChangeAudio: (next: AudioSettings) => void;
  onOpenSettings: () => void;
}

const BINAURAL_OPTIONS: Array<{ id: BinauralPreset; label: string }> = [
  { id: '432hz', label: '432 Hz' },
  { id: '528hz', label: '528 Hz' },
  { id: 'theta-4hz', label: '4 Hz Theta' },
  { id: 'theta-6hz', label: '6 Hz Theta' },
];

export const AmbientAudioDock: React.FC<AmbientAudioDockProps> = ({
  audioSettings,
  onChangeAudio,
  onOpenSettings,
}) => {
  const [expanded, setExpanded] = useState(false);

  const activeCount =
    (audioSettings.droneEnabled && audioSettings.droneTuning !== 'off' ? 1 : 0) +
    (audioSettings.binauralEnabled && audioSettings.binauralPreset !== 'off' ? 1 : 0);

  const activeSummary = () => {
    if (audioSettings.masterMuted) return 'Audio muted';
    const parts: string[] = [];
    if (audioSettings.droneEnabled && audioSettings.droneTuning !== 'off') {
      parts.push(`Tanpura ${audioSettings.droneTuning}`);
    }
    if (audioSettings.binauralEnabled && audioSettings.binauralPreset !== 'off') {
      const found = BINAURAL_OPTIONS.find((o) => o.id === audioSettings.binauralPreset);
      if (found) parts.push(found.label);
    }
    return parts.length > 0 ? parts.join(' · ') : 'Silence';
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-2xl pointer-events-none">
      <div className="sanctuary-dock rounded-2xl pointer-events-auto transition-all duration-300">
        {/* Expanded Ambient Controls */}
        {expanded && (
          <div
            className="px-4 pt-4 pb-3 border-b space-y-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[11px] uppercase tracking-[0.16em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                Tanpura Drone
              </span>
              <div className="flex items-center gap-1.5">
                {(['off', 'C#', 'D'] as DroneTuning[]).map((t) => {
                  const selected =
                    t === 'off'
                      ? !audioSettings.droneEnabled || audioSettings.droneTuning === 'off'
                      : audioSettings.droneEnabled && audioSettings.droneTuning === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        audioEngine.unlock();
                        if (t === 'off') {
                          onChangeAudio({ ...audioSettings, droneEnabled: false });
                        } else {
                          onChangeAudio({
                            ...audioSettings,
                            droneEnabled: true,
                            droneTuning: t,
                          });
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors"
                      style={{
                        backgroundColor: selected ? 'var(--sage-soft)' : 'transparent',
                        borderColor: selected ? 'var(--sage-border)' : 'var(--border)',
                        color: selected ? 'var(--sage-ink)' : 'var(--ink-muted)',
                      }}
                    >
                      {t === 'off' ? 'Off' : t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[11px] uppercase tracking-[0.16em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                Healing Tone
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeAudio({ ...audioSettings, binauralEnabled: false })
                  }
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors"
                  style={{
                    backgroundColor: !audioSettings.binauralEnabled
                      ? 'var(--turmeric-soft)'
                      : 'transparent',
                    borderColor: !audioSettings.binauralEnabled
                      ? 'var(--turmeric-border)'
                      : 'var(--border)',
                    color: !audioSettings.binauralEnabled
                      ? 'var(--turmeric-ink)'
                      : 'var(--ink-muted)',
                  }}
                >
                  Off
                </button>
                {BINAURAL_OPTIONS.map((opt) => {
                  const selected =
                    audioSettings.binauralEnabled &&
                    audioSettings.binauralPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        audioEngine.unlock();
                        onChangeAudio({
                          ...audioSettings,
                          binauralEnabled: true,
                          binauralPreset: opt.id,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors"
                      style={{
                        backgroundColor: selected ? 'var(--turmeric-soft)' : 'transparent',
                        borderColor: selected ? 'var(--turmeric-border)' : 'var(--border)',
                        color: selected ? 'var(--turmeric-ink)' : 'var(--ink-muted)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Discreet Compact Bar */}
        <div className="px-3.5 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-2.5 min-w-0 text-left group"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                activeCount > 0 && !audioSettings.masterMuted
                  ? 'animate-calm-breathe'
                  : ''
              }`}
              style={{
                backgroundColor: audioSettings.masterMuted
                  ? 'var(--danger)'
                  : activeCount > 0
                  ? 'var(--sage)'
                  : 'var(--ink-subtle)',
              }}
            />
            <Waves
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--ink-muted)' }}
            />
            <span
              className="text-xs truncate"
              style={{ color: activeCount > 0 ? 'var(--ink)' : 'var(--ink-muted)' }}
            >
              {activeSummary()}
            </span>
            {expanded ? (
              <ChevronDown
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--ink-subtle)' }}
              />
            ) : (
              <ChevronUp
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--ink-subtle)' }}
              />
            )}
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playSingingBowl(256, 4.4);
              }}
              className="p-2 rounded-xl border transition-colors hover:opacity-90"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--turmeric-ink)',
                backgroundColor: 'var(--turmeric-soft)',
              }}
              title="Strike Singing Bowl"
              aria-label="Strike Tibetan Singing Bowl"
            >
              <Bell className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeAudio({
                  ...audioSettings,
                  masterMuted: !audioSettings.masterMuted,
                })
              }
              className="p-2 rounded-xl border transition-colors"
              style={{
                borderColor: audioSettings.masterMuted
                  ? 'var(--danger-border)'
                  : 'var(--border)',
                backgroundColor: audioSettings.masterMuted
                  ? 'var(--danger-soft)'
                  : 'transparent',
                color: audioSettings.masterMuted ? 'var(--danger)' : 'var(--ink-muted)',
              }}
              title="Toggle Mute (M)"
              aria-label="Toggle Mute"
            >
              {audioSettings.masterMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="px-2.5 py-2 rounded-xl border text-[11px] font-medium flex items-center gap-1.5 transition-colors"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--ink-muted)',
                backgroundColor: 'transparent',
              }}
              title="Open Audio & Voice Mixer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mixer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
