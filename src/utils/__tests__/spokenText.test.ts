import { describe, expect, it } from 'vitest';
import { rupeesInWords, toSpokenText } from '../spokenText';

describe('spoken money — English', () => {
  it.each([
    ['₹50.00L', '50 lakh rupees'],
    ['₹50.00 L', '50 lakh rupees'],
    ['₹10L', '10 lakh rupees'],
    ['₹8.75 Lakh', '8 lakh 75 thousand rupees'],
    ['₹0.00 Lakh', '0 rupees'],
    ['₹25 lakhs', '25 lakh rupees'],
    ['₹1.5 Cr', '1 crore 50 lakh rupees'],
    ['₹2 Crore', '2 crore rupees'],
    ['₹2k', '2 thousand rupees'],
    ['₹0 Govt Fee', '0 rupees Govt Fee'],
    ['₹12,500/mo', '12 thousand 500 rupees per month'],
    ['₹1,23,456', '1 lakh 23 thousand 456 rupees'],
    ['₹4.2L/yr', '4 lakh 20 thousand rupees per year'],
    ['₹1,500–₹5,000', '1 thousand 500 rupees to 5 thousand rupees'],
    ['GST: ₹40L Goods / ₹20L Services', 'GST: 40 lakh rupees Goods / 20 lakh rupees Services'],
    ['Interest Subsidy (5% p.a.)', 'Interest Subsidy (5% per year)'],
    ['budget of 8.75 lakh', 'budget of 8 lakh 75 thousand'],
  ])('%s → %s', (input, expected) => {
    expect(toSpokenText(input, 'en-IN')).toBe(expected);
  });

  it('reads a real card line naturally', () => {
    const card =
      'Total outlay ₹50.00L · Your share (10%): ₹5.00L · Bank loan: ₹45.00L · Monthly EMI: ₹95,000/mo';
    expect(toSpokenText(card, 'en-IN')).toBe(
      'Total outlay 50 lakh rupees · Your share (10%): 5 lakh rupees · Bank loan: 45 lakh rupees · Monthly EMI: 95 thousand rupees per month'
    );
  });

  it('decimal lakh with rupees after it (Subsidy Stacker)', () => {
    expect(toSpokenText('benefits are 16.83 lakh rupees', 'en-IN')).toBe('benefits are 16 lakh 83 thousand rupees');
  });

  it('leaves text without money untouched', () => {
    const t = 'Register free on udyamregistration.gov.in — never pay an agent. Lucknow, Uttar Pradesh.';
    expect(toSpokenText(t, 'en-IN')).toBe(t);
  });

  it('does not treat a word starting with L as lakh', () => {
    expect(toSpokenText('₹10 Lucknow', 'en-IN')).toBe('10 rupees Lucknow');
  });
});

describe('spoken money — Hindi and Marathi', () => {
  it('Hindi', () => {
    expect(toSpokenText('₹50.00L', 'hi-IN')).toBe('50 लाख रुपये');
    expect(toSpokenText('₹8.75 लाख', 'hi-IN')).toBe('8 लाख 75 हज़ार रुपये');
    expect(toSpokenText('₹1.5 Cr', 'hi-IN')).toBe('1 करोड़ 50 लाख रुपये');
    expect(toSpokenText('₹12,500/mo', 'hi-IN')).toBe('12 हज़ार 500 रुपये प्रति माह');
    expect(toSpokenText('₹10L–₹25L', 'hi-IN')).toBe('10 लाख रुपये से 25 लाख रुपये');
  });

  it('Marathi', () => {
    expect(toSpokenText('₹25.00L', 'mr-IN')).toBe('25 लाख रुपये');
    expect(toSpokenText('₹1.5 Cr', 'mr-IN')).toBe('1 कोटी 50 लाख रुपये');
    expect(toSpokenText('₹2,500/साल', 'mr-IN')).toBe('2 हजार 500 रुपये दरवर्षी');
    expect(toSpokenText('₹16,731/महिना', 'mr-IN')).toBe('16 हजार 731 रुपये दरमहा');
    expect(toSpokenText('RBI च्या ₹१० लाख पर्यंत', 'mr-IN')).toBe('RBI च्या 10 लाख रुपये पर्यंत');
    expect(toSpokenText('₹२५.५० लाख', 'hi-IN')).toBe('25 लाख 50 हज़ार रुपये');
  });
});

describe('spoken money — other languages use their own words', () => {
  it.each([
    ['ta-IN', '50 லட்சம் ரூபாய்'],
    ['te-IN', '50 లక్షలు రూపాయలు'],
    ['bn-IN', '50 লাখ টাকা'],
    ['gu-IN', '50 લાખ રૂપિયા'],
    ['kn-IN', '50 ಲಕ್ಷ ರೂಪಾಯಿ'],
    ['ml-IN', '50 ലക്ഷം രൂപ'],
    ['pa-IN', '50 ਲੱਖ ਰੁਪਏ'],
    ['or-IN', '50 ଲକ୍ଷ ଟଙ୍କା'],
  ])('%s', (lang, expected) => {
    expect(toSpokenText('₹50.00L', lang)).toBe(expected);
  });

  it('unknown language falls back to English words', () => {
    expect(rupeesInWords(5_000_000, 'xx')).toBe('50 lakh rupees');
  });
});
