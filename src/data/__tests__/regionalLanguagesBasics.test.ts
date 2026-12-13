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

import { ownerChipLabel } from '../homeL10n';

// Who owns the business: the other categories, said in the eight regional languages.
const OWNER_WORDS: Record<string, { general: string; sc: string; obc: string; shg: string; company: string }> = {
  bn: { general: 'সাধারণ', sc: 'তফসিলি জাতি', obc: 'ওবিসি', shg: 'স্বনির্ভর গোষ্ঠী', company: 'প্রাইভেট লিমিটেড' },
  te: { general: 'జనరల్', sc: 'ఎస్సీ', obc: 'ఓబీసీ', shg: 'స్వయం సహాయక సంఘం', company: 'ప్రైవేట్ లిమిటెడ్' },
  ta: { general: 'பொது', sc: 'பட்டியல் சாதி', obc: 'ஓபிசி', shg: 'சுய உதவிக் குழு', company: 'பிரைவேட் லிமிடெட்' },
  gu: { general: 'સામાન્ય', sc: 'અનુસૂચિત જાતિ', obc: 'ઓબીસી', shg: 'સ્વસહાય જૂથ', company: 'પ્રાઇવેટ લિમિટેડ' },
  kn: { general: 'ಸಾಮಾನ್ಯ', sc: 'ಪರಿಶಿಷ್ಟ ಜಾತಿ', obc: 'ಒಬಿಸಿ', shg: 'ಸ್ವಸಹಾಯ ಗುಂಪು', company: 'ಪ್ರೈವೇಟ್ ಲಿಮಿಟೆಡ್' },
  ml: { general: 'പൊതു', sc: 'പട്ടികജാതി', obc: 'ഒബിസി', shg: 'സ്വയം സഹായ സംഘം', company: 'പ്രൈവറ്റ് ലിമിറ്റഡ്' },
  pa: { general: 'ਆਮ', sc: 'ਅਨੁਸੂਚਿਤ ਜਾਤੀ', obc: 'ਓਬੀਸੀ', shg: 'ਸਵੈ ਸਹਾਇਤਾ ਸਮੂਹ', company: 'ਪ੍ਰਾਈਵੇਟ ਲਿਮਟਿਡ' },
  or: { general: 'ସାଧାରଣ', sc: 'ଅନୁସୂଚିତ ଜାତି', obc: 'ଓବିସି', shg: 'ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ', company: 'ପ୍ରାଇଭେଟ ଲିମିଟେଡ' },
};

describe.each(Object.entries(OWNER_WORDS))('owner answer in %s', (_lg, w) => {
  it('understands general, SC, OBC, group and company', () => {
    expect(parseOwnerAnswer(w.general)).toMatchObject({ kind: 'general' });
    expect(parseOwnerAnswer(w.sc)).toMatchObject({ kind: 'matched', category: 'SC' });
    expect(parseOwnerAnswer(w.obc)).toMatchObject({ kind: 'matched', category: 'OBC' });
    expect(parseOwnerAnswer(w.shg)).toMatchObject({ kind: 'matched', category: 'SHG / FPO / Cooperative' });
    expect(parseOwnerAnswer(w.company)).toMatchObject({ kind: 'matched', ownership: 'Private Limited Company' });
  });
});

it('shows owner buttons in the screen language and keeps English, Hindi and Marathi unchanged', () => {
  for (const lg of ['bn', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'or']) {
    for (const k of ['woman', 'general', 'scst', 'obc', 'shg', 'company']) {
      expect(ownerChipLabel(k, lg, 'en')).not.toBe(ownerChipLabel(k, 'en', 'en'));
    }
  }
  expect(ownerChipLabel('woman', 'en', 'en')).toBe('Woman entrepreneur');
  expect(ownerChipLabel('woman', 'hi', 'hi')).toBe('महिला उद्यमी');
  expect(ownerChipLabel('woman', 'mr', 'mr')).toBe('महिला उद्योजिका');
});

// Pickle and garlic powder, as people actually say or as the phone writes them down.
it('recognises pickle and garlic powder in common spellings', () => {
  for (const t of [
    'me achaar banane ka kaam shuru karna chahta hoon',
    'mujhe lehsun ka powder banane ka kaam shuru karna chahta hoon',
    'lehsan powder', 'dhaniya powder', 'amla powder',
    'मैं आचार बनाने का काम शुरू करना चाहता हूं', 'आचार बनाना', 'लसुन का पाउडर', 'लहसन पाउडर',
    'लोणचं', 'लोणची बनवायची आहे',
    'ಉಪ್ಪಿನಕಾಯಿ ಮಾಡಬೇಕು', 'ஊறுகாய் தயாரிப்பு', 'ఆవకాయ పచ్చడి', 'আচার তৈরি', 'અથાણું બનાવવું', 'അച്ചാർ നിർമ്മാണം', 'ਅਚਾਰ ਬਣਾਉਣਾ', 'ଅଚାର ତିଆରି',
    'ಬೆಳ್ಳುಳ್ಳಿ ಪುಡಿ', 'பூண்டு பொடி', 'వెల్లుల్లి పొడి', 'রসুন গুঁড়ো', 'લસણ પાવડર', 'വെളുത്തുള്ളി പൊടി', 'ਲਸਣ ਪਾਊਡਰ', 'ରସୁନ ଗୁଣ୍ଡ',
  ]) {
    expect(detectBusinessKind(t), t).toBe('food');
  }
});

describe('farmer producer organisation / self-help group wording is understood as SHG / FPO', () => {
  it.each([
    'किसान उत्पादक संगठन', 'स्वयं सहायता समूह', 'किसान उत्पादक संगठन है', 'शेतकरी उत्पादक संस्था', 'स्वयं सहायता गट',
    'farmer producer organisation', 'FPO', 'self help group', 'kisan utpadak sangathan', 'co-operative society',
    'ರೈತ ಉತ್ಪಾದಕ ಸಂಸ್ಥೆ', 'உழவர் உற்பத்தியாளர் அமைப்பு', 'రైతు ఉత్పత్తిదారు సంఘం', 'কৃষক উৎপাদক সংগঠন', 'ખેડૂત ઉત્પાદક સંગઠન', 'കർഷക ഉൽപാദക സംഘടന', 'ਕਿਸਾਨ ਉਤਪਾਦਕ ਸੰਗਠਨ', 'ଚାଷୀ ଉତ୍ପାଦକ ସଂଗଠନ',
  ])('%s', (phrase) => {
    const r = parseOwnerAnswer(phrase);
    expect(r.kind).toBe('matched');
    expect((r as { category?: string }).category).toBe('SHG / FPO / Cooperative');
  });
});
