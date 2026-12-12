import { describe, expect, it } from 'vitest';
import { cleanBusinessName } from '../businessLicences';

describe('cleanBusinessName', () => {
  it('shows a neutral title for a filler answer', () => {
    for (const t of ['kuch bhi', 'Anything', "don't know", 'कुछ भी']) {
      expect(cleanBusinessName(t, 'unknown', 'en')).toBe('Your business idea');
    }
    expect(cleanBusinessName('kuch bhi', 'unknown', 'hi')).toBe('आपका व्यवसाय विचार');
  });

  it('keeps a real unrecognised business name', () => {
    expect(cleanBusinessName('goat milk soap', 'unknown', 'en')).toBe('goat milk soap');
  });
});
