import { describe, expect, it } from 'vitest';
import {
  computeAudioRms,
  pickSupportedAudioMimeType,
  shouldFallbackToMediaRecorder,
  cleanTranscriptNoise,
  isBadIdeaHearing,
  shouldRetrySpeechRecognition,
  trimSilentAudioFrames,
} from '../voiceFallback';
import { validateAudioPayloadForTranscription } from '../aiResilience';

describe('shouldFallbackToMediaRecorder — Browser SpeechRecognition Failure Detection', () => {
  it('triggers MediaRecorder fallback when SpeechRecognition is unsupported', () => {
    expect(shouldFallbackToMediaRecorder({ supported: false })).toBe(true);
  });

  it('triggers fallback on network, no-speech, audio-capture, or service errors', () => {
    expect(shouldFallbackToMediaRecorder({ supported: true, errorCode: 'no-speech' })).toBe(true);
    expect(shouldFallbackToMediaRecorder({ supported: true, errorCode: 'network' })).toBe(true);
    expect(shouldFallbackToMediaRecorder({ supported: true, errorCode: 'audio-capture' })).toBe(true);
  });

  it('triggers fallback when the final transcript is empty, but trusts words the browser did hear', () => {
    expect(
      shouldFallbackToMediaRecorder({ supported: true, transcript: '   ', confidence: 0.9 })
    ).toBe(true);
    expect(
      shouldFallbackToMediaRecorder({ supported: true, transcript: 'garbled', confidence: 0.35 })
    ).toBe(false);
    expect(
      shouldFallbackToMediaRecorder({ supported: true, errorCode: 'network', transcript: 'silai ka kaam' })
    ).toBe(false);
  });

  it('does NOT trigger fallback when transcript is confident, user cancelled, or mic permission denied', () => {
    expect(
      shouldFallbackToMediaRecorder({
        supported: true,
        transcript: 'Open subsidy stacker',
        confidence: 0.91,
      })
    ).toBe(false);
    expect(
      shouldFallbackToMediaRecorder({ supported: true, errorCode: 'not-allowed' })
    ).toBe(false);
    expect(
      shouldFallbackToMediaRecorder({
        supported: true,
        errorCode: 'not-allowed',
        micPermissionGranted: true,
      })
    ).toBe(true);
    expect(
      shouldFallbackToMediaRecorder({ supported: true, errorCode: 'aborted', manualCancel: true })
    ).toBe(false);
  });
});

describe('VAD & Audio Silence Trimming', () => {
  const sampleRate = 16000;

  it('rejects pure digital silence', () => {
    const silence = new Float32Array(sampleRate * 1); // 1 second of 0s
    expect(computeAudioRms(silence)).toBe(0);
    const vad = trimSilentAudioFrames(silence, sampleRate);
    expect(vad.hasSpeech).toBe(false);
    expect(vad.trimmed.length).toBe(0);
  });

  it('rejects stationary low-energy background fan noise below threshold', () => {
    const noise = new Float32Array(sampleRate * 1);
    for (let i = 0; i < noise.length; i += 1) {
      noise[i] = 0.004 * Math.sin(i * 0.1);
    }
    const vad = trimSilentAudioFrames(noise, sampleRate, { rmsThreshold: 0.015 });
    expect(vad.hasSpeech).toBe(false);
    expect(vad.trimmed.length).toBe(0);
  });

  it('trims leading and trailing silence while preserving speech burst', () => {
    // 1.5s total: 0.5s silence, 0.4s speech (amplitude 0.3), 0.6s silence
    const samples = new Float32Array(Math.round(sampleRate * 1.5));
    const speechStart = Math.round(sampleRate * 0.5);
    const speechEnd = Math.round(sampleRate * 0.9);
    for (let i = speechStart; i < speechEnd; i += 1) {
      samples[i] = 0.3 * Math.sin(2 * Math.PI * 220 * (i / sampleRate));
    }

    const vad = trimSilentAudioFrames(samples, sampleRate, {
      rmsThreshold: 0.015,
      frameMs: 20,
      paddingFrames: 1,
    });

    expect(vad.hasSpeech).toBe(true);
    expect(vad.leadingSamplesTrimmed).toBeGreaterThan(sampleRate * 0.35);
    expect(vad.trailingSamplesTrimmed).toBeGreaterThan(sampleRate * 0.45);
    expect(vad.trimmed.length).toBeGreaterThan(sampleRate * 0.35);
    expect(vad.trimmed.length).toBeLessThan(samples.length * 0.65);
  });

  it('picks best supported MediaRecorder MIME type', () => {
    expect(pickSupportedAudioMimeType((m) => m === 'audio/mp4')).toBe('audio/mp4');
    expect(pickSupportedAudioMimeType(() => false)).toBe('audio/webm');
  });
});

describe('validateAudioPayloadForTranscription — Server Silence/Noise Gate', () => {
  it('rejects short or low-energy audio before calling Gemini', () => {
    expect(validateAudioPayloadForTranscription('abc').valid).toBe(false);
    expect(validateAudioPayloadForTranscription('a'.repeat(500), 0.003).valid).toBe(false);
  });

  it('strips data URL prefix and accepts valid speech payload including quiet mics', () => {
    const valid = validateAudioPayloadForTranscription(
      `data:audio/webm;base64,${'A'.repeat(420)}`,
      0.08
    );
    expect(valid.valid).toBe(true);
    expect(valid.cleanBase64.length).toBe(420);

    const quietSpeech = validateAudioPayloadForTranscription('B'.repeat(420), 0.005);
    expect(quietSpeech.valid).toBe(true);
  });
});


describe('No server AI key: keep what the phone heard', () => {
  it('never falls back to recording when the server cannot transcribe', () => {
    const base = { supported: true, serverTranscriptionAvailable: false };
    expect(shouldFallbackToMediaRecorder({ ...base, transcript: 'silai ka kaam', confidence: 0.3 })).toBe(false);
    expect(shouldFallbackToMediaRecorder({ ...base, errorCode: 'no-speech' })).toBe(false);
    expect(shouldFallbackToMediaRecorder({ ...base, errorCode: 'network' })).toBe(false);
    expect(shouldFallbackToMediaRecorder({ supported: false, serverTranscriptionAvailable: false })).toBe(false);
  });

  it('falls back only when nothing was heard, even if the server can transcribe', () => {
    const base = { supported: true, serverTranscriptionAvailable: true };
    expect(shouldFallbackToMediaRecorder({ ...base, transcript: 'garbled', confidence: 0.3 })).toBe(false);
    expect(shouldFallbackToMediaRecorder({ ...base, transcript: '', confidence: 0.3 })).toBe(true);
    expect(shouldFallbackToMediaRecorder({ ...base, errorCode: 'no-speech' })).toBe(true);
  });
});

describe('shouldRetrySpeechRecognition — quiet retry for a mic that was not ready', () => {
  it('retries once when the first round ends at once with no words', () => {
    expect(shouldRetrySpeechRecognition({ elapsedMs: 400, retriesUsed: 0 })).toBe(true);
    expect(shouldRetrySpeechRecognition({ errorCode: 'no-speech', elapsedMs: 900, retriesUsed: 0 })).toBe(true);
    expect(shouldRetrySpeechRecognition({ errorCode: 'aborted', elapsedMs: 9000, retriesUsed: 0 })).toBe(true);
    expect(shouldRetrySpeechRecognition({ errorCode: 'audio-capture', elapsedMs: 9000, retriesUsed: 0 })).toBe(true);
  });

  it('does not retry a person who was simply silent for several seconds', () => {
    expect(shouldRetrySpeechRecognition({ errorCode: 'no-speech', elapsedMs: 6500, retriesUsed: 0 })).toBe(false);
  });

  it('retries only once, and never after words, a stop, a cancel or a permission block', () => {
    expect(shouldRetrySpeechRecognition({ elapsedMs: 300, retriesUsed: 1 })).toBe(false);
    expect(shouldRetrySpeechRecognition({ transcript: 'dus lakh', elapsedMs: 300, retriesUsed: 0 })).toBe(false);
    expect(shouldRetrySpeechRecognition({ elapsedMs: 300, retriesUsed: 0, userRequestedStop: true })).toBe(false);
    expect(shouldRetrySpeechRecognition({ elapsedMs: 300, retriesUsed: 0, cancelled: true })).toBe(false);
    expect(shouldRetrySpeechRecognition({ errorCode: 'not-allowed', elapsedMs: 300, retriesUsed: 0 })).toBe(false);
    expect(shouldRetrySpeechRecognition({ errorCode: 'service-not-allowed', elapsedMs: 300, retriesUsed: 0 })).toBe(false);
  });
});

describe('cleanTranscriptNoise', () => {
  it('turns silence markers and timestamps into nothing', () => {
    for (const t of ['00:00 - 00:01 [SILENCE]', '[SILENCE]', '00:00 – 00:03 [inaudible]', '(music)', '  ', '[Music] 0:01']) {
      expect(cleanTranscriptNoise(t)).toBe('');
    }
  });
  it('keeps real speech, even with a timestamp in front', () => {
    expect(cleanTranscriptNoise('00:00 - 00:03 me achaar banane ka kaam')).toBe('me achaar banane ka kaam');
    expect(cleanTranscriptNoise('मुझे आचार बनाना है')).toBe('मुझे आचार बनाना है');
    expect(cleanTranscriptNoise('Silai ka kaam shuru karna hai')).toBe('Silai ka kaam shuru karna hai');
  });
});

describe('isBadIdeaHearing', () => {
  it('rejects the app question heard back and shaky guesses with no business', () => {
    expect(isBadIdeaHearing('व्हाट स्टेट व्हाट इवोल्यूशन', 0.9, false)).toBe(true);
    expect(isBadIdeaHearing('what state are you in', undefined, false)).toBe(true);
    expect(isBadIdeaHearing('kuch bhi', 0.3, false)).toBe(true);
  });
  it('keeps real ideas, and unsure text that still names a business', () => {
    expect(isBadIdeaHearing('me achaar banana chahta hoon', 0.9, true)).toBe(false);
    expect(isBadIdeaHearing('achaar', 0.3, true)).toBe(false);
    expect(isBadIdeaHearing('kuch naya karna hai', undefined, false)).toBe(false);
  });
});
