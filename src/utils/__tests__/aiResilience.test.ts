import { describe, expect, it } from 'vitest';
import { executeWithFastTimeout } from '../aiResilience';

describe('executeWithFastTimeout — AI Route Timeout, Cache & Deterministic Fallback', () => {
  it('returns full_ai when primary model resolves quickly within budget', async () => {
    const cache = new Map<string, { answer: string }>();
    const res = await executeWithFastTimeout({
      cacheKey: 'k1',
      cache,
      timeoutMs: 500,
      primaryFn: async () => ({ answer: 'AI response' }),
      fallbackFn: () => ({ answer: 'Deterministic response' }),
    });

    expect(res.analysisMode).toBe('full_ai');
    expect(res.timedOut).toBe(false);
    expect(res.data.answer).toBe('AI response');

    const cached = await executeWithFastTimeout({
      cacheKey: 'k1',
      cache,
      timeoutMs: 500,
      primaryFn: async () => ({ answer: 'Should not run' }),
      fallbackFn: () => ({ answer: 'Deterministic response' }),
    });

    expect(cached.analysisMode).toBe('cached_ai');
    expect(cached.timedOut).toBe(false);
    expect(cached.data.answer).toBe('AI response');
  });

  it('falls back to quick_estimate before blocking when primary model hangs past timeout', async () => {
    const started = Date.now();
    const res = await executeWithFastTimeout({
      timeoutMs: 80,
      primaryFn: () =>
        new Promise<{ answer: string }>((resolve) => {
          setTimeout(() => resolve({ answer: 'Too late' }), 600);
        }),
      fallbackFn: () => ({ answer: 'Quick deterministic estimate' }),
    });
    const elapsed = Date.now() - started;

    expect(res.analysisMode).toBe('quick_estimate');
    expect(res.timedOut).toBe(true);
    expect(res.data.answer).toBe('Quick deterministic estimate');
    expect(elapsed).toBeLessThan(400);
  });

  it('falls back gracefully to quick_estimate without timedOut flag when primary throws', async () => {
    const res = await executeWithFastTimeout({
      timeoutMs: 500,
      primaryFn: async () => {
        throw new Error('upstream 503');
      },
      fallbackFn: () => ({ answer: 'Rule engine fallback' }),
    });

    expect(res.analysisMode).toBe('quick_estimate');
    expect(res.timedOut).toBe(false);
    expect(res.data.answer).toBe('Rule engine fallback');
  });
});
