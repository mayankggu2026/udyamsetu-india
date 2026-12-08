// Round 6 budget parsing: Hindi "saade" with a nukta, decimal "point" budgets, hundred compounds, qualifiers, and the other R6-11/13 forms.
import { describe, it, expect } from 'vitest';
import { interpretBudget } from '../guidedFlowHelpers';

const val = (q: string) => {
  const r = interpretBudget(q);
  return r.kind === 'amount' ? r.lakhs : null;
};
const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 1e-9;

describe('R6-2: Hindi saade with nukta keeps the half', () => {
  const cases: Array<[string, number]> = [
    ['साड़े तीन लाख', 3.5], ['साड़े सात लाख', 7.5], ['साड़े बारह लाख', 12.5], ['साड़े चार करोड़', 450],
    ['साड़े पाँच लाख', 5.5], ['साड़े दस लाख', 10.5], ['साडे नऊ लाख', 9.5], ['saade teen lakh', 3.5],
  ];
  for (const [q, want] of cases) it(`"${q}" -> ${want}`, () => expect(near(val(q), want)).toBe(true));
});

describe('R6-3: decimal point budgets parse correctly or ask again, never silently wrong', () => {
  const cases: Array<[string, number]> = [
    ['ten point five lakh', 10.5], ['point five crore', 50], ['zero point five crore', 50], ['three point five crore', 350],
    ['दस दशमलव पाँच लाख', 10.5], ['two point two five lakh', 2.25], ['१२.५ लाख', 12.5], ['7.5 lakh', 7.5],
  ];
  for (const [q, want] of cases) it(`"${q}" -> ${want}`, () => expect(near(val(q), want)).toBe(true));
  it('a point with nothing after it asks again', () => {
    for (const q of ['ten point lakh', 'point lakh', 'दस दशमलव लाख']) expect(interpretBudget(q).kind).not.toBe('amount');
  });
  it('property: whole + point + digit equals whole + digit/10 for every whole 1..19 and digit 1..9', () => {
    const W = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const D = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    for (let w = 0; w < W.length; w++) for (let d = 0; d < D.length; d++) {
      const got = val(`${W[w]} point ${D[d]} lakh`);
      expect(near(got, w + 1 + (d + 1) / 10), `${W[w]} point ${D[d]} lakh -> ${got}`).toBe(true);
    }
  });
  it('property: "point" crore is 100 lakh times the decimal', () => {
    const D = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    D.forEach((d, i) => expect(near(val(`point ${d} crore`), (i + 1) * 10)).toBe(true));
  });
});

describe('R6-11 / R6-13: compounds, trailing parts and qualifiers are never silently dropped', () => {
  const ok: Array<[string, number]> = [
    ['एक सौ बीस लाख', 120], ['one hundred twenty lakh', 120], ['deadh lakh', 1.5], ['8,50,000/-', 8.5], ['.5 crore', 50],
    ['पाव करोड़', 25], ['don kote', 200],
  ];
  for (const [q, want] of ok) it(`"${q}" -> ${want}`, () => expect(near(val(q), want)).toBe(true));
  const ask = ['five lakh and a quarter', 'पंद्रह लाख पचास', 'fifteen lakh fifty', 'more than ten lakh', 'under ten lakh', 'दस लाख से ज़्यादा', 'around 5 lakh maybe 6', 'वीस की पंचवीस लाख'];
  for (const q of ask) it(`"${q}" asks again (not a guess)`, () => expect(interpretBudget(q).kind).not.toBe('amount'));
  it('plain amounts still parse', () => {
    for (const [q, w] of [['10 lakh', 10], ['पंद्रह लाख', 15], ['1.5 crore', 150], ['दहा लाख', 10]] as Array<[string, number]>) expect(near(val(q), w), q).toBe(true);
  });
});
