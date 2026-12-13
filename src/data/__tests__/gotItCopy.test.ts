import { describe, it, expect } from 'vitest';
import { getVoiceHomeCopy } from '../voiceHomeCopy';

describe('spoken "got it" before the next question', () => {
  it('exists in all 11 full-screen languages and is not English outside English', () => {
    const en = getVoiceHomeCopy('en').gotIt;
    expect(en).toBe('Got it.');
    for (const lg of ['hi', 'mr', 'bn', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'or'] as const) {
      const g = getVoiceHomeCopy(lg).gotIt;
      expect(g.length).toBeGreaterThan(3);
      expect(g).not.toBe(en);
      expect(/[A-Za-z]/.test(g)).toBe(false);
    }
  });
});
