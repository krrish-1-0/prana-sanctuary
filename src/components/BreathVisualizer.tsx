import React, { useEffect, useRef } from 'react';
import type { BreathPhaseType, NostrilSide } from '../types';

interface BreathVisualizerProps {
  phase: BreathPhaseType;
  phaseLabel: string;
  phaseProgress: number; // 0..1
  remainingSeconds: number;
  accentColor: string;
  isPaused: boolean;
  nostril?: NostrilSide;
  strokeCount?: number;
  totalStrokes?: number;
  subLabel?: string;
}

interface Particle {
  angle: number;
  radiusOffset: number;
  speed: number;
  size: number;
  alpha: number;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export const BreathVisualizer: React.FC<BreathVisualizerProps> = ({
  phase,
  phaseLabel,
  phaseProgress,
  remainingSeconds,
  accentColor,
  isPaused,
  nostril,
  strokeCount,
  totalStrokes,
  subLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    phase,
    phaseProgress,
    accentColor,
    isPaused,
  });

  stateRef.current = { phase, phaseProgress, accentColor, isPaused };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: Particle[] = Array.from({ length: 48 }, (_, i) => ({
      angle: (i / 48) * Math.PI * 2,
      radiusOffset: (Math.random() - 0.5) * 40,
      speed: (Math.random() * 0.4 + 0.15) * (i % 2 === 0 ? 1 : -1),
      size: Math.random() * 2.2 + 1.1,
      alpha: Math.random() * 0.55 + 0.35,
    }));

    let animId = 0;
    let smoothedScale = 0.65;
    let rotation = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = (timeMs: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const baseRadius = Math.min(w, h) * (w < 440 ? 0.3 : 0.24);

      const { phase: curPhase, phaseProgress: p, accentColor: hex, isPaused: paused } = stateRef.current;
      const rgb = hexToRgb(hex || '#2DD4BF');

      // Ease function
      const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

      let targetScale = 0.72;
      if (curPhase === 'inhale') {
        targetScale = 0.56 + 0.54 * easeInOut(p);
      } else if (curPhase === 'hold-in') {
        targetScale = 1.1 + Math.sin(timeMs * 0.005) * 0.025;
      } else if (curPhase === 'exhale') {
        targetScale = 1.1 - 0.54 * easeInOut(p);
      } else if (curPhase === 'hold-out') {
        targetScale = 0.56 + Math.sin(timeMs * 0.004) * 0.015;
      } else if (curPhase === 'kapalbhati-stroke') {
        // Fast rhythmic 1Hz pulse
        const beat = (timeMs % 1000) / 1000;
        targetScale = 0.78 + Math.exp(-beat * 5) * 0.24;
      } else {
        // Meditate / Reiki gentle wave
        targetScale = 0.85 + Math.sin(timeMs * 0.0014) * 0.12;
      }

      smoothedScale += (targetScale - smoothedScale) * 0.14;
      if (!paused) {
        rotation += curPhase === 'hold-in' ? 0.0032 : 0.0016;
      }

      ctx.clearRect(0, 0, w, h);

      const r = baseRadius * smoothedScale;

      // Ambient outer nebula glow
      const outerGrad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.15);
      outerGrad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.28)`);
      outerGrad.addColorStop(0.45, `rgba(45, 212, 191, 0.08)`);
      outerGrad.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.15, 0, Math.PI * 2);
      ctx.fill();

      // Sacred Geometry: 12-petal Flower of Life / Mandala ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      const petals = 12;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        const px = Math.cos(a) * (r * 0.48);
        const py = Math.sin(a) * (r * 0.48);
        ctx.beginPath();
        ctx.arc(px, py, r * 0.52, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${curPhase === 'hold-in' ? 0.34 : 0.2})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Counter-rotating sacred triangle pair (Sri Yantra motif)
      ctx.save();
      ctx.rotate(-rotation * 1.7);
      for (let t = 0; t < 2; t++) {
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const ang = (k / 3) * Math.PI * 2 + (t * Math.PI) / 3;
          const vx = Math.cos(ang) * r * 0.88;
          const vy = Math.sin(ang) * r * 0.88;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(234, 179, 8, ${curPhase === 'hold-in' ? 0.38 : 0.18})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();

      // Core glowing orb
      const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, 0.22)`);
      coreGrad.addColorStop(0.45, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.22)`);
      coreGrad.addColorStop(0.88, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.08)`);
      coreGrad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp outer ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.72)`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Orbiting energy particles (brighter during hold/retention)
      const isHold = curPhase === 'hold-in' || curPhase === 'hold-out';
      particles.forEach((pt) => {
        if (!paused) {
          pt.angle += pt.speed * (isHold ? 0.022 : 0.01);
        }
        const pr = r * 1.06 + pt.radiusOffset * (isHold ? 0.55 : 0.9);
        const x = cx + Math.cos(pt.angle) * pr;
        const y = cy + Math.sin(pt.angle) * pr;
        ctx.beginPath();
        ctx.arc(x, y, pt.size * (isHold ? 1.35 : 1), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${isHold ? '234, 179, 8' : `${rgb.r}, ${rgb.g}, ${rgb.b}`}, ${
          pt.alpha * (isHold ? 1 : 0.65)
        })`;
        ctx.fill();
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[250px] sm:min-h-[360px] flex items-center justify-center select-none">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Center Live Countdown & Phase Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
        {nostril && nostril !== 'none' && (
          <div className="mb-2 flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/75 border border-teal-400/30 text-xs uppercase tracking-widest text-teal-300">
            <span
              className={`w-2 h-2 rounded-full ${
                nostril === 'left' || nostril === 'both' ? 'bg-teal-400 shadow-[0_0_8px_#2dd4bf]' : 'bg-slate-600'
              }`}
            />
            <span>
              {nostril === 'left' ? 'Left Nostril' : nostril === 'right' ? 'Right Nostril' : 'Both Closed'}
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                nostril === 'right' || nostril === 'both' ? 'bg-amber-400 shadow-[0_0_8px_#eab308]' : 'bg-slate-600'
              }`}
            />
          </div>
        )}

        <div className="text-5xl sm:text-6xl font-light tracking-tight text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)] tabular-nums">
          {Math.max(0, Math.ceil(remainingSeconds))}
          <span className="text-xl text-slate-300/80 ml-0.5">s</span>
        </div>

        <div className="mt-2 text-base sm:text-lg font-medium tracking-wide text-teal-200 drop-shadow">
          {phaseLabel}
        </div>

        {typeof strokeCount === 'number' && typeof totalStrokes === 'number' && (
          <div className="mt-1.5 text-xs uppercase tracking-widest text-amber-300/90">
            Stroke {strokeCount} / {totalStrokes}
          </div>
        )}

        {subLabel && (
          <div className="mt-1 text-xs text-slate-300/75 tracking-wider uppercase">{subLabel}</div>
        )}
      </div>
    </div>
  );
};
