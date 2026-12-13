import { describe, it, expect } from 'vitest';
import { detectBusinessKind } from '../businessLicences';
import { interpretBudget, resolvePlaceFromCity, parseOwnerAnswer } from '../../utils/guidedFlowHelpers';

// Typed or spoken answers in the eight regional languages that have no hand-written card text.
const CASES: Record<string, { tailor: string; rest: string; city: [string, string]; ten: string; fiftyThousand?: string }> = {
  bn: { tailor: 'সেলাইয়ের দোকান', rest: 'রেস্তোরাঁ', city: ['কলকাতা', 'WB'], ten: 'দশ লাখ', fiftyThousand: 'পঞ্চাশ হাজার' },
  te: { tailor: 'టైలరింగ్ షాప్', rest: 'హోటల్', city: ['హైదరాబాద్', 'TS'], ten: 'పది లక్షలు', fiftyThousand: 'యాభై వేలు' },
  gu: { tailor: 'સિલાઈ', rest: 'રેસ્ટોરન્ટ', city: ['અમદાવાદ', 'GJ'], ten: 'દસ લાખ', fiftyThousand: 'પચાસ હજાર' },
  ml: { tailor: 'തയ്യൽ കട', rest: 'ഹോട്ടൽ', city: ['കൊച്ചി', 'KL'], ten: 'പത്ത് ലക്ഷം', fiftyThousand: 'അമ്പത് ആയിരം' },
  pa: { tailor: 'ਸਿਲਾਈ', rest: 'ਰੈਸਟੋਰੈਂਟ', city: ['ਲੁਧਿਆਣਾ', 'PB'], ten: 'ਦਸ ਲੱਖ', fiftyThousand: 'ਪੰਜਾਹ ਹਜ਼ਾਰ' },
  or: { tailor: 'ଦରଜି', rest: 'ରେଷ୍ଟୁରାଣ୍ଟ', city: ['ଭୁବନେଶ୍ୱର', 'OD'], ten: 'ଦଶ ଲକ୍ଷ', fiftyThousand: 'ପଚାଶ ହଜାର' },
  kn: { tailor: 'ಹೊಲಿಗೆ ಅಂಗಡಿ', rest: 'ಹೋಟೆಲ್', city: ['ಬೆಂಗಳೂರು', 'KA'], ten: 'ಹತ್ತು ಲಕ್ಷ' },
  ta: { tailor: 'தையல் கடை', rest: 'உணவகம்', city: ['சென்னை', 'TN'], ten: 'பத்து லட்சம்' },
};

describe.each(Object.entries(CASES))('regional language %s', (_lg, c) => {
  it('knows tailoring and restaurant words', () => {
    expect(detectBusinessKind(c.tailor)).toBe('tailoring');
    expect(detectBusinessKind(c.rest)).toBe('restaurant');
  });
  it('finds the state from the city', () => {
    expect(resolvePlaceFromCity(c.city[0]).stateCode).toBe(c.city[1]);
  });
  it('reads ten lakh spoken in words', () => {
    expect(interpretBudget(c.ten)).toMatchObject({ kind: 'amount', lakhs: 10 });
  });
  it('reads fifty thousand spoken in words', () => {
    if (c.fiftyThousand) expect(interpretBudget(c.fiftyThousand)).toMatchObject({ kind: 'amount', lakhs: 0.5 });
  });
});

it('reads the word for woman in six more languages', () => {
  for (const w of ['মহিলা', 'మహిళ', 'મહિલા', 'വനിത', 'ਔਰਤ', 'ମହିଳା']) {
    expect(parseOwnerAnswer(w)).toMatchObject({ kind: 'matched', category: 'Women-Owned (>=51%)' });
  }
});
