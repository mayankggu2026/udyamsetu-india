import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speakText } from '../speech';

// Imitates a phone: which voices it has, and what text each utterance carries.
function fakePhone(voiceLangs: string[]) {
  const spoken: { text: string; lang: string; voice?: string }[] = [];
  class FakeUtterance {
    text: string; lang = ''; voice: { lang: string } | null = null;
    rate = 1; pitch = 1;
    onstart?: () => void; onend?: () => void; onerror?: () => void;
    constructor(t: string) { this.text = t; }
  }
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('window', {
    speechSynthesis: {
      getVoices: () => voiceLangs.map((lang) => ({ lang, name: lang })),
      cancel: () => {},
      resume: () => {},
      speak: (u: FakeUtterance) => spoken.push({ text: u.text, lang: u.lang, voice: u.voice?.lang }),
    },
  });
  return spoken;
}

describe('speakText reads amounts in the voice the phone actually uses', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  const CARD = 'GST सीमा (Uttar Pradesh): सामान ₹40L / सेवा ₹20L';

  it('phone with a Hindi voice: Hindi words', () => {
    const spoken = fakePhone(['en-IN', 'hi-IN']);
    speakText(CARD, 'hi-IN');
    vi.advanceTimersByTime(100);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].voice).toBe('hi-IN');
    expect(spoken[0].text).toBe('GST सीमा (Uttar Pradesh): सामान 40 लाख रुपये / सेवा 20 लाख रुपये');
  });

  it('phone with only an English voice: amounts in English words', () => {
    const spoken = fakePhone(['en-IN']);
    speakText(CARD, 'hi-IN');
    vi.advanceTimersByTime(100);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].voice).toBe('en-IN');
    expect(spoken[0].text).toContain('40 lakh rupees');
    expect(spoken[0].text).toContain('20 lakh rupees');
    expect(spoken[0].text).not.toMatch(/₹|\d\s?L\b/);
  });

  it('Marathi on a phone with only a Hindi voice: Marathi words (same script)', () => {
    const spoken = fakePhone(['en-IN', 'hi-IN']);
    speakText('एकूण खर्च ₹25.00L', 'mr-IN');
    vi.advanceTimersByTime(100);
    expect(spoken[0].voice).toBe('hi-IN');
    expect(spoken[0].text).toBe('एकूण खर्च 25 लाख रुपये');
  });

  it('English: 50.00 L is read as 50 lakh rupees', () => {
    const spoken = fakePhone(['en-IN', 'hi-IN']);
    speakText('Total outlay ₹50.00L', 'en-IN');
    vi.advanceTimersByTime(100);
    expect(spoken[0].text).toBe('Total outlay 50 lakh rupees');
  });
});
