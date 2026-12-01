import type { AudioSettings, BinauralPreset, DroneTuning } from '../types';

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private binauralGain: GainNode | null = null;
  private bowlGain: GainNode | null = null;
  private humGain: GainNode | null = null;

  private droneNodes: AudioNode[] = [];
  private binauralNodes: AudioNode[] = [];
  private humNodes: AudioNode[] = [];

  private settings: AudioSettings = {
    masterMuted: false,
    voiceVolume: 0.9,
    bowlVolume: 0.7,
    droneVolume: 0.45,
    binauralVolume: 0.35,
    droneTuning: 'C#',
    binauralPreset: '432hz',
    droneEnabled: false,
    binauralEnabled: false,
  };

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.masterMuted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = this.settings.droneVolume * 0.35;
      this.droneGain.connect(this.masterGain);

      this.binauralGain = this.ctx.createGain();
      this.binauralGain.gain.value = this.settings.binauralVolume * 0.22;
      this.binauralGain.connect(this.masterGain);

      this.bowlGain = this.ctx.createGain();
      this.bowlGain.gain.value = this.settings.bowlVolume * 0.65;
      this.bowlGain.connect(this.masterGain);

      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0;
      this.humGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(next: AudioSettings): void {
    const prev = this.settings;
    this.settings = { ...next };

    if (!this.ctx) {
      // Only create context lazily if user enabled continuous audio
      if (next.droneEnabled || next.binauralEnabled) {
        this.ensureContext();
      } else {
        return;
      }
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(next.masterMuted ? 0 : 1, now, 0.06);
    }
    if (this.droneGain) {
      this.droneGain.gain.setTargetAtTime(next.droneVolume * 0.35, now, 0.08);
    }
    if (this.binauralGain) {
      this.binauralGain.gain.setTargetAtTime(next.binauralVolume * 0.22, now, 0.08);
    }
    if (this.bowlGain) {
      this.bowlGain.gain.setTargetAtTime(next.bowlVolume * 0.65, now, 0.05);
    }

    // Handle drone toggle or tuning change
    if (next.droneEnabled && next.droneTuning !== 'off') {
      if (!prev.droneEnabled || prev.droneTuning !== next.droneTuning || this.droneNodes.length === 0) {
        this.startDrone(next.droneTuning);
      }
    } else {
      this.stopDrone();
    }

    // Handle binaural toggle or preset change
    if (next.binauralEnabled && next.binauralPreset !== 'off') {
      if (!prev.binauralEnabled || prev.binauralPreset !== next.binauralPreset || this.binauralNodes.length === 0) {
        this.startBinaural(next.binauralPreset);
      }
    } else {
      this.stopBinaural();
    }
  }

  public startDrone(tuning: DroneTuning): void {
    this.stopDrone();
    if (tuning === 'off') return;

    const ctx = this.ensureContext();
    if (!this.droneGain) return;

    // C#3 = 138.59 Hz, D3 = 146.83 Hz
    const rootFreq = tuning === 'C#' ? 138.59 : 146.83;
    const now = ctx.currentTime;

    // Warm lowpass filter with slow LFO for tanpura "jawari" shimmer
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.setValueAtTime(1.8, now);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.16, now); // slow breathing sweep
    lfoGain.gain.setValueAtTime(180, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    const droneEnvelope = ctx.createGain();
    droneEnvelope.gain.setValueAtTime(0.0001, now);
    droneEnvelope.gain.exponentialRampToValueAtTime(1, now + 1.8);

    filter.connect(droneEnvelope);
    droneEnvelope.connect(this.droneGain);

    // Sa (low), Sa (root), Pa (fifth), Sa (high), subtle detuned pair
    const partials: Array<{ freq: number; type: OscillatorType; amp: number }> = [
      { freq: rootFreq * 0.5, type: 'sine', amp: 0.45 },
      { freq: rootFreq, type: 'triangle', amp: 0.32 },
      { freq: rootFreq + 0.45, type: 'sine', amp: 0.24 },
      { freq: rootFreq * 1.498, type: 'sine', amp: 0.22 }, // Pure fifth (Pa)
      { freq: rootFreq * 2, type: 'sine', amp: 0.14 },
      { freq: rootFreq * 3, type: 'sine', amp: 0.05 },
    ];

    const created: AudioNode[] = [lfo, lfoGain, filter, droneEnvelope];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.freq, now);
      gain.gain.setValueAtTime(p.amp, now);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      created.push(osc, gain);
    });

    this.droneNodes = created;
  }

  public stopDrone(): void {
    if (this.droneNodes.length === 0) return;
    const nodes = this.droneNodes;
    this.droneNodes = [];
    nodes.forEach((n) => {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore already stopped
      }
    });
  }

  public startBinaural(preset: BinauralPreset): void {
    this.stopBinaural();
    if (preset === 'off') return;

    const ctx = this.ensureContext();
    if (!this.binauralGain) return;

    const now = ctx.currentTime;
    const merger = ctx.createChannelMerger(2);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(1, now + 1.5);

    merger.connect(env);
    env.connect(this.binauralGain);

    let leftFreq = 432;
    let rightFreq = 432;

    if (preset === '432hz') {
      leftFreq = 432;
      rightFreq = 434; // gentle 2Hz delta warmth + 432Hz healing tone
    } else if (preset === '528hz') {
      leftFreq = 528;
      rightFreq = 528;
    } else if (preset === 'theta-4hz') {
      leftFreq = 200;
      rightFreq = 204; // 4 Hz Theta binaural beat
    } else if (preset === 'theta-6hz') {
      leftFreq = 216;
      rightFreq = 222; // 6 Hz Theta binaural beat
    }

    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    const gainL = ctx.createGain();
    const gainR = ctx.createGain();

    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.setValueAtTime(leftFreq, now);
    oscR.frequency.setValueAtTime(rightFreq, now);

    gainL.gain.setValueAtTime(0.5, now);
    gainR.gain.setValueAtTime(0.5, now);

    oscL.connect(gainL);
    oscR.connect(gainR);
    gainL.connect(merger, 0, 0);
    gainR.connect(merger, 0, 1);

    oscL.start(now);
    oscR.start(now);

    const created: AudioNode[] = [oscL, oscR, gainL, gainR, merger, env];

    // Add gentle sub-octave bed for 528Hz so it's soothing rather than piercing
    if (preset === '528hz' || preset === '432hz') {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(leftFreq * 0.5, now);
      subGain.gain.setValueAtTime(0.25, now);
      sub.connect(subGain);
      subGain.connect(env);
      sub.start(now);
      created.push(sub, subGain);
    }

    this.binauralNodes = created;
  }

  public stopBinaural(): void {
    if (this.binauralNodes.length === 0) return;
    const nodes = this.binauralNodes;
    this.binauralNodes = [];
    nodes.forEach((n) => {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore
      }
    });
  }

  /**
   * Realistic synthesized Tibetan Singing Bowl strike
   */
  public playSingingBowl(fundamentalHz = 256, durationSec = 4.6): void {
    if (this.settings.masterMuted || this.settings.bowlVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!this.bowlGain) return;

    const now = ctx.currentTime;
    const partials = [
      { ratio: 1.0, amp: 0.55, decay: durationSec },
      { ratio: 1.003, amp: 0.45, decay: durationSec * 0.95 }, // gentle beating
      { ratio: 2.756, amp: 0.25, decay: durationSec * 0.65 },
      { ratio: 5.404, amp: 0.12, decay: durationSec * 0.42 },
      { ratio: 8.933, amp: 0.05, decay: durationSec * 0.22 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamentalHz * p.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.bowlGain!);

      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    });
  }

  /**
   * Crisp soft percussive pulse for Kapalbhati exhale strokes
   */
  public playStrokeTick(): void {
    if (this.settings.masterMuted || this.settings.bowlVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!this.bowlGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.bowlGain);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  /**
   * Resonant 136.1 Hz Om hum tone for Bhramari exhale
   */
  public startHumTone(): void {
    this.stopHumTone();
    if (this.settings.masterMuted) return;
    const ctx = this.ensureContext();
    if (!this.humGain) return;

    const now = ctx.currentTime;
    this.humGain.gain.cancelScheduledValues(now);
    this.humGain.gain.setValueAtTime(0.0001, now);
    this.humGain.gain.exponentialRampToValueAtTime(Math.max(0.08, this.settings.bowlVolume * 0.25), now + 0.5);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(136.1, now);
    osc2.frequency.setValueAtTime(272.2, now);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.25, now);

    osc1.connect(this.humGain);
    osc2.connect(g2);
    g2.connect(this.humGain);

    osc1.start(now);
    osc2.start(now);
    this.humNodes = [osc1, osc2, g2];
  }

  public stopHumTone(): void {
    if (this.ctx && this.humGain) {
      const now = this.ctx.currentTime;
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    const nodes = this.humNodes;
    this.humNodes = [];
    setTimeout(() => {
      nodes.forEach((n) => {
        try {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            (n as OscillatorNode).stop();
          }
          n.disconnect();
        } catch {
          // ignore
        }
      });
    }, 250);
  }

  public stopAllSessions(): void {
    this.stopHumTone();
  }
}

export const audioEngine = new ProceduralAudioEngine();
