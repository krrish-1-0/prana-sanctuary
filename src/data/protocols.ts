import type { ChakraPosition, PranayamaProtocol } from '../types';

export const SESSION_START_CUE =
  'Sit comfortably, close your eyes, and relax your shoulders. Let us begin.';

export const SESSION_COMPLETE_CUE =
  'Gently bring your awareness back. Take one natural breath, and open your eyes when ready.';

export const PRANAYAMA_PROTOCOLS: PranayamaProtocol[] = [
  {
    id: 'anulom-vilom',
    name: 'Anulom Vilom',
    sanskritName: 'Nadi Shodhana • Alternate Nostril',
    category: 'pranayama',
    description:
      'Balances the left (Ida) and right (Pingala) energy channels, harmonizing the nervous system and quieting mental chatter.',
    benefits: ['Balances hemispheres', 'Reduces anxiety', 'Clears nadis'],
    accentColor: '#2DD4BF',
    defaultRounds: 6,
    steps: [
      {
        id: 'av-1',
        phase: 'inhale',
        label: 'Inhale Left Nostril',
        durationSec: 4,
        voiceCue: 'Close your right nostril, inhale through the left',
        nostril: 'left',
        chime: true,
      },
      {
        id: 'av-2',
        phase: 'hold-in',
        label: 'Hold Both',
        durationSec: 4,
        voiceCue: 'Hold both',
        nostril: 'both',
      },
      {
        id: 'av-3',
        phase: 'exhale',
        label: 'Exhale Right Nostril',
        durationSec: 6,
        voiceCue: 'Release right, exhale completely',
        nostril: 'right',
        chime: true,
      },
      {
        id: 'av-4',
        phase: 'inhale',
        label: 'Inhale Right Nostril',
        durationSec: 4,
        voiceCue: 'Inhale deeply through the right nostril',
        nostril: 'right',
      },
      {
        id: 'av-5',
        phase: 'hold-in',
        label: 'Hold Both',
        durationSec: 4,
        voiceCue: 'Hold gently',
        nostril: 'both',
      },
      {
        id: 'av-6',
        phase: 'exhale',
        label: 'Exhale Left Nostril',
        durationSec: 6,
        voiceCue: 'Release left, exhale slowly',
        nostril: 'left',
        chime: true,
      },
    ],
  },
  {
    id: 'box-breathing',
    name: 'Box Breathing',
    sanskritName: 'Sama Vritti • Equal Ratio',
    category: 'pranayama',
    description:
      'Equal-duration inhale, hold, exhale, and rest phases. Used by yogis and high-performers for instant focus and poise.',
    benefits: ['Sharpens focus', 'Steadies heart rate', 'Builds CO2 tolerance'],
    accentColor: '#38BDF8',
    defaultRounds: 8,
    customizable: 'box',
    steps: [
      {
        id: 'box-1',
        phase: 'inhale',
        label: 'Inhale Deeply',
        durationSec: 4,
        voiceCue: 'Start... Inhale deeply',
        chime: true,
      },
      {
        id: 'box-2',
        phase: 'hold-in',
        label: 'Hold Gently',
        durationSec: 4,
        voiceCue: 'Hold gently',
      },
      {
        id: 'box-3',
        phase: 'exhale',
        label: 'Exhale Slowly',
        durationSec: 4,
        voiceCue: 'Exhale slowly',
        chime: true,
      },
      {
        id: 'box-4',
        phase: 'hold-out',
        label: 'Pause and Rest',
        durationSec: 4,
        voiceCue: 'Pause and rest',
      },
    ],
  },
  {
    id: '4-7-8-relax',
    name: '4-7-8 Deep Relaxation',
    sanskritName: 'Parasympathetic Reset',
    category: 'pranayama',
    description:
      'Extended retention and long exhalation activate the vagus nerve, rapidly shifting the body into deep rest and sleep readiness.',
    benefits: ['Deep sleep aid', 'Vagus nerve reset', 'Calms cortisol'],
    accentColor: '#A78BFA',
    defaultRounds: 6,
    steps: [
      {
        id: '478-1',
        phase: 'inhale',
        label: 'Inhale Quietly',
        durationSec: 4,
        voiceCue: 'Inhale deeply',
        chime: true,
      },
      {
        id: '478-2',
        phase: 'hold-in',
        label: 'Hold Gently',
        durationSec: 7,
        voiceCue: 'Hold gently',
      },
      {
        id: '478-3',
        phase: 'exhale',
        label: 'Exhale Completely',
        durationSec: 8,
        voiceCue: 'Exhale slowly',
        chime: true,
      },
    ],
  },
  {
    id: 'kapalbhati',
    name: 'Kapalbhati',
    sanskritName: 'Skull Shining Breath',
    category: 'pranayama',
    description:
      'Energizing kriya with rhythmic, forceful abdominal exhalations and passive inhalations, followed by a serene retention phase.',
    benefits: ['Awakens energy', 'Clears sinuses', 'Ignites core agni'],
    accentColor: '#EAB308',
    defaultRounds: 3,
    customizable: 'kapalbhati',
    steps: [
      {
        id: 'kb-1',
        phase: 'kapalbhati-stroke',
        label: 'Active Exhale Strokes',
        durationSec: 30, // default 30 strokes at 1/sec
        voiceCue: 'Begin rhythmic exhale strokes. Continue this rhythm',
        chime: true,
      },
      {
        id: 'kb-2',
        phase: 'inhale',
        label: 'Deep Inhale',
        durationSec: 4,
        voiceCue: 'Inhale deeply',
        chime: true,
      },
      {
        id: 'kb-3',
        phase: 'hold-in',
        label: 'Stillness Retention',
        durationSec: 12,
        voiceCue: 'Hold gently and observe the stillness',
      },
      {
        id: 'kb-4',
        phase: 'exhale',
        label: 'Slow Release',
        durationSec: 6,
        voiceCue: 'Exhale slowly',
        chime: true,
      },
    ],
  },
  {
    id: 'bhramari',
    name: 'Bhramari',
    sanskritName: 'Humming Bee Breath',
    category: 'pranayama',
    description:
      'A soothing inhale followed by a resonant humming exhalation that vibrates the cranial nerves and silences anxious thoughts.',
    benefits: ['Boosts nitric oxide', 'Soothes mind', 'Deep vocal resonance'],
    accentColor: '#F472B6',
    defaultRounds: 6,
    steps: [
      {
        id: 'bh-1',
        phase: 'inhale',
        label: 'Inhale Deeply',
        durationSec: 4,
        voiceCue: 'Inhale deeply',
        chime: true,
      },
      {
        id: 'bh-2',
        phase: 'exhale',
        label: 'Hum on Exhale',
        durationSec: 8,
        voiceCue: 'Exhale slowly with a gentle bee hum',
        humTone: true,
      },
      {
        id: 'bh-3',
        phase: 'hold-out',
        label: 'Pause and Feel Resonance',
        durationSec: 2,
        voiceCue: 'Pause and rest',
      },
    ],
  },
];

export const REIKI_CHAKRAS: ChakraPosition[] = [
  {
    id: 'crown',
    name: 'Crown Chakra',
    sanskritName: 'Sahasrara',
    color: '#C084FC',
    handPlacement: 'Rest palms lightly over the top of the head',
    affirmation: 'I am connected to boundless peace, clarity, and universal light.',
    yPercent: 10,
    frequencyHz: 480,
  },
  {
    id: 'third-eye',
    name: 'Third Eye Chakra',
    sanskritName: 'Ajna',
    color: '#818CF8',
    handPlacement: 'Cup palms gently over the forehead and brow',
    affirmation: 'My intuition is clear, calm, and deeply trustworthy.',
    yPercent: 18,
    frequencyHz: 426.7,
  },
  {
    id: 'throat',
    name: 'Throat Chakra',
    sanskritName: 'Vishuddha',
    color: '#38BDF8',
    handPlacement: 'Hover or rest fingertips softly near the base of the throat',
    affirmation: 'I speak my truth with gentleness, wisdom, and ease.',
    yPercent: 28,
    frequencyHz: 384,
  },
  {
    id: 'heart',
    name: 'Heart Chakra',
    sanskritName: 'Anahata',
    color: '#2DD4BF',
    handPlacement: 'Place both palms over the center of the chest',
    affirmation: 'My heart is open to unconditional compassion, healing, and gratitude.',
    yPercent: 40,
    frequencyHz: 341.3,
  },
  {
    id: 'solar-plexus',
    name: 'Solar Plexus Chakra',
    sanskritName: 'Manipura',
    color: '#EAB308',
    handPlacement: 'Rest palms softly just above the navel',
    affirmation: 'I radiate calm confidence, inner strength, and balanced vitality.',
    yPercent: 52,
    frequencyHz: 320,
  },
  {
    id: 'sacral',
    name: 'Sacral Chakra',
    sanskritName: 'Svadhisthana',
    color: '#FB923C',
    handPlacement: 'Place palms over the lower abdomen below the navel',
    affirmation: 'Creative energy and emotional harmony flow freely within me.',
    yPercent: 64,
    frequencyHz: 288,
  },
  {
    id: 'root',
    name: 'Root Chakra',
    sanskritName: 'Muladhara',
    color: '#F87171',
    handPlacement: 'Rest hands gently on the lower hips or thighs',
    affirmation: 'I am grounded, safe, supported, and anchored in the present moment.',
    yPercent: 76,
    frequencyHz: 256,
  },
];

export function buildCustomProtocol(
  name: string,
  inhale: number,
  holdIn: number,
  exhale: number,
  holdOut: number,
  rounds: number
): PranayamaProtocol {
  const steps = [];
  if (inhale > 0) {
    steps.push({
      id: 'c-in',
      phase: 'inhale' as const,
      label: 'Inhale Deeply',
      durationSec: inhale,
      voiceCue: 'Inhale deeply',
      chime: true,
    });
  }
  if (holdIn > 0) {
    steps.push({
      id: 'c-hi',
      phase: 'hold-in' as const,
      label: 'Hold Gently',
      durationSec: holdIn,
      voiceCue: 'Hold gently',
    });
  }
  if (exhale > 0) {
    steps.push({
      id: 'c-ex',
      phase: 'exhale' as const,
      label: 'Exhale Slowly',
      durationSec: exhale,
      voiceCue: 'Exhale slowly',
      chime: true,
    });
  }
  if (holdOut > 0) {
    steps.push({
      id: 'c-ho',
      phase: 'hold-out' as const,
      label: 'Pause and Rest',
      durationSec: holdOut,
      voiceCue: 'Pause and rest',
    });
  }
  return {
    id: 'custom-ratio',
    name: name || `Custom ${inhale}-${holdIn}-${exhale}-${holdOut}`,
    sanskritName: `${inhale}s : ${holdIn}s : ${exhale}s : ${holdOut}s`,
    category: 'pranayama',
    description: 'Your personalized breath ratio.',
    benefits: ['Personalized pacing', 'Adaptive CO2 balance'],
    accentColor: '#2DD4BF',
    defaultRounds: rounds,
    steps,
    customizable: 'custom-ratio',
  };
}

export function getBreathHoldRecommendation(seconds: number): {
  level: string;
  summary: string;
  recommendedRatio: { inhale: number; holdIn: number; exhale: number; holdOut: number };
  suggestedProtocolId: string;
} {
  if (seconds < 20) {
    return {
      level: 'Foundation (Gentle Awakening)',
      summary: 'Your CO2 tolerance is in the early building phase. Gentle, unforced ratios will expand lung comfort without strain.',
      recommendedRatio: { inhale: 4, holdIn: 2, exhale: 6, holdOut: 2 },
      suggestedProtocolId: 'box-breathing',
    };
  }
  if (seconds < 40) {
    return {
      level: 'Balanced Prana (Steady)',
      summary: 'Healthy baseline breath control. Ready for classic 4-4-4-4 Box Breathing and 4-7-8 parasympathetic resets.',
      recommendedRatio: { inhale: 4, holdIn: 7, exhale: 8, holdOut: 0 },
      suggestedProtocolId: '4-7-8-relax',
    };
  }
  if (seconds < 65) {
    return {
      level: 'Deep Resonance (Advanced)',
      summary: 'Strong vagal tone and CO2 tolerance. Ideal for extended 6-6-6-6 Sama Vritti and deep Anulom Vilom retention.',
      recommendedRatio: { inhale: 6, holdIn: 6, exhale: 8, holdOut: 4 },
      suggestedProtocolId: 'anulom-vilom',
    };
  }
  return {
    level: 'Yogi Mastery (Kumbhaka)',
    summary: 'Exceptional breath retention capacity. Explore 8-8-8-8 Box Breathing or extended Kapalbhati with deep stillness holds.',
    recommendedRatio: { inhale: 8, holdIn: 8, exhale: 12, holdOut: 4 },
    suggestedProtocolId: 'kapalbhati',
  };
}
