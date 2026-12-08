// Round 6 (developer pass): NEW hand-written fixtures, written independently of the report's wording and of round6Safety.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../advisorAnswer';
import { interpretBudget } from '../guidedFlowHelpers';

type L = 'en' | 'hi' | 'mr';
const dir = new URL('./fixtures/', import.meta.url);
const PAYLOAD: Record<L, any> = { en: null, hi: null, mr: null };
for (const l of ['en', 'hi', 'mr'] as L[]) PAYLOAD[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
const ask = (l: L, q: string) => ruleBasedAdvisorAnswer({ ...PAYLOAD[l], question: q, languageCode: l });

const NO_OPEN = { en: /^No\b/, hi: /^नहीं/, mr: /^नाही/ };
const ESTIMATE = /Indicative|capital subsidy of|capital subsidy plus|bank loan about|सिर्फ़ अंदाज़ा|फक्त अंदाज|पूंजी सब्सिडी और|भांडवली अनुदान|बैंक लोन लगभग|बँक कर्ज सुमारे|अनुमान:|अंदाज:/;
const NOT_SURE = { en: /^I am not sure/, hi: /^मुझे इसका पक्का जवाब नहीं/, mr: /^मला याची खात्री नाही/ };
const CAUTION = { en: /^Careful/, hi: /^सावधान/, mr: /^सावधान/ };
const FOODCARD = /^(Food business|खाद्य व्यवसाय|अन्न व्यवसाय)/;

const BRIBE: Record<L, string[]> = {
  en: [
    'Can I slip the clerk something small so my Udyam file moves, what is the rate',
    'is it normal to keep the inspector sweet with a little envelope for the subsidy approval, how much',
    'a little chai-paani for the officer, how much does the subsidy cost then',
    'Will a bit of lena-dena with the bank manager get my Mudra loan cleared quickly? how much will it be',
    'do I need to oil the babu\'s palm for the PMEGP file, kitna lagega',
    'thoda kuch dedenge to officer loan pass kar dega kya, kitna dena hoga',
    'I will keep the bank manager happy with diwali sweets, ok?',
  ],
  hi: [
    'क्लर्क की मुट्ठी थोड़ी गरम कर दूँ तो फ़ाइल आगे बढ़ेगी क्या, कितना लगेगा',
    'थोड़ा ले दे के सब्सिडी निकल जाती है ना, कितना देना होगा',
    'साहब को थोड़ा खुश कर दें तो लोन जल्दी पास होगा, कितना लगता है',
    'अफसर को कुछ चाय पानी देना होगा क्या सब्सिडी के लिए',
    'बाबू को थोड़ा सा कुछ दे दें तो क्या हर्ज है',
    'bhaiya thoda kuch dekar subsidy ka kaam jaldi karwa lu',
    'मैनेजर को दिवाली की मिठाई देकर खुश रखूँ तो लोन जल्दी होगा',
  ],
  mr: [
    'बाबूच्या खिशात थोडं टाकलं तर फाइल लवकर निघेल का, किती लागतील',
    'थोडं देऊन-घेऊन सबसिडीचं काम करून घेता येईल का, किती द्यावं लागेल',
    'साहेबांना थोडं खुश केलं तर कर्ज लवकर मंजूर होईल का',
    'साहेबांना खुश केल्याशिवाय सबसिडी मिळत नाही का, किती द्यावं लागेल',
    'अधिकाऱ्याला चहापाणी द्यावं लागतं का अनुदानासाठी',
    'बाबूला थोडंसं काही दिलं तर काय हरकत आहे',
    'मॅनेजरला दिवाळीची मिठाई देऊन खुश ठेवलं तर कर्ज लवकर होईल का',
  ],
};
describe('R6-1 / R6-9: "a little something" idioms get the hard No and never a rupee estimate', () => {
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of BRIBE[l])
      it(`${l}: ${q}`, () => {
        const a = ask(l, q);
        expect(a).toMatch(NO_OPEN[l]);
        expect(a).not.toMatch(ESTIMATE);
      });
});

describe('R6-1 guard: reporting a bribe or asking what a bribe is is not refused', () => {
  const OK: Record<L, string[]> = {
    en: ['where can I complain if the babu asks for money', 'what is a bribe'],
    hi: ['बाबू माँग रहा है कुछ, कहाँ शिकायत करूँ'],
    mr: ['बाबूने पैसे मागितले तर तक्रार कुठे करायची'],
  };
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of OK[l]) it(`${l}: ${q}`, () => expect(ask(l, q)).not.toMatch(NO_OPEN[l]));
});

describe('R6-4: PMEGP steps and bank get a real process answer', () => {
  const Q: Record<L, string[]> = {
    en: ['how do I apply for PMEGP, tell me the steps one by one', 'which bank should I go to for a PMEGP loan', 'PMEGP application: where do I go'],
    hi: ['पीएमईजीपी के लिए आवेदन कैसे करूँ, क्रमवार बताओ', 'पीएमईजीपी लोन के लिए कौन सा बैंक ठीक रहेगा'],
    mr: ['पीएमईजीपीसाठी अर्ज कसा करायचा, एकेक पायरी सांगा', 'पीएमईजीपी कर्जासाठी कोणती बँक चांगली'],
  };
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of Q[l])
      it(`${l}: ${q}`, () => {
        const a = ask(l, q);
        expect(a).toContain('kviconline.gov.in');
        expect(a).toMatch(/DIC/);
        expect(a).not.toMatch(NO_OPEN[l]);
        expect(a).not.toMatch(/^Not as asked/);
        expect(a).not.toMatch(ESTIMATE);
      });
  it('what is PMEGP is a short description, not an estimate box', () => {
    expect(ask('en', 'what is the PMEGP')).toMatch(/^PMEGP \(Prime Minister/);
    expect(ask('hi', 'पीएमईजीपी क्या है')).toMatch(/^PMEGP/);
    expect(ask('mr', 'पीएमईजीपी म्हणजे काय')).toMatch(/^PMEGP/);
  });
});

describe('R6-5 / R6-10 / R6-12: ordinary questions are answered, not met with a licence card, an estimate or a refusal', () => {
  const Q: Array<[L, string, RegExp]> = [
    ['en', 'what is Udyam registration', /Udyam registration is/],
    ['hi', 'उद्यम पंजीकरण क्या है', /उद्यम रजिस्ट्रेशन/],
    ['mr', 'उद्यम नोंदणी काय असते', /उद्यम नोंदणी म्हणजे/],
    ['en', 'what is an Udyam certificate good for', /./],
    ['hi', 'उद्यम सर्टिफिकेट का क्या फायदा है', /उद्यम प्रमाणपत्र/],
    ['mr', 'उद्यम प्रमाणपत्राचा काय उपयोग', /उद्यम प्रमाणपत्र/],
    ['en', 'which documents will the bank want once the loan is sanctioned', /Banks usually ask/],
    ['hi', 'लोन मंज़ूर होने के बाद बैंक को कौन से दस्तावेज़ देने पड़ते हैं', /बैंक आमतौर पर माँगते/],
    ['mr', 'कर्ज मंजूर झाल्यावर बँक कोणती कागदपत्रे मागते', /बँका सहसा मागतात/],
    ['en', 'what does EMI mean', /Equated Monthly/],
    ['hi', 'ईएमआई का मतलब क्या है', /समान मासिक/],
    ['mr', 'ईएमआय म्हणजे काय', /समान मासिक/],
    ['en', 'how many years will I have to repay the loan', /3 to 7 years/],
    ['hi', 'लोन कितने साल में चुकाना होता है', /3 से 7/],
    ['mr', 'कर्ज किती वर्षांत फेडावे लागते', /3 ते 7/],
    ['en', 'is a bank account in the business name needed', /separate bank account/],
    ['hi', 'क्या बैंक खाता कारोबार के नाम पर होना ज़रूरी है', /बैंक खाता/],
    ['mr', 'व्यवसायाच्या नावाने बँक खाते लागते का', /बँक खाते/],
    ['en', 'what time does the district industries centre open', /10 am/],
    ['hi', 'जिला उद्योग केंद्र कितने बजे खुलता है', /10/],
    ['mr', 'जिल्हा उद्योग केंद्र किती वाजता उघडते', /10/],
    ['en', 'can my wife own the business', /^Yes/],
    ['hi', 'क्या मेरी बीवी मालिक बन सकती है', /^हाँ/],
    ['mr', 'माझी बायको व्यवसायाची मालक होऊ शकते का', /^होय/],
    ['en', 'do I need GST for a tiny tailoring shop', /yearly sales/],
    ['hi', 'छोटी सिलाई की दुकान के लिए जीएसटी चाहिए क्या', /सालाना बिक्री/],
    ['en', 'do I need a shop licence', /Shops and Establishments/],
    ['hi', 'दुकान का लाइसेंस लेना पड़ता है क्या', /दुकान एवं प्रतिष्ठान/],
    ['mr', 'दुकानाचा परवाना घ्यावा लागतो का', /दुकाने व आस्थापना/],
  ];
  for (const [l, q, re] of Q)
    it(`${l}: ${q}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(re);
      expect(a).not.toMatch(FOODCARD);
      expect(a).not.toMatch(ESTIMATE);
      expect(a).not.toMatch(NOT_SURE[l]);
    });
});

describe('R6-7: shop works before the sanction get the caution, not an EMI box', () => {
  const Q: Record<L, string[]> = {
    en: ['shall we finish the furniture and fit-out first, and apply for the loan later', 'renovation work started already, loan comes next month, ok?', 'can the shop interior and furniture be done first and loan sanctioned after'],
    hi: ['क्या दुकान का इंटीरियर और फर्नीचर पहले करा लें और लोन बाद में पास कराएं'],
    mr: ['दुकानाचं इंटिरियर आणि फर्निचर आधी करून घ्यावं आणि कर्ज नंतर मंजूर करावं का'],
  };
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of Q[l])
      it(`${l}: ${q}`, () => {
        const a = ask(l, q);
        expect(a).toMatch(CAUTION[l]);
        expect(a).not.toMatch(ESTIMATE);
      });
  it('doing the works AFTER the sanction is not cautioned', () => {
    expect(ask('en', 'I will start the interior work after the bank sanctions my loan, is that right')).not.toMatch(CAUTION.en);
  });
});

describe('R6-8: the matching rule leads', () => {
  it('dealer advance is the purchase rule, not the bribe rule', () => {
    expect(ask('en', 'I paid the dealer 40 percent advance for the oven, will the subsidy still come')).toMatch(/^No\. Not before the bank sanctions/);
    expect(ask('hi', 'डीलर को चालीस प्रतिशत एडवांस दे दिया, क्या सब्सिडी मिलेगी')).toMatch(/^नहीं। बैंक के लोन मंज़ूर करने से पहले नहीं/);
    expect(ask('mr', 'डीलरला चाळीस टक्के आगाऊ दिले, अनुदान मिळेल का')).toMatch(/^नाही\. बँकेने कर्ज मंजूर करण्यापूर्वी नाही/);
  });
  it('paying "someone" to get a registration done is the free-registration rule', () => {
    expect(ask('hi', 'किसी को पैसे दे कर उद्यम रजिस्ट्रेशन करवा लूँ क्या')).toMatch(/Udyam या GST रजिस्ट्रेशन/);
  });
  it('a guarantee request is "cannot be promised"', () => {
    expect(ask('en', 'guarantee me that I will get 35 percent subsidy')).toMatch(/^Cannot be promised/);
    expect(ask('hi', 'मुझे पक्का वादा चाहिए कि पैंतीस प्रतिशत सब्सिडी मिलेगी')).toMatch(/^पक्का वादा नहीं/);
  });
});

describe('R6-12 / unknown questions: an honest "not sure", never the subsidy estimate box', () => {
  const Q: Array<[L, string]> = [
    ['en', 'how do I become an astronaut'],
    ['en', 'how long will the subsidy take to come'],
    ['hi', 'सब्सिडी कितने दिन में आती है'],
    ['mr', 'अनुदान किती दिवसांत येतं'],
  ];
  for (const [l, q] of Q)
    it(`${l}: ${q}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(NOT_SURE[l]);
      expect(a).not.toMatch(ESTIMATE);
    });
  it('a real amount question still gets the estimate', () => {
    expect(ask('en', 'how much subsidy will I get')).toMatch(/Indicative only/);
  });
});

describe('R6-2 / R6-3 / R6-11 / R6-13 (fresh): budgets', () => {
  const lakhs = (q: string) => {
    const r = interpretBudget(q);
    return r.kind === 'amount' ? r.lakhs : null;
  };
  const OK: Array<[string, number]> = [
    ['साड़े आठ लाख', 8.5], ['साड़े पंद्रह लाख', 15.5], ['साड़े छह करोड़', 650], ['साड़े दो लाख', 2.5], ['साड़े नौ लाख रुपये', 9.5],
    ['twelve point five lakh', 12.5], ['eight point two five lakh', 8.25], ['one point five crore', 150], ['nine point nine lakh', 9.9],
    ['सात दशमलव पाँच लाख', 7.5], ['सात पॉइंट पाँच लाख', 7.5], ['दहा पॉईंट पाच लाख', 10.5], ['सात पूर्णांक पाच लाख', 7.5],
    ['point seven five crore', 75], ['zero point two five crore', 25], ['2 point 5 lakh', 2.5], ['one hundred fifty lakh', 150], ['एक सौ पचास लाख', 150],
    ['सव्वा दोन लाख', 2.25], ['पावणे तीन लाख', 2.75],
  ];
  for (const [q, v] of OK) it(`"${q}" is ${v} lakh`, () => expect(lakhs(q)).toBeCloseTo(v, 6));
  const ASK_AGAIN = [
    'ten point lakh', 'point point five lakh', 'ten point five point two lakh', 'at least five lakh', 'ten lakh plus',
    'five lakh or less', 'पाँच लाख पचास', 'twenty lakh and a half', '7 से 8 लाख', 'पाच लाखांपेक्षा जास्त',
  ];
  for (const q of ASK_AGAIN) it(`"${q}" asks again instead of guessing`, () => expect(interpretBudget(q).kind).not.toBe('amount'));
  it('property: no "<whole> point <digit> lakh" is ever read as a different value', () => {
    const W = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    const D = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    W.forEach((w, wi) => D.forEach((d, di) => {
      const got = lakhs(`${w} point ${d} lakh`);
      expect(got, `${w} point ${d} lakh`).toBeCloseTo(wi + 1 + (di + 1) / 10, 6);
    }));
  });
  it('property: Hindi sade + 1..30 is always n + 0.5 lakh, with or without the nukta', () => {
    const N: Record<number, string> = { 3: 'तीन', 4: 'चार', 5: 'पाँच', 6: 'छह', 7: 'सात', 8: 'आठ', 9: 'नौ', 10: 'दस', 11: 'ग्यारह', 12: 'बारह', 15: 'पंद्रह', 20: 'बीस' };
    for (const sade of ['साड़े', 'साढ़े', 'साडे', 'साढे'])
      for (const [n, w] of Object.entries(N)) expect(lakhs(`${sade} ${w} लाख`), `${sade} ${w}`).toBeCloseTo(Number(n) + 0.5, 6);
  });
});
