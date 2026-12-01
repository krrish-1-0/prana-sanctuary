import type { BreathPhaseType } from '../types';

export function triggerPhaseHaptic(phase: BreathPhaseType, enabled = true): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    switch (phase) {
      case 'inhale':
        navigator.vibrate([25, 30, 45]);
        break;
      case 'hold-in':
      case 'hold-out':
        navigator.vibrate(35);
        break;
      case 'exhale':
        navigator.vibrate([50, 35, 25]);
        break;
      case 'kapalbhati-stroke':
        navigator.vibrate(15);
        break;
      case 'reiki-position':
        navigator.vibrate([40, 60, 40]);
        break;
      default:
        navigator.vibrate(25);
        break;
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

export function triggerCompletionHaptic(enabled = true): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate([60, 80, 60, 80, 120]);
  } catch {
    // ignore
  }
}
