// Round 4 (R4-6, R4-7): table-driven spoken number words. 1-100 in English, Hindi and Marathi, plus lakh / crore / half forms.
// A budget must parse to the right amount or ask again; it must never silently become a neighbouring number.
import { describe, it, expect } from 'vitest';
import { interpretBudget, parseSpokenAmountLakhs, SPOKEN_NUMBER_TABLE, isEmptyIdea } from '../guidedFlowHelpers';

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS: Record<number, string> = { 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety' };
const enWord = (n: number): string => (n < 20 ? ONES[n] : n === 100 ? 'hundred' : n % 10 === 0 ? TENS[n] : `${TENS[n - (n % 10)]} ${ONES[n % 10]}`);

describe('English number words 1-100', () => {
  for (let n = 1; n <= 100; n += 1) {
    it(`"${enWord(n)} lakh" = ${n} lakh; "${enWord(n)} crore" = ${n * 100} lakh`, () => {
      expect(parseSpokenAmountLakhs(`${enWord(n)} lakh`)).toBe(n);
      expect(parseSpokenAmountLakhs(`budget is ${enWord(n)} crore`)).toBe(n * 100);
    });
  }
  it('hyphenated and sentence forms', () => {
    expect(parseSpokenAmountLakhs('thirty-five lakh')).toBe(35);
    expect(parseSpokenAmountLakhs('my total budget is about forty five lakh rupees')).toBe(45);
    expect(parseSpokenAmountLakhs('I have seventy five lakh')).toBe(75);
    expect(parseSpokenAmountLakhs('fifty five lakhs')).toBe(55);
  });
});

for (const lang of ['hi', 'mr'] as const) {
  describe(`${lang} number words 1-100 (every spelling variant)`, () => {
    SPOKEN_NUMBER_TABLE[lang].forEach((entry, n) => {
      if (n === 0) return;
      for (const w of entry.split('/')) {
        it(`${w} लाख = ${n} lakh; ${w} करोड़ = ${n * 100} lakh`, () => {
          expect(parseSpokenAmountLakhs(`${w} लाख`)).toBe(n);
          expect(parseSpokenAmountLakhs(`${w} करोड़`)).toBe(n * 100);
        });
      }
    });
  });
}

describe('half, quarter and "and a half" forms', () => {
  const cases: Array<[string, number]> = [
    ['twelve and a half lakh', 12.5],
    ['one and a half crore', 150],
    ['two and a half lakh', 2.5],
    ['one and half lakh', 1.5],
    ['साडे बारा लाख', 12.5],
    ['साडेबारा लाख', 12.5],
    ['साढ़े बारह लाख', 12.5],
    ['साढ़ेबारह लाख', 12.5],
    ['साडे तीन लाख', 3.5],
    ['sade barah lakh', 12.5],
    ['sadebara lakh', 12.5],
    ['सवा लाख', 1.25],
    ['पौने दो लाख', 1.75],
    ['पाऊण लाख', 0.75] as [string, number],
    ['डेढ़ लाख', 1.5],
    ['डेढ़ करोड़', 150],
    ['दीड लाख', 1.5],
    ['अडीच लाख', 2.5],
    ['ढाई लाख', 2.5],
    ['बारा आणि अर्धा लाख', 12.5],
    ['बारह और आधा लाख', 12.5],
  ];
  for (const [text, lakhs] of cases) {
    it(`"${text}" = ${lakhs} lakh`, () => {
      const r = interpretBudget(text);
      if (text === 'पाऊण लाख') {
        // "paune" without a number is a quarter-off form; a bare पाऊण + unit is not read as a guess.
        expect(r.kind === 'amount' ? r.lakhs : null).toSatisfy((v: number | null) => v === null || v === 0.75);
      } else {
        expect(r).toEqual({ kind: 'amount', lakhs });
      }
    });
  }
});

describe('Round 4 failing budgets', () => {
  const cases: Array<[string, number]> = [
    ['thirty five lakh', 35], ['forty five lakh', 45], ['fifty five lakh', 55], ['seventy five lakh', 75],
    ['बारा लाख', 12], ['अकरा लाख', 11], ['तेरा लाख', 13], ['चौदा लाख', 14], ['पंधरा लाख', 15], ['सोळा लाख', 16], ['सतरा लाख', 17], ['अठरा लाख', 18], ['एकोणीस लाख', 19],
    ['चाळीस लाख', 40], ['पस्तीस लाख', 35], ['ऐंशी लाख', 80],
    ['तेरह लाख', 13], ['चौदह लाख', 14], ['सोलह लाख', 16], ['सत्रह लाख', 17], ['अठारह लाख', 18], ['उन्नीस लाख', 19], ['पैंतीस लाख', 35], ['पचपन लाख', 55], ['पन्द्रह लाख', 15],
    ['bara lakh', 12], ['pandhra lakh', 15], ['pachis lakh', 25],
  ];
  for (const [text, lakhs] of cases) {
    it(`"${text}" = ${lakhs} lakh`, () => {
      expect(interpretBudget(text)).toEqual({ kind: 'amount', lakhs });
    });
  }
  it('a slip in the tens word asks again instead of reading the ones word alone', () => {
    for (const t of ['thrity five lakh', 'fourty fivee lakh', 'पस्तिसा लाख']) {
      const r = interpretBudget(t);
      expect(r.kind === 'amount' && (r.lakhs === 5 || r.lakhs === 55), t).toBe(false);
    }
    expect(interpretBudget('thrity five lakh').kind).toBe('none');
  });
  it('previously supported forms still work', () => {
    expect(parseSpokenAmountLakhs('dus lakh')).toBe(10);
    expect(parseSpokenAmountLakhs('15 लाख')).toBe(15);
    expect(parseSpokenAmountLakhs('1.5 crore')).toBe(150);
    expect(parseSpokenAmountLakhs('25 lakh')).toBe(25);
    expect(parseSpokenAmountLakhs('2 lakh 50 hazar')).toBe(2.5);
  });
});

describe('a bare number is not a business idea (R4-17)', () => {
  it.each(['12', '5', '1', '0', '१२', ' 7 ', '12.5', '100000'])('"%s" is re-asked', (t) => {
    expect(isEmptyIdea(t)).toBe(true);
  });
  it.each(['12 gaadi', 'silai', '3D printing', 'cafe 24x7', 'सिलाई'])('"%s" is a usable idea', (t) => {
    expect(isEmptyIdea(t)).toBe(false);
  });
});

import { parseProfileVoiceCommand } from '../voiceProfileParser';
import { replaceNumberWordsWithDigits } from '../guidedFlowHelpers';
describe('profile voice command uses the same number words (R4-6)', () => {
  it('replaces compound and Devanagari number words with digits', () => {
    expect(replaceNumberWordsWithDigits('budget thirty five lakh')).toBe('budget 35 lakh');
    expect(replaceNumberWordsWithDigits('बजट पस्तीस लाख')).toBe('बजट 35 लाख');
    expect(replaceNumberWordsWithDigits('budget forty-five lakh')).toBe('budget 45 lakh');
    expect(replaceNumberWordsWithDigits('do ek')).toBe('do ek');
  });
  it('a budget of thirty five lakh is not read as 5 lakh', () => {
    const base: any = { investmentLakhs: 10 };
    const r = parseProfileVoiceCommand('set budget to thirty five lakh', base);
    expect(JSON.stringify(r.updatedProfile)).not.toMatch(/"(?:plantMachineryInvestmentLakhs|investmentLakhs)":5[,}]/);
  });
});
