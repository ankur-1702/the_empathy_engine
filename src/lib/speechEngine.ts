import type { VocalParameters } from "./voiceModulator";

export interface SpeechState {
  isSpeaking: boolean;
  isPaused: boolean;
  progress: number;
}

let currentUtterance: SpeechSynthesisUtterance | null = null;

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis.getVoices();
}

export function speak(
  text: string,
  params: VocalParameters,
  voice: SpeechSynthesisVoice | null,
  onStart?: () => void,
  onEnd?: () => void,
  onBoundary?: (charIndex: number, charLength: number) => void,
  onError?: (error: string) => void
): void {
  stop();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = params.rate;
  utterance.pitch = params.pitch;
  utterance.volume = params.volume;

  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => {
    currentUtterance = null;
    onEnd?.();
  };
  utterance.onboundary = (e) => {
    onBoundary?.(e.charIndex, e.charLength);
  };
  utterance.onerror = (e) => {
    currentUtterance = null;
    onError?.(e.error);
  };

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
}

export function stop(): void {
  window.speechSynthesis.cancel();
  currentUtterance = null;
}

export function pause(): void {
  window.speechSynthesis.pause();
}

export function resume(): void {
  window.speechSynthesis.resume();
}

export function isSpeaking(): boolean {
  return window.speechSynthesis.speaking;
}
