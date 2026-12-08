// Round 5: header shows exactly the parsed value (R5-4), stock / works caution (R5-3), non-ideas (R5-13), owner "also" (R5-15), heading once (R5-14), chips (R5-16).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { interpretBudget, isEmptyIdea, parseOwnerAnswer } from '../guidedFlowHelpers';
import { fmtLakhs, OWNER_CHIP_LABELS } from '../../data/homeL10n';
import { ruleBasedAdvisorAnswer } from '../advisorAnswer';
import { licenceAnswer } from '../advisorBusinessAnswers';

const dir = new URL('./fixtures/', import.meta.url);
const PAYLOAD: Record<string, any> = {};
for (const l of ['en', 'hi', 'mr']) PAYLOAD[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
const ask = (l: 'en' | 'hi' | 'mr', q: string) => ruleBasedAdvisorAnswer({ ...PAYLOAD[l], question: q, languageCode: l });

describe('R5-4: the roadmap header shows exactly the parsed budget', () => {
  const cases: Array<[string, number]> = [
    ['चार लाख सत्तासी हज़ार', 4.87], ['चार लाख एकावन्न हजार', 4.51], ['सात लाख पंचाहत्तर हजार', 7.75],
    ['4 lakh 87 thousand', 4.87], ['seven lakh seventy five thousand', 7.75], ['half a crore', 50], ['एक करोड़ पचास लाख', 150],
    ['12 lakh', 12], ['७ लाख', 7], ['सत्तासी लाख', 87], ['पंचानवे लाख', 95], ['एकावन्न लाख', 51], ['dida crore', 150], ['saadhe baarah lakh', 12.5],
  ];
  for (const [q, want] of cases) {
    it(`"${q}" -> ${want}`, () => {
      const r = interpretBudget(q);
      expect(r.kind).toBe('amount');
      if (r.kind === 'amount') {
        expect(Math.abs(r.lakhs - want)).toBeLessThan(1e-9);
        // the header string is built from the same number; it must show that number and nothing else
        const shown = fmtLakhs(r.lakhs, 'en').replace(/\.00(?=\s|$)/, '');
        const digits = shown.match(/\d[\d,.]*/)?.[0].replace(/,/g, '');
        const unitCrore = /crore/i.test(shown);
        const back = unitCrore ? Number(digits) * 100 : Number(digits);
        expect(Math.abs(back - want)).toBeLessThan(0.006);
      }
    });
  }
  it('a part that cannot be read is never dropped silently', () => {
    for (const q of ['चार लाख xyz हजार', '4 lakh gibberishword thousand', 'around ten to twelve lakh']) expect(interpretBudget(q).kind).not.toBe('amount');
  });
});

describe('R5-3: stock / shop works before the sanction get the caution first', () => {
  const cases: Array<['en' | 'hi' | 'mr', string, RegExp]> = [
    ['en', 'before the bank says yes I will order 2 lakh of raw material, is that fine?', /^Careful/],
    ['en', 'the contractor wants to start the shop renovation on Monday but my loan is still pending', /^(?:Careful|No\.)/],
    ['hi', 'बैंक के हाँ करने से पहले दो लाख का कच्चा माल मँगवा लूँ तो ठीक रहेगा?', /^सावधान/],
    ['hi', 'लोन की अर्ज़ी लंबित है और दुकान का ठेकेदार सोमवार से काम शुरू करना चाहता है', /^सावधान/],
    ['mr', 'बँकेने होकार देण्यापूर्वी दोन लाखाचा कच्चा माल मागवला तर चालेल का?', /^सावधान/],
    ['mr', 'कर्जाचा अर्ज प्रलंबित आहे आणि दुकानाचा ठेकेदार सोमवारपासून काम सुरू करायचं म्हणतो', /^सावधान/],
  ];
  for (const [l, q, re] of cases) {
    it(`${l}: ${q.slice(0, 50)}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(re);
      expect(a).not.toMatch(/(?:EMI|मासिक किस्त|मासिक हप्ता)[^\n]*₹/);
    });
  }
  it('asking AFTER the sanction is not cautioned', () => {
    expect(ask('en', 'the loan is sanctioned and I have the letter, can I buy raw material now?')).not.toMatch(/^Careful/);
  });
});

describe('R5-13: "ok", "hmm", "100 rupees" are not a business idea', () => {
  for (const t of ['ok', 'hmm', '100 rupees', 'okay', 'हम्म', 'ठीक है', 'सौ रुपये', 'पाँच हज़ार रुपये', 'दोन लाख', 'kuch nahi', 'hello', '.', '12', '₹500']) {
    it(`"${t}" is re-asked`, () => expect(isEmptyIdea(t)).toBe(true));
  }
  for (const t of ['silai', 'सिलाई', 'tailoring shop', 'chai stall', 'test kitchen', 'ok google store', 'पापड़ बनाना', 'शिवणकाम']) {
    it(`"${t}" is accepted`, () => expect(isEmptyIdea(t)).toBe(false));
  }
});

describe('R5-15: "woman and also SC" notes both', () => {
  it('woman + SC', () => {
    const o = parseOwnerAnswer('woman and also SC');
    expect(o).toMatchObject({ kind: 'matched', category: 'Women-Owned (>=51%)', also: 'SC' });
  });
  it('woman + OBC / mahila + ST', () => {
    expect(parseOwnerAnswer('I am a woman and OBC')).toMatchObject({ also: 'OBC' });
    expect(parseOwnerAnswer('महिला और अनुसूचित जमात')).toMatchObject({ also: 'ST' });
  });
  it('woman alone has no also', () => expect((parseOwnerAnswer('woman') as any).also).toBeUndefined());
});

describe('R5-14: the licence heading appears once', () => {
  for (const l of ['en', 'hi', 'mr'] as const) {
    it(l, () => {
      const a = licenceAnswer(l, { kind: 'food' } as any).answer;
      const m = a.match(/^(?:Food business|खाद्य व्यवसाय|अन्न व्यवसाय):/gm) || [];
      expect(m.length).toBeLessThanOrEqual(1);
      expect(a).not.toMatch(/(Food business|खाद्य व्यवसाय|अन्न व्यवसाय):\s*\1:/);
    });
  }
});

describe('R5-16: same-language chips and an OBC chip', () => {
  it('hi / mr chips use no Latin SC / ST / FPO / LLP', () => {
    for (const k of Object.keys(OWNER_CHIP_LABELS)) {
      for (const l of ['hi', 'mr'] as const) expect(OWNER_CHIP_LABELS[k][l], `${k}.${l}`).not.toMatch(/\b(?:SC|ST|FPO|LLP|OBC)\b/);
    }
  });
  it('an OBC chip exists', () => expect(OWNER_CHIP_LABELS.obc).toBeTruthy());
});

describe('R5-5: EMI answers use the amount and the years the person said', () => {
  it('en 6 lakh / 4 years', () => expect(ask('en', 'what would be the monthly installment on a 6 lakh loan for 4 years')).toMatch(/₹6 lakh over 4 years[\s\S]*₹15,290/));
  it('hi 6 lakh / 4 saal', () => expect(ask('hi', 'छह लाख के लोन पर चार साल की मासिक किस्त कितनी बनेगी')).toMatch(/₹6 लाख[\s\S]*4 साल[\s\S]*₹15,290/));
  it('mr 6 lakh / 4 varshe (case endings on lakh / years)', () => expect(ask('mr', 'सहा लाखाच्या कर्जावर चार वर्षांचा मासिक हप्ता किती येईल')).toMatch(/₹6 लाखाच्या[\s\S]*4 वर्षे[\s\S]*₹15,290/));
  it('mr 12 lakh / 7 years with the "EMI" spelling ईएमआय', () => expect(ask('mr', 'बारा लाखांचे कर्ज सात वर्षांसाठी असेल तर ईएमआय किती होईल')).toMatch(/₹12 लाखाच्या[\s\S]*7 वर्षे/));
  it('mr "दोन कोटींचे" reads as 2 crore', () => expect(interpretBudget('दोन कोटींचे कर्ज')).toEqual({ kind: 'amount', lakhs: 200 }));
});
