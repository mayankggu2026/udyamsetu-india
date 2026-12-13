// Web Speech API + Gemini Cloud TTS Fallback + Resilient MediaRecorder + VAD Utilities

import { LanguageCode } from '../types/msme';
import { toSpokenText } from './spokenText';
import {
  computeAudioRms,
  pickSupportedAudioMimeType,
  shouldFallbackToMediaRecorder,
  shouldRetrySpeechRecognition,
  trimSilentAudioFrames,
  cleanTranscriptNoise,
} from './voiceFallback';

export {
  computeAudioRms,
  pickSupportedAudioMimeType,
  shouldFallbackToMediaRecorder,
  shouldRetrySpeechRecognition,
  trimSilentAudioFrames,
};

// Does the server have an AI key? Without one, the "record and send to AI" fallback
// can never produce text, so the app must rely on the phone's own recogniser.
let serverTranscriptionState: boolean | null = null;
let serverTranscriptionProbe: Promise<boolean> | null = null;

export function refreshServerTranscriptionAvailability(): Promise<boolean> {
  if (serverTranscriptionState !== null) return Promise.resolve(serverTranscriptionState);
  if (typeof fetch !== 'function') return Promise.resolve(false);
  if (!serverTranscriptionProbe) {
    serverTranscriptionProbe = fetch('/api/health', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { aiConfigured?: boolean } | null) => {
        serverTranscriptionState = Boolean(d?.aiConfigured);
        return serverTranscriptionState;
      })
      .catch(() => {
        // Offline or server asleep: do not remember, ask again next time.
        serverTranscriptionProbe = null;
        return false;
      });
  }
  return serverTranscriptionProbe;
}

/** True only once the server has said it has an AI key. Unknown counts as "no". */
export function isServerTranscriptionAvailable(): boolean {
  return serverTranscriptionState === true;
}

/** Test helper: set or clear the remembered server answer. */
export function __setServerTranscriptionForTests(value: boolean | null): void {
  serverTranscriptionState = value;
  serverTranscriptionProbe = value === null ? null : Promise.resolve(value);
}

let activeSpeechToken = 0;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudioElement: HTMLAudioElement | null = null;
let activeAudioAbortController: AbortController | null = null;
let activeSpeechTimers: Array<ReturnType<typeof setTimeout>> = [];

const cloudTtsCache = new Map<string, { audioBase64: string; mimeType: string }>();

function setCloudTtsCache(key: string, val: { audioBase64: string; mimeType: string }): void {
  if (cloudTtsCache.size >= 40) {
    const oldestKey = cloudTtsCache.keys().next().value;
    if (oldestKey) cloudTtsCache.delete(oldestKey);
  }
  cloudTtsCache.set(key, val);
}

// Pre-warm browser voice list asynchronously on load
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
  } catch {
    // ignore
  }
}

function clearSpeechRuntime(): void {
  for (const t of activeSpeechTimers) {
    clearTimeout(t);
  }
  activeSpeechTimers = [];
  activeUtterance = null;
  if (activeAudioAbortController) {
    try {
      activeAudioAbortController.abort();
    } catch {
      // ignore
    }
    activeAudioAbortController = null;
  }
  if (activeAudioElement) {
    try {
      activeAudioElement.onended = null;
      activeAudioElement.onerror = null;
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioElement = null;
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function hasNativeSpeechVoice(speechLang: string): boolean {
  if (!isSpeechSynthesisSupported() || !speechLang) return false;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return true; // Voices load asynchronously on initial paint
  const prefix = speechLang.split('-')[0].toLowerCase();
  return voices.some((v) => v.lang.toLowerCase().startsWith(prefix));
}

/**
 * True when this device has a voice that can read the language aloud, either
 * its own voice or (for Devanagari languages such as Marathi) a Hindi voice.
 * Returns true while the voice list is still loading, to avoid a false alarm.
 */
export function canSpeakLanguageOnDevice(speechLang: string): boolean {
  if (!isSpeechSynthesisSupported() || !speechLang) return false;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return true;
  if (hasNativeSpeechVoice(speechLang)) return true;
  return pickSameScriptFallbackVoice(voices, speechLang) !== null;
}

export function shouldUseCloudTtsFallback(speechLang: string): boolean {
  if (!speechLang) return false;
  if (!isSpeechSynthesisSupported()) return typeof Audio !== 'undefined';
  const voices = window.speechSynthesis.getVoices();
  if (voices && voices.length > 0 && !hasNativeSpeechVoice(speechLang)) {
    return typeof Audio !== 'undefined';
  }
  return false;
}

export async function requestCloudTtsAudio(
  text: string,
  speechLang: string,
  signal?: AbortSignal
): Promise<{ audioBase64: string; mimeType: string } | null> {
  const cleanText = text.replace(/\s+/g, ' ').trim().slice(0, 1200);
  if (!cleanText || typeof fetch !== 'function') return null;

  const cacheKey = `${(speechLang || 'en-IN').toLowerCase()}::${cleanText}`;
  const cached = cloudTtsCache.get(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        speechLang: speechLang || 'en-IN',
      }),
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      unavailable?: boolean;
    };
    if (data?.unavailable || !data?.audioBase64) return null;
    const clip = {
      audioBase64: data.audioBase64,
      mimeType: data.mimeType || 'audio/wav',
    };
    setCloudTtsCache(cacheKey, clip);
    return clip;
  } catch {
    return null;
  }
}

export function stopSpeech(): void {
  activeSpeechToken += 1;
  clearSpeechRuntime();
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/** Languages written in Devanagari, like Hindi. */
const DEVANAGARI_LANG_PREFIXES = ['mr', 'ne', 'sa', 'kok', 'mai', 'doi', 'brx'];

/**
 * When the browser has no voice for a Devanagari language (common for Marathi on
 * Windows), return a Hindi voice, which can read the same script. Otherwise null.
 */
export function pickSameScriptFallbackVoice<T extends { lang: string }>(
  voices: T[],
  speechLang: string
): T | null {
  const prefix = speechLang.split('-')[0].toLowerCase();
  if (!DEVANAGARI_LANG_PREFIXES.includes(prefix)) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === 'hi-in') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ??
    null
  );
}

/** Splits text into short sentence groups (about 240 characters) so cloud speech starts sooner and each request stays quick. */
export function splitSpeechChunks(text: string, max = 240): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?\u0964\u0965])\s+/);
  const pieces: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= max) { pieces.push(sentence); continue; }
    let rest = sentence;
    while (rest.length > max) {
      let cut = Math.max(rest.lastIndexOf(', ', max), rest.lastIndexOf(' ', max));
      if (cut < max / 3) cut = max;
      pieces.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) pieces.push(rest);
  }
  const chunks: string[] = [];
  for (const piece of pieces) {
    const last = chunks[chunks.length - 1];
    if (last && last.length + 1 + piece.length <= max) chunks[chunks.length - 1] = `${last} ${piece}`;
    else chunks.push(piece);
  }
  return chunks;
}

export function speakText(
  text: string,
  speechLang: string,
  onStart?: () => void,
  onEnd?: () => void,
  options?: { preferCloudTts?: boolean }
): void {
  // Read money the way people say it: "₹50.00L" → "50 lakh rupees".
  const rawText = text.trim();
  const cleanText = toSpokenText(rawText, speechLang);
  if (!cleanText) {
    onEnd?.();
    return;
  }

  activeSpeechToken += 1;
  const token = activeSpeechToken;
  clearSpeechRuntime();

  let started = false;
  let ended = false;

  const notifyStart = () => {
    if (token !== activeSpeechToken || started || ended) return;
    started = true;
    onStart?.();
  };

  const finishSpeech = () => {
    if (ended) return;
    ended = true;
    if (token !== activeSpeechToken) return;
    clearSpeechRuntime();
    onEnd?.();
  };

  const speakWithBrowserSynthesis = () => {
    if (!isSpeechSynthesisSupported() || token !== activeSpeechToken || ended) {
      finishSpeech();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume?.();
    } catch {
      // ignore
    }

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = (speechLang || 'en-IN').split('-')[0].toLowerCase();
    const exactVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith((speechLang || 'en-IN').toLowerCase())
    );
    const prefixVoice = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    // Marathi, Nepali, Sanskrit, Konkani etc. share the Devanagari script with Hindi.
    // Most Windows/Chrome machines have no Marathi voice; a Hindi voice reads it
    // understandably, while an English (India) voice cannot read the script at all.
    const sameScriptVoice = pickSameScriptFallbackVoice(voices, speechLang || 'en-IN');
    const indianFallback = voices.find((v) => v.lang.toLowerCase().endsWith('-in'));

    // If the device has no voice for this language and we fall back to another
    // script's voice (e.g. English reading Hindi text), say amounts in that
    // voice's language, so "₹40L" is still heard as "40 lakh rupees".
    const usingForeignFallback = !exactVoice && !prefixVoice && !sameScriptVoice && !!indianFallback;
    const textForVoice = usingForeignFallback ? toSpokenText(rawText, indianFallback!.lang) : cleanText;

    // An English voice cannot read Kannada, Tamil, Telugu and similar scripts: it only mumbles. Stay silent and let
    // the on-screen note ("no voice on this device, shown as text") explain, instead of playing a wrong-language voice.
    if (usingForeignFallback) {
      const nonLatin = (textForVoice.match(/[\u0900-\u0DFF]/g) || []).length;
      if (nonLatin > textForVoice.length * 0.3) {
        finishSpeech();
        return;
      }
    }

    const utterance = new SpeechSynthesisUtterance(textForVoice);
    utterance.lang = speechLang || 'en-IN';
    utterance.rate = 0.96;
    utterance.pitch = 1.0;

    if (exactVoice) utterance.voice = exactVoice;
    else if (prefixVoice) utterance.voice = prefixVoice;
    else if (sameScriptVoice) {
      utterance.voice = sameScriptVoice;
      utterance.lang = sameScriptVoice.lang;
    } else if (indianFallback) utterance.voice = indianFallback;

    activeUtterance = utterance;

    // If browser/iframe blocks audio output without firing onstart/onerror, fail open quickly so mic step never freezes
    const startWatchdog = setTimeout(() => {
      if (token !== activeSpeechToken || ended || started) return;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      finishSpeech();
    }, 1500);
    activeSpeechTimers.push(startWatchdog);

    const maxSpeakMs = Math.min(22000, Math.max(6000, textForVoice.length * 130));
    const completionWatchdog = setTimeout(() => {
      finishSpeech();
    }, maxSpeakMs);
    activeSpeechTimers.push(completionWatchdog);

    utterance.onstart = () => {
      notifyStart();
    };
    utterance.onend = () => {
      finishSpeech();
    };
    utterance.onerror = () => {
      finishSpeech();
    };

    // Brief delay avoids Chromium's cancel() race swallowing the queued utterance
    const speakDelayTimer = setTimeout(() => {
      if (token !== activeSpeechToken || ended) return;
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        finishSpeech();
      }
    }, 45);
    activeSpeechTimers.push(speakDelayTimer);
  };

  // Automatic Gemini Cloud TTS fallback when native browser voice is missing (e.g., Odia, Assamese, Urdu, Nepali, Konkani, or desktop)
  if (options?.preferCloudTts || shouldUseCloudTtsFallback(speechLang)) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activeAudioAbortController = controller;
    notifyStart();

    void (async () => {
      const chunks = splitSpeechChunks(cleanText);
      const requests: Array<Promise<{ audioBase64: string; mimeType: string } | null>> = [];
      const clipAt = (i: number) => {
        if (i >= chunks.length) return Promise.resolve(null);
        if (!requests[i]) requests[i] = requestCloudTtsAudio(chunks[i], speechLang, controller?.signal);
        return requests[i];
      };
      clipAt(0);
      clipAt(1);

      for (let i = 0; i < chunks.length; i++) {
        const clip = await clipAt(i);
        if (token !== activeSpeechToken || ended) return;
        clipAt(i + 1);
        let played = false;
        if (clip && typeof Audio !== 'undefined') {
          played = await new Promise<boolean>((resolve) => {
            try {
              const audio = new Audio(`data:${clip.mimeType};base64,${clip.audioBase64}`);
              activeAudioElement = audio;
              const cloudWatchdog = setTimeout(() => resolve(true), 30000);
              activeSpeechTimers.push(cloudWatchdog);
              audio.onended = () => resolve(true);
              audio.onerror = () => resolve(false);
              audio.play().catch(() => resolve(false));
            } catch {
              resolve(false);
            }
          });
          activeAudioElement = null;
        }
        if (token !== activeSpeechToken || ended) return;
        if (!played) {
          // Only the very first piece may fall back to the device voice; a later failure just stops cleanly.
          if (i === 0 && isSpeechSynthesisSupported()) {
            started = false;
            speakWithBrowserSynthesis();
          } else {
            finishSpeech();
          }
          return;
        }
      }
      finishSpeech();
    })();
    return;
  }

  speakWithBrowserSynthesis();
}

interface SpeechRecognitionAlternativeItem {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultItem extends ArrayLike<SpeechRecognitionAlternativeItem> {
  isFinal?: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<SpeechRecognitionResultItem> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function isBrowserSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function isMediaRecorderSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof window.MediaRecorder !== 'undefined'
  );
}

export function isVoiceInputSupported(): boolean {
  return isBrowserSpeechRecognitionSupported() || isMediaRecorderSupported();
}

export type VoiceInputPhase =
  | 'idle'
  | 'listening-speech'
  | 'recording-fallback'
  | 'transcribing';

export interface VoiceTranscriptMeta {
  via: 'speech-recognition' | 'gemini-media-recorder';
  confidence?: number;
  detectedMix?: string;
}

export interface ResilientVoiceOptions {
  speechLang: string;
  languageCode?: LanguageCode;
  languageName?: string;
  nativeName?: string;
  hintContext?: string;
  /** Duration in ms for MediaRecorder fallback capture (clamped 3000-8000ms). Default 6000ms. */
  fallbackDurationMs?: number;
  /** Force skipping browser SpeechRecognition directly to MediaRecorder fallback (for testing/unsupported QA). */
  preferRecorderFallback?: boolean;
  onTranscript: (transcript: string, meta?: VoiceTranscriptMeta) => void;
  onInterim?: (interimText: string) => void;
  onPhaseChange?: (phase: VoiceInputPhase, detail?: string) => void;
  onAudioLevel?: (rms: number) => void;
  onEnd: () => void;
  onError?: (err: string) => void;
}

export interface VoiceSessionHandle {
  stopAndSubmit: () => void;
  cancel: () => void;
}

function encodeFloat32ToWavBase64(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Audio read error'));
    reader.readAsDataURL(blob);
  });
}

async function prepareAudioForServer(
  blob: Blob,
  defaultMimeType: string,
  observedPeakRms: number
): Promise<{ base64: string; mimeType: string; rmsEnergy: number } | null> {
  const cleanMime = defaultMimeType.split(';')[0].trim() || 'audio/webm';

  if (typeof window !== 'undefined' && (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      try {
        const arrayBuf = await blob.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        const channelData = decoded.getChannelData(0);
        const vad = trimSilentAudioFrames(channelData, decoded.sampleRate, {
          rmsThreshold: 0.0045,
          frameMs: 25,
          paddingFrames: 4,
        });
        if (!vad.hasSpeech) {
          return null;
        }
        // Only send trimmed WAV when it fits cleanly within the fast upload window
        if (vad.trimmed.length > 0 && vad.trimmed.length <= decoded.sampleRate * 9) {
          const wavBase64 = encodeFloat32ToWavBase64(vad.trimmed, decoded.sampleRate);
          return {
            base64: wavBase64,
            mimeType: 'audio/wav',
            rmsEnergy: vad.peakRms,
          };
        }
      } finally {
        ctx.close().catch(() => {});
      }
    } catch {
      // If browser cannot decode compressed WebM/MP4 via decodeAudioData, fall through to raw blob
    }
  }

  // Fallback energy gate when WebAudio decodeAudioData is unavailable
  if (observedPeakRms > 0 && observedPeakRms < 0.003) {
    return null;
  }

  const base64 = await blobToBase64(blob);
  if (!base64 || base64.length < 320) return null;
  return {
    base64,
    mimeType: cleanMime,
    rmsEnergy: Math.max(observedPeakRms, 0.03),
  };
}

export function startResilientVoiceInput(options: ResilientVoiceOptions): VoiceSessionHandle {
  const {
    speechLang,
    languageCode,
    languageName,
    nativeName,
    hintContext,
    fallbackDurationMs = 6000,
    preferRecorderFallback = false,
    onTranscript,
    onInterim,
    onPhaseChange,
    onAudioLevel,
    onEnd,
    onError,
  } = options;

  let disposed = false;
  let cancelled = false;
  let micPermissionGranted = false;
  let recognition: SpeechRecognitionInstance | null = null;
  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  let vadInterval: ReturnType<typeof setInterval> | null = null;
  let autoStopTimer: ReturnType<typeof setTimeout> | null = null;
  let audioCtx: AudioContext | null = null;
  let stopGraceTimer: ReturnType<typeof setTimeout> | null = null;

  const acquireLocalMicrophone = async (): Promise<MediaStream> => {
    if (typeof navigator === 'undefined' || typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      throw new Error('media-devices-unavailable');
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const errName =
        err && typeof err === 'object' && 'name' in err
          ? String((err as { name: string }).name).toLowerCase()
          : '';
      const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
      // Do not re-attempt if permission was denied or no mic hardware exists
      if (
        errName.includes('notallowed') ||
        errName.includes('permission') ||
        errName.includes('security') ||
        errName.includes('notfound') ||
        errMsg.includes('permission') ||
        errMsg.includes('denied')
      ) {
        throw err;
      }
      // Fallback to unconstrained audio for strict mobile/desktop drivers
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }
  };

  const classifyMicError = (err: unknown): string => {
    const errName =
      err && typeof err === 'object' && 'name' in err
        ? String((err as { name: string }).name).toLowerCase()
        : '';
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (
      errName.includes('notallowed') ||
      errName.includes('permissiondenied') ||
      errName.includes('security') ||
      msg.includes('permission') ||
      msg.includes('notallowed') ||
      msg.includes('denied') ||
      msg.includes('dismissed')
    ) {
      return 'not-allowed';
    }
    if (errName.includes('notfound') || errName.includes('devicesnotfound') || msg.includes('not found')) {
      return 'no-microphone';
    }
    return 'Microphone capture unavailable.';
  };

  const cleanupStreams = () => {
    if (stopGraceTimer) {
      clearTimeout(stopGraceTimer);
      stopGraceTimer = null;
    }
    if (vadInterval) {
      clearInterval(vadInterval);
      vadInterval = null;
    }
    if (autoStopTimer) {
      clearTimeout(autoStopTimer);
      autoStopTimer = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      mediaStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

  const finishAll = (errMsg?: string) => {
    if (disposed) return;
    disposed = true;
    cleanupStreams();
    onPhaseChange?.('idle');
    onAudioLevel?.(0);
    if (errMsg && !cancelled) {
      onError?.(errMsg);
    }
    onEnd();
  };

  const launchMediaRecorderFallback = async (reason?: string, preAcquiredStream?: MediaStream) => {
    if (disposed || cancelled) {
      preAcquiredStream?.getTracks().forEach((t) => t.stop());
      return;
    }

    if (!isMediaRecorderSupported()) {
      preAcquiredStream?.getTracks().forEach((t) => t.stop());
      finishAll(
        reason === 'not-allowed'
          ? 'not-allowed'
          : 'Voice input unavailable in this browser. Please type below.'
      );
      return;
    }

    // Recording only helps when the server can turn audio into text. Without an AI key
    // it would make the person speak for 6 seconds and then fail, so say so at once.
    const serverCanTranscribe = await refreshServerTranscriptionAvailability();
    if (disposed || cancelled) {
      preAcquiredStream?.getTracks().forEach((t) => t.stop());
      return;
    }
    if (!serverCanTranscribe) {
      preAcquiredStream?.getTracks().forEach((t) => t.stop());
      finishAll(
        reason === 'not-allowed'
          ? 'not-allowed'
          : 'Voice input unavailable in this browser. Please type below.'
      );
      return;
    }

    onPhaseChange?.(
      'recording-fallback',
      reason ? `Fallback mic recording (${reason}) — Push to Stop when done` : 'Recording audio for AI transcription'
    );

    try {
      mediaStream = preAcquiredStream || (await acquireLocalMicrophone());
      micPermissionGranted = true;

      if (disposed || cancelled) {
        cleanupStreams();
        return;
      }

      const mimeType = pickSupportedAudioMimeType((m) =>
        typeof MediaRecorder.isTypeSupported === 'function' ? MediaRecorder.isTypeSupported(m) : false
      );

      let observedPeakRms = 0;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && mediaStream) {
        try {
          audioCtx = new AudioCtx();
          const src = audioCtx.createMediaStreamSource(mediaStream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 1024;
          src.connect(analyser);
          const timeBuf = new Float32Array(analyser.fftSize);
          vadInterval = setInterval(() => {
            if (!audioCtx || disposed) return;
            analyser.getFloatTimeDomainData(timeBuf);
            const rms = computeAudioRms(timeBuf);
            if (rms > observedPeakRms) observedPeakRms = rms;
            onAudioLevel?.(Math.min(1, rms * 6));
          }, 90);
        } catch {
          // VAD meter unavailable; continue recording cleanly
        }
      }

      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(mediaStream, mimeType ? { mimeType } : undefined);
      mediaRecorder = recorder;

      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          chunks.push(evt.data);
        }
      };

      recorder.onstop = async () => {
        cleanupStreams();
        if (cancelled || disposed) {
          finishAll();
          return;
        }

        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
        if (blob.size < 400) {
          finishAll('no-speech');
          return;
        }

        onPhaseChange?.('transcribing', 'Transcribing audio via Gemini...');
        try {
          const prepared = await prepareAudioForServer(
            blob,
            mimeType || 'audio/webm',
            observedPeakRms
          );
          if (!prepared) {
            finishAll('no-speech');
            return;
          }

          const res = await fetch('/api/ai/transcribe-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: prepared.base64,
              mimeType: prepared.mimeType,
              rmsEnergy: prepared.rmsEnergy,
              speechLang,
              languageCode: languageCode || 'en',
              languageName: languageName || 'English',
              nativeName: nativeName || 'English',
              hintContext: hintContext || '',
            }),
          });

          const data = (await res.json()) as {
            transcript?: string;
            detectedMix?: string;
            error?: string;
          };

          const cleanText = cleanTranscriptNoise(data.transcript || '');
          if (!cleanText) {
            finishAll('no-speech');
            return;
          }

          onTranscript(cleanText, {
            via: 'gemini-media-recorder',
            detectedMix: data.detectedMix,
          });
          finishAll();
        } catch {
          finishAll('Audio transcription failed. Please try again or type below.');
        }
      };

      const boundedDuration = Math.min(8000, Math.max(3000, fallbackDurationMs));
      recorder.start(250);
      autoStopTimer = setTimeout(() => {
        if (recorder.state === 'recording') {
          try {
            recorder.stop();
          } catch {
            // ignore
          }
        }
      }, boundedDuration);
    } catch (err) {
      finishAll(classifyMicError(err));
    }
  };

  if (typeof window === 'undefined') {
    finishAll();
    return { stopAndSubmit: () => {}, cancel: () => {} };
  }

  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  const SpeechRec = !preferRecorderFallback ? (w.SpeechRecognition || w.webkitSpeechRecognition) : undefined;

  let userRequestedStop = false;
  let switchedToFallback = false;
  let recognitionEnded = false;
  let finalTranscript = '';
  let latestInterim = '';
  let bestConfidence = 1;
  let errorCode: string | undefined;
  let recognitionStartedAt = Date.now();
  let recognitionRetries = 0;

  const finalizeRecognition = () => {
    if (recognitionEnded || switchedToFallback || cancelled || disposed) return;
    recognitionEnded = true;
    if (stopGraceTimer) {
      clearTimeout(stopGraceTimer);
      stopGraceTimer = null;
    }

    if (errorCode === 'not-allowed' && !micPermissionGranted) {
      finishAll('not-allowed');
      return;
    }

    // The phone's speech service is switched off (for example iPhone dictation, or a
    // browser inside another app) or cannot do this language: say so, do not pretend
    // the person was too quiet.
    if (
      (errorCode === 'service-not-allowed' || errorCode === 'language-not-supported') &&
      !(finalTranscript || latestInterim).trim()
    ) {
      finishAll('Voice input unavailable in this browser. Please type below.');
      return;
    }

    const combinedTranscript = (finalTranscript || latestInterim).trim();

    if (userRequestedStop) {
      if (combinedTranscript) {
        onTranscript(combinedTranscript, {
          via: 'speech-recognition',
          confidence: bestConfidence,
        });
        finishAll();
      } else {
        finishAll('no-speech');
      }
      return;
    }

    // Phones often end the first round at once because the mic was not ready yet.
    // Try once more, quietly, instead of showing an error.
    if (
      shouldRetrySpeechRecognition({
        transcript: combinedTranscript,
        errorCode,
        elapsedMs: Date.now() - recognitionStartedAt,
        retriesUsed: recognitionRetries,
        userRequestedStop,
        cancelled,
      })
    ) {
      recognitionRetries += 1;
      recognitionEnded = false;
      errorCode = undefined;
      finalTranscript = '';
      latestInterim = '';
      onPhaseChange?.('listening-speech', 'Listening...');
      setTimeout(() => {
        if (disposed || cancelled || userRequestedStop || switchedToFallback) return;
        startBrowserSpeechRecognition();
      }, 350);
      return;
    }

    const needsFallback = shouldFallbackToMediaRecorder({
      supported: true,
      errorCode,
      transcript: combinedTranscript,
      confidence: bestConfidence,
      manualCancel: cancelled,
      micPermissionGranted,
      serverTranscriptionAvailable: isServerTranscriptionAvailable(),
    });

    if (needsFallback) {
      switchedToFallback = true;
      void launchMediaRecorderFallback(errorCode || (combinedTranscript ? 'low-confidence' : 'no-result'));
      return;
    }

    if (combinedTranscript) {
      onTranscript(combinedTranscript, {
        via: 'speech-recognition',
        confidence: bestConfidence,
      });
      finishAll();
    } else {
      finishAll('no-speech');
    }
  };

  const startBrowserSpeechRecognition = () => {
    if (!SpeechRec || disposed || cancelled) {
      if (!disposed && !cancelled) {
        void launchMediaRecorderFallback('browser-unsupported');
      }
      return;
    }

    const rec = new SpeechRec();
    recognition = rec;
    rec.lang = speechLang || 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    recognitionStartedAt = Date.now();

    rec.onresult = (event) => {
      if (recognition !== rec) return; // late event from an earlier round
      let interimAcc = '';
      for (let i = event.resultIndex ?? 0; i < event.results.length; i += 1) {
        const resItem = event.results[i];
        const topAlt = resItem?.[0];
        if (!topAlt?.transcript) continue;
        if (resItem.isFinal) {
          finalTranscript = `${finalTranscript} ${topAlt.transcript}`.trim();
          if (typeof topAlt.confidence === 'number' && topAlt.confidence > 0) {
            bestConfidence = topAlt.confidence;
          }
        } else {
          interimAcc = `${interimAcc} ${topAlt.transcript}`.trim();
        }
      }

      latestInterim = interimAcc.trim();
      const preview = [finalTranscript, latestInterim].filter(Boolean).join(' ').trim();
      if (preview) {
        onInterim?.(preview);
      }
    };

    rec.onerror = (event) => {
      if (recognition !== rec) return;
      errorCode = event.error || 'recognition-error';
    };

    rec.onend = () => {
      if (recognition !== rec) return;
      finalizeRecognition();
    };

    try {
      rec.start();
    } catch {
      switchedToFallback = true;
      void launchMediaRecorderFallback('start-failed');
    }
  };

  // Immediately invoke getUserMedia inside the user's click gesture so the browser's
  // native "Allow Microphone" dialog opens cleanly (and iframe SpeechRecognition errors don't fake permission blocks).
  onPhaseChange?.('listening-speech', 'Opening microphone...');

  const canPromptLocalMic =
    typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function';

  // Find out (once) whether the server has an AI key, so a failed round is handled sensibly.
  void refreshServerTranscriptionAvailability();

  // On a normal page (not inside another page's frame), start the phone's recogniser
  // straight from the tap. Going through a separate microphone check first loses the
  // "user tapped" permission on iPhone, and on Android the mic is often not yet released.
  const insideFrame = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  if (SpeechRec && !insideFrame) {
    startBrowserSpeechRecognition();
  } else if (canPromptLocalMic) {
    void (async () => {
      let probeStream: MediaStream;
      try {
        probeStream = await acquireLocalMicrophone();
      } catch (err) {
        if (!disposed && !cancelled) {
          finishAll(classifyMicError(err));
        }
        return;
      }

      if (disposed || cancelled) {
        probeStream.getTracks().forEach((t) => t.stop());
        return;
      }

      micPermissionGranted = true;

      if (!SpeechRec) {
        switchedToFallback = true;
        void launchMediaRecorderFallback('browser-unsupported', probeStream);
        return;
      }

      // Release hardware lock cleanly before SpeechRecognition opens the mic,
      // then give the phone a moment to let go of it.
      probeStream.getTracks().forEach((t) => t.stop());
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (disposed || cancelled) return;
      startBrowserSpeechRecognition();
    })();
  } else if (SpeechRec) {
    startBrowserSpeechRecognition();
  } else {
    void launchMediaRecorderFallback('browser-unsupported');
  }

  return {
    stopAndSubmit: () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        try {
          mediaRecorder.stop();
        } catch {
          finishAll();
        }
        return;
      }
      userRequestedStop = true;
      if (recognition) {
        try {
          recognition.stop();
          stopGraceTimer = setTimeout(() => {
            finalizeRecognition();
          }, 700);
        } catch {
          finalizeRecognition();
        }
      } else {
        finishAll();
      }
    },
    cancel: () => {
      cancelled = true;
      if (stopGraceTimer) {
        clearTimeout(stopGraceTimer);
        stopGraceTimer = null;
      }
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        try {
          mediaRecorder.stop();
        } catch {
          // ignore
        }
      }
      if (recognition) {
        try {
          recognition.abort ? recognition.abort() : recognition.stop();
        } catch {
          // ignore
        }
      }
      finishAll();
    },
  };
}

/**
 * Backwards-compatible wrapper used across modules — automatically engages
 * interim results + MediaRecorder + Gemini transcription fallback when SpeechRecognition fails.
 */
export function startVoiceRecognition(
  speechLang: string,
  onTranscript: (transcript: string) => void,
  onEnd: () => void,
  onError?: (err: string) => void,
  extra?: Pick<
    ResilientVoiceOptions,
    'languageCode' | 'languageName' | 'nativeName' | 'hintContext' | 'onInterim' | 'onPhaseChange' | 'onAudioLevel'
  >
): () => void {
  const handle = startResilientVoiceInput({
    speechLang,
    ...extra,
    onTranscript: (text) => onTranscript(text),
    onEnd,
    onError,
  });
  return () => handle.stopAndSubmit();
}
