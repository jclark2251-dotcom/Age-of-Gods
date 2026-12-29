const PREFERRED_VOICE_PATTERNS: RegExp[] = [
  /\bnatural\b/i,
  /\bneural\b/i,
  /\bpremium\b/i,
  /\benhanced\b/i,
  /\bgoogle uk english female\b/i,
  /\bgoogle uk english male\b/i,
  /\bgoogle us english\b/i,
  /\b(ava|andrew|aria|guy|sonia|serena|oliver|samantha|daniel|moira|karen)\b/i,
];

function scoreVoice(voice: SpeechSynthesisVoice): number {
  let score = 0;
  if (/^en[-_](gb|us)/i.test(voice.lang)) score += 40;
  else if (/^en/i.test(voice.lang)) score += 20;
  else return -1;

  for (let i = 0; i < PREFERRED_VOICE_PATTERNS.length; i++) {
    if (PREFERRED_VOICE_PATTERNS[i].test(voice.name)) {
      score += 100 - i * 8;
      break;
    }
  }
  if (!voice.localService) score += 10;
  return score;
}

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const s = scoreVoice(voice);
    if (s > bestScore) {
      best = voice;
      bestScore = s;
    }
  }
  return best;
}

export function speakText(text: string, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickBestEnglishVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-US';
  }
  utterance.rate = 0.98;
  utterance.pitch = 1.0;
  utterance.onend = () => {
    onEnd?.();
  };
  utterance.onerror = () => {
    onEnd?.();
  };
  window.speechSynthesis.speak(utterance);
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}
