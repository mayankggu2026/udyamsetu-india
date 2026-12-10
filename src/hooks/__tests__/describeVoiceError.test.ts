import { describe, expect, it } from 'vitest';
import { describeVoiceError } from '../useMicPermission';

const GENTLE = 'Could not hear clearly. Please tap the mic again.';

describe('describeVoiceError', () => {
  it('explains a blocked microphone', () => {
    expect(describeVoiceError('en', 'not-allowed', GENTLE)).toContain('Microphone access is turned off');
  });
  it('explains a browser that cannot do voice', () => {
    expect(
      describeVoiceError('en', 'Voice input unavailable in this browser. Please type below.', GENTLE)
    ).toContain('Chrome');
  });
  it('explains a missing microphone', () => {
    expect(describeVoiceError('en', 'no-microphone', GENTLE)).toContain('No microphone');
  });
  it('keeps the gentle message when nothing was heard', () => {
    expect(describeVoiceError('en', 'no-speech', GENTLE)).toBe(GENTLE);
    expect(describeVoiceError('en', undefined, GENTLE)).toBe(GENTLE);
  });
  it('speaks Hindi when Hindi is chosen', () => {
    expect(describeVoiceError('hi', 'not-allowed', GENTLE)).toContain('माइक');
  });
});
