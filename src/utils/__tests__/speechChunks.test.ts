import { describe, it, expect } from 'vitest';
import { splitSpeechChunks } from '../speech';

describe('splitSpeechChunks', () => {
  it('keeps short text as one piece', () => {
    expect(splitSpeechChunks('Hello there. This is short.')).toEqual(['Hello there. This is short.']);
  });
  it('splits long text into pieces under the limit, losing no words', () => {
    const sentence = 'ಇದು ಒಂದು ಉದಾಹರಣೆ ವಾಕ್ಯ ಆಗಿದೆ. ';
    const text = sentence.repeat(30).trim();
    const chunks = splitSpeechChunks(text, 240);
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => expect(c.length).toBeLessThanOrEqual(240));
    expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' '));
  });
  it('cuts one very long sentence at spaces', () => {
    const text = 'word '.repeat(200).trim();
    const chunks = splitSpeechChunks(text, 240);
    chunks.forEach((c) => expect(c.length).toBeLessThanOrEqual(240));
    expect(chunks.join(' ')).toBe(text);
  });
});
