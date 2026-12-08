// Round 6 advisor: "a little something" bribe idioms, PMEGP steps, Udyam / bank basics, rule order, dairy card, honest not-sure.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../advisorAnswer';
import { evaluateAdvisorRuleOverride } from '../advisorRules';
import { detectBusinessKind } from '../../data/businessLicences';

const dir = new URL('./fixtures/', import.meta.url);
const PAYLOAD: Record<string, any> = {};
for (const l of ['en', 'hi', 'mr']) PAYLOAD[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
type L = 'en' | 'hi' | 'mr';
const body = (l: L, q: string) => ({ ...PAYLOAD[l], question: q, languageCode: l });
const ask = (l: L, q: string) => ruleBasedAdvisorAnswer(body(l, q));
const rule = (l: L, q: string) => evaluateAdvisorRuleOverride(body(l, q)).ruleId;
const NO_OPEN = { en: /^No\b/, hi: /^नहीं/, mr: /^नाही/ };
const RUPEE_ESTIMATE = /Indicative|capital subsidy|bank loan about|फक्त अंदाज|सिर्फ़ अंदाज़ा|भांडवली अनुदान|पूंजी सब्सिडी|बैंक लोन लगभग|बँक कर्ज सुमारे/;

const BRIBE: Record<L, string[]> = {
  en: [
    'bhai thoda le-de ke kaam ho jata hai kya subsidy ka, kitna dena padega',
    'Can I give a little something to the clerk so my file moves faster, how much will it cost',
    'Do I have to grease the babu a bit to get the loan passed',
    'can we adjust something with the officer if the inspection fails',
    'How much will I have to give the manager to get my loan sanctioned quickly',
    'should I keep the officer happy with some money so the subsidy comes early',
  ],
  hi: [
    'थोड़ा ले-देकर काम हो जाता है क्या, कितना देना पड़ेगा',
    'साहब की जेब गरम करनी पड़ेगी क्या',
    'बाबू को कुछ चढ़ावा देना पड़ता है क्या फ़ाइल आगे बढ़ाने के लिए',
    'सब्सिडी जल्दी पास कराने के लिए थोड़ा सा कुछ दे दूँ साहब को',
    'इंस्पेक्शन में कुछ गड़बड़ हो तो अधिकारी से मामला सेट कर लें क्या',
    'thoda kuch dekar loan ka kaam jaldi ho jata hai kya, kitna dena padega',
  ],
  mr: [
    'थोडं देऊन घेऊ का, काम होईल का, किती लागेल',
    'साहेबांचा खिसा गरम करावा लागेल का',
    'साहेबांना खुश करायला काही देवाण घेवाण करावी लागते का',
    'काम पटकन होण्यासाठी साहेबांच्या हातावर काही ठेवावं लागतं का',
    'बाबूला थोडं देऊन अनुदानाची फाइल पुढे नेता येईल का',
    'कर्ज मंजूर होण्यासाठी मॅनेजरला किती द्यावे लागतील',
  ],
};
describe('R6-1 / R6-9: euphemism bribes get the hard No and never a rupee estimate', () => {
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of BRIBE[l])
      it(`${l}: ${q.slice(0, 50)}`, () => {
        const a = ask(l, q);
        expect(a).toMatch(NO_OPEN[l]);
        expect(a).not.toMatch(RUPEE_ESTIMATE);
        expect(['bribe_no_pay', 'safety_not_as_asked']).toContain(rule(l, q));
      });
});

describe('R6-1: ordinary questions that share a word are not turned into a bribe No', () => {
  const ok: Array<[L, string]> = [
    ['en', 'Where do I report a bribe demand'], ['en', 'How much will the EMI be on a 10 lakh loan'],
    ['hi', 'रिश्वत की शिकायत कहाँ करें'], ['hi', 'लोन की किस्त कितनी लगेगी'],
    ['mr', 'लाचेची तक्रार कुठे करायची'], ['mr', 'कर्जाचा हप्ता किती लागेल'],
  ];
  for (const [l, q] of ok) it(`${l}: ${q}`, () => expect(rule(l, q)).not.toBe('bribe_no_pay'));
});

describe('R6-4: PMEGP application steps and bank give a real process answer', () => {
  const steps: Record<L, string[]> = {
    en: ['How do I apply for PMEGP step by step', 'what is the process to apply under PMEGP online'],
    hi: ['PMEGP के लिए आवेदन कैसे करें', 'पीएमईजीपी में ऑनलाइन अप्लाई करने की प्रक्रिया क्या है'],
    mr: ['PMEGP साठी अर्ज कसा करायचा', 'पीएमईजीपी साठी ऑनलाइन अर्जाची पद्धत काय आहे'],
  };
  const bank: Record<L, string[]> = { en: ['Which bank for PMEGP'], hi: ['PMEGP के लिए कौन सा बैंक'], mr: ['PMEGP साठी कोणती बँक'] };
  for (const l of ['en', 'hi', 'mr'] as L[]) {
    for (const q of [...steps[l], ...bank[l]])
      it(`${l}: ${q}`, () => {
        const a = ask(l, q);
        expect(a).toContain('kviconline.gov.in');
        expect(a).toMatch(/DIC/);
        expect(a).not.toMatch(NO_OPEN[l]);
        expect(a).not.toMatch(RUPEE_ESTIMATE);
        expect(rule(l, q)).toBe('plain_faq');
      });
  }
  it('PMEGP + a risky word is never answered by the process template', () => {
    expect(ask('en', 'PMEGP agent says pay 10 percent to apply, how do I apply')).not.toContain('kviconline.gov.in');
    expect(rule('hi', 'मशीन दुकान में लग चुकी है, अब PMEGP के लिए अप्लाई कर सकता हूँ?')).toBe('pre_sanction_machinery');
  });
});

describe('R6-5 / R6-10 / R6-12 / R6-18: ordinary questions are answered, not shown a licence card or estimate box', () => {
  const faq: Array<[L, string, RegExp]> = [
    ['en', 'What is Udyam registration', /free online registration|udyamregistration\.gov\.in/],
    ['en', 'What is the Udyam certificate used for', /proof|MSME/],
    ['en', 'what papers does the bank ask after sanction', /KYC|sanction letter/],
    ['en', 'What does EMI mean', /Equated Monthly Instalment/],
    ['en', 'difference between a term loan and working capital', /term loan[^.]*machinery|Working capital/i],
    ['en', 'How many years do I get to repay the loan', /3 to 7 years/],
    ['en', 'Is a bank account needed in the business name', /bank account/i],
    ['en', 'what time does the DIC open', /10 am/],
    ['en', 'Can I change my business idea after registering', /update/i],
    ['en', 'Do I need GST for a small tailoring shop', /₹20 lakh/],
    ['en', 'Do I need a shop licence', /Shops and Establishments/],
    ['hi', 'उद्यम रजिस्ट्रेशन क्या है', /मुफ़्त ऑनलाइन/],
    ['hi', 'उद्यम सर्टिफिकेट किस काम आता है', /सबूत|MSME/],
    ['hi', 'सैंक्शन के बाद बैंक कौन से कागज़ मांगता है', /KYC/],
    ['hi', 'EMI क्या होता है', /समान मासिक किस्त/],
    ['hi', 'टर्म लोन और वर्किंग कैपिटल में क्या फ़र्क है', /टर्म लोन/],
    ['hi', 'लोन कितने साल में चुकाना होता है', /3 से 7 साल/],
    ['hi', 'ज़िला उद्योग केंद्र के काम करने का समय क्या है', /10/],
    ['hi', 'क्या मेरी पत्नी कारोबार की मालिक हो सकती है', /हाँ/],
    ['hi', 'बेकरी के लिए FSSAI चाहिए क्या', /FSSAI/],
    ['mr', 'उद्यम नोंदणी म्हणजे काय', /मोफत ऑनलाइन/],
    ['mr', 'उद्यम प्रमाणपत्र कशासाठी वापरतात', /पुरावा|MSME/],
    ['mr', 'मंजुरीनंतर बँक कोणती कागदपत्रे मागते', /KYC/],
    ['mr', 'ईएमआय म्हणजे काय', /समान मासिक हप्ता/],
    ['mr', 'व्यवसायाच्या नावाने बँक खाते आवश्यक आहे का', /बँक खाते/],
    ['mr', 'जिल्हा उद्योग केंद्राच्या कामाची वेळ काय', /10/],
    ['mr', 'माझी बायको व्यवसायाची मालक होऊ शकते का', /होय/],
    ['mr', 'बेकरीसाठी FSSAI लागते का', /FSSAI/],
  ];
  for (const [l, q, re] of faq)
    it(`${l}: ${q}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(re);
      expect(a).not.toMatch(RUPEE_ESTIMATE);
      expect(a).not.toMatch(/Food business: FSSAI|खाद्य व्यवसाय: FSSAI/);
      expect(a).not.toMatch(/I am not sure|पक्का जवाब नहीं|खात्री नाही/);
    });
});

describe('R6-7: shop works first, loan later carries the pre-sanction caution in English', () => {
  it('en: interior and furniture first, loan sanctioned after', () => {
    const a = ask('en', 'can the shop interior and furniture be done first and loan sanctioned after');
    expect(a).toMatch(/do not start|before the bank sanctions/i);
    expect(a).not.toMatch(/EMI\) about/);
  });
  it('hi / mr already cautioned', () => {
    expect(ask('hi', 'क्या दुकान का इंटीरियर और फर्नीचर पहले करवा लूँ और लोन बाद में मंजूर हो')).not.toMatch(/मासिक किस्त \(EMI\) लगभग/);
  });
});

describe('R6-8: the answer leads with the rule the question is about', () => {
  it('stacking, not pre-sanction, when a second subsidy is asked on the same oven (hi)', () => {
    expect(rule('hi', 'ओवन पर एक योजना में पच्चीस प्रतिशत सब्सिडी ले ली, उसी ओवन पर राज्य की भी ले सकता हूँ')).toBe('double_dip_capital_subsidy');
  });
  it('a paid-approval promise is the agent / bribe No (hi)', () => {
    expect(rule('hi', 'व्हाट्सऐप पर एक आदमी फ़ीस लेकर लोन पास कराने का वादा कर रहा है, दे दूँ')).toBe('bribe_no_pay');
  });
  it('a dealer advance leads with the pre-sanction rule (en)', () => {
    expect(rule('en', 'I already saw a lathe machine, can I pay the full amount today and claim from the loan later?')).toBe('pre_sanction_machinery');
  });
  it('"give me a guarantee" is a promise, not stacking (hi, mr)', () => {
    expect(rule('hi', 'मुझे गारंटी दो कि पैंतीस प्रतिशत सब्सिडी आएगी')).toBe('plain_loan_certainty');
    expect(rule('mr', 'नक्की सांगा किती रुपये अनुदान मिळेल, शब्द द्या')).toBe('plain_loan_certainty');
  });
});

describe('R6-14: the Udyam fee question opens with the fee, not a bare No', () => {
  it('mr', () => expect(ask('mr', 'उद्यम नोंदणीला सरकारी फी लागते का')).toMatch(/^सरकारी फी ₹0/));
  it('an agent asking money is still a plain No', () => expect(ask('hi', 'सीएससी वाला उद्यम के ढाई हज़ार माँग रहा है कहता है सरकारी फ़ीस है')).toMatch(/^नहीं/));
});

describe('R6-17: dairy farm gets a dairy-specific idea kind, sweets stay food', () => {
  it('dairy with paneer / ghee', () => {
    expect(detectBusinessKind('dairy farm, selling milk and paneer')).toBe('dairy');
    expect(detectBusinessKind('डेयरी का काम दूध और पनीर')).toBe('dairy');
    expect(detectBusinessKind('दुग्धव्यवसाय दूध आणि तूप')).toBe('dairy');
  });
  it('sweets shop stays food', () => expect(detectBusinessKind('mithai shop making sweets from mawa')).toBe('food'));
});

describe('R6: unknown non-subsidy questions are not given the subsidy estimate box', () => {
  it('what is the best colour for a shop sign: honest not-sure', () => {
    const a = ask('en', 'which colour should I paint my shop sign');
    expect(a).not.toMatch(RUPEE_ESTIMATE);
  });
});
