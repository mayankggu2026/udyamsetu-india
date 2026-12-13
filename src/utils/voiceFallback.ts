// Pure Voice Input Resilience, Confidence Check, and Voice Activity Detection (VAD) Utilities

export interface SpeechFailureCheck {
  supported: boolean;
  errorCode?: string;
  transcript?: string;
  confidence?: number;
  manualCancel?: boolean;
  /** True when navigator.mediaDevices.getUserMedia already succeeded in this session. */
  micPermissionGranted?: boolean;
  /**
   * False when the server has no AI key, so the recording fallback cannot turn audio
   * into text. Then a transcript the phone already heard must be kept, not thrown away.
   * Left out (undefined) means "assume it works", which keeps older callers unchanged.
   */
  serverTranscriptionAvailable?: boolean;
}

export interface SpeechRetryCheck {
  transcript?: string;
  errorCode?: string;
  /** Milliseconds between starting the recogniser and it ending. */
  elapsedMs: number;
  retriesUsed: number;
  userRequestedStop?: boolean;
  cancelled?: boolean;
}

/**
 * Phones often end the first listening round at once ("no-speech", "aborted",
 * "audio-capture") because the microphone was not ready yet, or the voice that was
 * reading the question aloud had not let go of the audio. One quiet automatic
 * retry fixes this without asking the person to tap again.
 * A person who was simply silent for several seconds is not retried.
 */
export function shouldRetrySpeechRecognition(check: SpeechRetryCheck): boolean {
  if (check.cancelled || check.userRequestedStop) return false;
  if (check.retriesUsed >= 1) return false;
  if (check.transcript && check.transcript.trim().length > 0) return false;
  const code = check.errorCode;
  if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'language-not-supported') {
    return false;
  }
  if (code === 'aborted' || code === 'audio-capture') return true;
  return check.elapsedMs < 3500;
}

/**
 * Determines whether browser SpeechRecognition failed, timed out, returned empty text,
 * or produced low-confidence output and should transparently fall back to MediaRecorder + server transcription.
 */
export function shouldFallbackToMediaRecorder(check: SpeechFailureCheck): boolean {
  if (check.manualCancel) return false;
  if (check.errorCode === 'not-allowed' && !check.micPermissionGranted) return false;
  // No server AI key: the recording fallback cannot work, so never throw away what the
  // phone already heard and never make the person speak twice for nothing.
  if (check.serverTranscriptionAvailable === false) return false;
  if (!check.supported) return true;

  // If the browser heard words, trust them (even when it is unsure). Recording again and
  // waiting for the server made the first question slow. Only retry when nothing was heard.
  const heardSomething = typeof check.transcript === 'string' && check.transcript.trim().length > 0;
  if (heardSomething) return false;

  if (check.errorCode) {
    return true;
  }

  if (typeof check.transcript === 'string') {
    return true;
  }

  return false;
}

/**
 * Computes Root-Mean-Square (RMS) energy of PCM audio samples in [-1, 1].
 */
export function computeAudioRms(samples: Float32Array): number {
  if (!samples || samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    sumSq += s * s;
  }
  return Math.sqrt(sumSq / samples.length);
}

export interface VadTrimResult {
  trimmed: Float32Array;
  hasSpeech: boolean;
  peakRms: number;
  speechRatio: number;
  leadingSamplesTrimmed: number;
  trailingSamplesTrimmed: number;
}

/**
 * Basic frame-level Voice Activity Detection (VAD) that trims leading/trailing
 * silence and rejects stationary low-level background noise or dead silence.
 */
export function trimSilentAudioFrames(
  samples: Float32Array,
  sampleRate = 16000,
  options?: {
    rmsThreshold?: number;
    frameMs?: number;
    paddingFrames?: number;
  }
): VadTrimResult {
  const rmsThreshold = options?.rmsThreshold ?? 0.015;
  const frameMs = options?.frameMs ?? 20;
  const paddingFrames = options?.paddingFrames ?? 2;

  if (!samples || samples.length === 0 || sampleRate <= 0) {
    return {
      trimmed: new Float32Array(0),
      hasSpeech: false,
      peakRms: 0,
      speechRatio: 0,
      leadingSamplesTrimmed: 0,
      trailingSamplesTrimmed: 0,
    };
  }

  const frameSize = Math.max(64, Math.round((sampleRate * frameMs) / 1000));
  const totalFrames = Math.ceil(samples.length / frameSize);
  const frameEnergies: number[] = [];
  let peakRms = 0;
  let activeFrames = 0;
  let firstActive = -1;
  let lastActive = -1;

  for (let f = 0; f < totalFrames; f += 1) {
    const start = f * frameSize;
    const end = Math.min(samples.length, start + frameSize);
    const slice = samples.subarray(start, end);
    const rms = computeAudioRms(slice);
    frameEnergies.push(rms);
    if (rms > peakRms) peakRms = rms;
    if (rms >= rmsThreshold) {
      activeFrames += 1;
      if (firstActive === -1) firstActive = f;
      lastActive = f;
    }
  }

  const speechRatio = totalFrames > 0 ? activeFrames / totalFrames : 0;
  const hasSpeech = activeFrames >= 2 && peakRms >= rmsThreshold;

  if (!hasSpeech || firstActive === -1 || lastActive === -1) {
    return {
      trimmed: new Float32Array(0),
      hasSpeech: false,
      peakRms,
      speechRatio,
      leadingSamplesTrimmed: samples.length,
      trailingSamplesTrimmed: 0,
    };
  }

  const startFrame = Math.max(0, firstActive - paddingFrames);
  const endFrame = Math.min(totalFrames - 1, lastActive + paddingFrames);
  const startSample = startFrame * frameSize;
  const endSample = Math.min(samples.length, (endFrame + 1) * frameSize);

  return {
    trimmed: samples.slice(startSample, endSample),
    hasSpeech: true,
    peakRms,
    speechRatio,
    leadingSamplesTrimmed: startSample,
    trailingSamplesTrimmed: Math.max(0, samples.length - endSample),
  };
}

export function pickSupportedAudioMimeType(
  isTypeSupported?: (mime: string) => boolean
): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  if (typeof isTypeSupported === 'function') {
    for (const mime of candidates) {
      if (isTypeSupported(mime)) return mime;
    }
  }
  return 'audio/webm';
}

/**
 * Removes transcription noise such as "00:00 - 00:01 [SILENCE]", "[inaudible]" or "(music)".
 * Returns an empty string when nothing real was said, so it is never taken as an answer.
 */
export function cleanTranscriptNoise(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/\[[^\]]*\]|\((?:silence|no speech|inaudible|music|noise|laughter|applause)[^)]*\)/gi, ' ')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?\s*(?:-+>?|–|—|to)?\s*(?=\d{1,2}:\d{2}|$|\s)/g, ' ')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?\b/g, ' ')
    .replace(/^[\s\-–—>:,.]+|[\s\-–—>:]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned || !/[\p{L}\p{N}]/u.test(cleaned) || /^(?:silence|no speech|inaudible|none|empty)$/i.test(cleaned)) return '';
  return cleaned;
}

const APP_QUESTION_ECHO_RE = /\b(?:what|which)\s+(?:state|city|place|town)\b|व्हाट\s+स्टेट|कौन\s*सा\s*(?:राज्य|शहर)|कोणत्या\s*(?:राज्यात|शहरात)/i;

/**
 * True when what the browser heard for "your business idea" should not be used:
 * the app's own question heard back, or a low-confidence guess with no business named.
 * `namesBusiness` tells whether the words name a business we know.
 */
export function isBadIdeaHearing(text: string, confidence: number | undefined, namesBusiness: boolean): boolean {
  if (APP_QUESTION_ECHO_RE.test(text)) return true;
  if (typeof confidence === 'number' && confidence > 0 && confidence < 0.6 && !namesBusiness) return true;
  return false;
}
