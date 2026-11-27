// Shared AI Fast-Model Timeout, Caching & Deterministic Fallback Helpers

export type AnalysisMode = 'full_ai' | 'quick_estimate' | 'cached_ai';

export interface ResilientAiOptions<T> {
  cacheKey?: string;
  cache?: Map<string, T>;
  timeoutMs?: number;
  primaryFn: () => Promise<T>;
  fallbackFn: () => T;
}

export interface ResilientAiResult<T> {
  data: T;
  analysisMode: AnalysisMode;
  timedOut: boolean;
  elapsedMs: number;
}

/**
 * Wraps an AI generation call with a strict timeout ceiling (default 9s, max 11.5s)
 * and cache lookup so no AI endpoint can block the user for >12 seconds.
 */
export async function executeWithFastTimeout<T>(
  options: ResilientAiOptions<T>
): Promise<ResilientAiResult<T>> {
  const {
    cacheKey,
    cache,
    timeoutMs = 9000,
    primaryFn,
    fallbackFn,
  } = options;

  if (cacheKey && cache) {
    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
      return {
        data: cached,
        analysisMode: 'cached_ai',
        timedOut: false,
        elapsedMs: 0,
      };
    }
  }

  const effectiveTimeoutMs = Math.min(11500, Math.max(50, timeoutMs));
  const startedAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  try {
    const data = await Promise.race([
      primaryFn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          reject(new Error('ai_fast_timeout'));
        }, effectiveTimeoutMs);
      }),
    ]);

    if (cacheKey && cache && data !== undefined && data !== null) {
      cache.set(cacheKey, data);
    }

    return {
      data,
      analysisMode: 'full_ai',
      timedOut: false,
      elapsedMs: Date.now() - startedAt,
    };
  } catch (err) {
    if (!timedOut) {
      console.error('[aiResilience] primaryFn failed:', err instanceof Error ? err.message : err);
    }
    return {
      data: fallbackFn(),
      analysisMode: 'quick_estimate',
      timedOut,
      elapsedMs: Date.now() - startedAt,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Rejects empty or near-empty audio payloads before invoking transcription models.
 */
export function validateAudioPayloadForTranscription(
  audioBase64: string,
  rmsEnergy?: number
): { valid: boolean; cleanBase64: string; reason?: string } {
  const cleanBase64 = String(audioBase64 || '')
    .replace(/^data:audio\/[^;]+;base64,/i, '')
    .trim();

  if (!cleanBase64 || cleanBase64.length < 320) {
    return {
      valid: false,
      cleanBase64: '',
      reason: 'silence_or_too_short',
    };
  }

  if (typeof rmsEnergy === 'number' && Number.isFinite(rmsEnergy) && rmsEnergy < 0.004) {
    return {
      valid: false,
      cleanBase64: '',
      reason: 'low_energy_silence',
    };
  }

  return {
    valid: true,
    cleanBase64,
  };
}
