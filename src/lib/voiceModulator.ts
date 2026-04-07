import type { EmotionCategory } from "./emotionAnalyzer";

export interface VocalParameters {
  rate: number;
  pitch: number;
  volume: number;
}

export interface EmotionVoiceMapping {
  emotion: EmotionCategory;
  baseRate: number;
  basePitch: number;
  baseVolume: number;
  description: string;
}

const EMOTION_VOICE_MAP: Record<EmotionCategory, EmotionVoiceMapping> = {
  happy: {
    emotion: "happy",
    baseRate: 1.15,
    basePitch: 1.3,
    baseVolume: 0.9,
    description: "Upbeat and energetic with higher pitch and faster pace"
  },
  sad: {
    emotion: "sad",
    baseRate: 0.75,
    basePitch: 0.7,
    baseVolume: 0.6,
    description: "Slow and subdued with lower pitch and softer volume"
  },
  angry: {
    emotion: "angry",
    baseRate: 1.1,
    basePitch: 0.85,
    baseVolume: 1.0,
    description: "Forceful and intense with lower pitch and louder volume"
  },
  fearful: {
    emotion: "fearful",
    baseRate: 1.3,
    basePitch: 1.4,
    baseVolume: 0.7,
    description: "Quick and trembling with higher pitch and quieter delivery"
  },
  surprised: {
    emotion: "surprised",
    baseRate: 1.2,
    basePitch: 1.5,
    baseVolume: 0.95,
    description: "Sudden burst with high pitch and elevated volume"
  },
  inquisitive: {
    emotion: "inquisitive",
    baseRate: 0.95,
    basePitch: 1.15,
    baseVolume: 0.75,
    description: "Thoughtful pace with rising intonation"
  },
  concerned: {
    emotion: "concerned",
    baseRate: 0.85,
    basePitch: 0.95,
    baseVolume: 0.7,
    description: "Careful and measured with gentle tone"
  },
  neutral: {
    emotion: "neutral",
    baseRate: 1.0,
    basePitch: 1.0,
    baseVolume: 0.8,
    description: "Balanced and even-toned standard delivery"
  }
};

export function getVoiceMapping(emotion: EmotionCategory): EmotionVoiceMapping {
  return EMOTION_VOICE_MAP[emotion];
}

export function calculateVocalParameters(
  emotion: EmotionCategory,
  intensity: number
): VocalParameters {
  const mapping = EMOTION_VOICE_MAP[emotion];
  const scaleFactor = 0.5 + intensity * 0.5;

  const rateDeviation = (mapping.baseRate - 1.0) * scaleFactor;
  const pitchDeviation = (mapping.basePitch - 1.0) * scaleFactor;
  const volumeDeviation = (mapping.baseVolume - 0.8) * scaleFactor;

  return {
    rate: Math.max(0.3, Math.min(2.0, 1.0 + rateDeviation)),
    pitch: Math.max(0.1, Math.min(2.0, 1.0 + pitchDeviation)),
    volume: Math.max(0.1, Math.min(1.0, 0.8 + volumeDeviation))
  };
}

export function getAllMappings(): EmotionVoiceMapping[] {
  return Object.values(EMOTION_VOICE_MAP);
}
