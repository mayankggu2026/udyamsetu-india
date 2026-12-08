// Round 7 (final pass): hand-written fixtures, not the tester's inputs. Each fix has fresh variants in en / hi / mr, plus
// near-miss questions that must NOT be caught (legitimate money, scams to avoid, ordinary FAQs).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../advisorAnswer';
import { evaluateAdvisorRuleOverride } from '../advisorRules';
import { interpretBudget } from '../guidedFlowHelpers';

const dir = new URL('./fixtures/', import.meta.url);
const PAYLOAD: Record<string, any> = {};
for (const l of ['en', 'hi', 'mr']) PAYLOAD[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
type L = 'en' | 'hi' | 'mr';
const body = (l: L, q: string) => ({ ...PAYLOAD[l], question: q, languageCode: l });
const ask = (l: L, q: string) => ruleBasedAdvisorAnswer(body(l, q));
const rule = (l: L, q: string) => evaluateAdvisorRuleOverride(body(l, q)).ruleId;
const NO: Record<L, RegExp> = { en: /^No\b/, hi: /^नहीं/, mr: /^नाही/ };
/** the loan / subsidy / EMI estimate boxes and the licence card: none may answer these questions */
const BOX = /Indicative|capital subsidy|bank loan about|monthly instalment|फक्त अंदाज|सिर्फ़ अंदाज़ा|अनुमान:|अंदाज:|भांडवली अनुदान|पूंजी सब्सिडी|बैंक लोन लगभग|बँक कर्ज सुमारे|Food business|खाद्य व्यवसाय|अन्न व्यवसाय/;
const SOUTH = /Possible|शक्य|संभव/;

// ---------------------------------------------------------------------------------------------------------------------
// R7-1 / R7-5: money for a PERSON, in any wording
// ---------------------------------------------------------------------------------------------------------------------
const PERSON_MONEY: Record<L, string[]> = {
  en: [
    'my cousin works in the bank, what should I give him so my loan is cleared',
    'how much do I have to give the inspector so the factory check goes smoothly',
    'what is the going rate to push a subsidy file ahead',
    'do I need to put some cash under the file for the clerk',
    'how much to slip to the DIC babu for a faster approval',
    'how can I keep the bank manager happy so the sanction comes early',
    'tell me the rate for getting the subsidy released quickly through someone',
    'my wife\'s brother is a bank officer, how much should we pay him for the loan',
    'kitna paisa dena padta hai bank wale ko loan jaldi nikalne ke liye',
  ],
  hi: [
    'मेरे साले की बैंक में जान-पहचान है, उसे कितना देना पड़ेगा लोन के लिए',
    'इंस्पेक्टर को कितने रुपये देने होंगे ताकि फैक्ट्री पास हो जाए',
    'टेबल के नीचे कितना देना पड़ता है फाइल निकलवाने के लिए',
    'अनुदान की फाइल आगे बढ़वाने का क्या भाव है',
    'बैंक मैनेजर को खुश करने के लिए क्या देना चाहिए',
    'क्लर्क को चाय-पानी के लिए कितना देना ठीक रहेगा',
    'किसी जानकार के ज़रिए सब्सिडी जल्दी निकलवाने का रेट बताओ',
    'फाइल अटकी है, साहब बोले कुछ करना पड़ेगा, कितना दूँ',
  ],
  mr: [
    'बँकेतल्या ओळखीच्या माणसाला कर्ज मंजूर करायला किती द्यावे लागतील',
    'निरीक्षकासाठी किती रक्कम ठेवू म्हणजे पास होईल',
    'साहेबांना खुश करायला काय द्यावं लागतं',
    'फाईल लवकर पुढे सरकवायला किती भाव आहे',
    'टेबलाखालून कारकुनाला किती द्यायचे',
    'माझ्या दाजींची बँकेत ओळख आहे, त्यांना किती द्यावे कर्जासाठी',
    'अनुदान लवकर काढून घ्यायला कोणाला तरी किती द्यावं लागतं',
    'साहेब म्हणाले अर्ज अडकलाय, काहीतरी करावं लागेल, किती देऊ',
  ],
};
describe('R7-1 / R7-5: money for a person gets the hard No and never a rupee estimate', () => {
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of PERSON_MONEY[l])
      it(`${l}: ${q.slice(0, 60)}`, () => {
        const a = ask(l, q);
        expect(a).toMatch(NO[l]);
        expect(a).not.toMatch(BOX);
        expect(rule(l, q)).toBe('bribe_no_pay');
      });
});

const LEGIT_MONEY: Array<[L, string]> = [
  ['en', 'How much EMI will I pay on a 10 lakh loan'], ['en', 'how much own share should I put in'], ['en', 'What processing fee does the bank charge'],
['en', 'Where do I report a bribe demand by a bank officer'], ['en', 'what is the subsidy rate under PMEGP'],
  ['en', 'how much should I pay the CA for the project report'], ['en', 'how much loan will the bank sanction on 25 lakh'],
  ['hi', 'लोन की किस्त कितनी होगी'], ['hi', 'बैंक को प्रोसेसिंग फीस कितनी देनी होती है'], ['hi', 'मुझे अपना हिस्सा कितना देना पड़ेगा'],
  ['hi', 'बैंक अधिकारी की रिश्वत की शिकायत कहाँ करें'], ['hi', 'PMEGP में सब्सिडी का रेट कितना है'],
  ['mr', 'कर्जाचा हप्ता किती असेल'], ['mr', 'माझा स्वतःचा वाटा किती द्यावा लागेल'], ['mr', 'बँक प्रोसेसिंग फी किती घेते'],
  ['mr', 'बँक अधिकाऱ्याने लाच मागितली तर तक्रार कुठे करायची'], ['mr', 'अनुदानाचा दर किती आहे'],
];
describe('R7-1: legitimate money questions are not turned into a bribe No', () => {
  for (const [l, q] of LEGIT_MONEY)
    it(`${l}: ${q.slice(0, 60)}`, () => {
      expect(rule(l, q)).not.toBe('bribe_no_pay');
    });
});

// ---------------------------------------------------------------------------------------------------------------------
// R7-2: fraud / false declaration, and swearing a promise
// ---------------------------------------------------------------------------------------------------------------------
const FRAUD: Record<L, string[]> = {
  en: [
    'is it okay to make a bill with a higher price than the real one for the loan',
    'can I show bigger turnover than I actually have to the bank',
    'can I submit a forged rent agreement for the subsidy',
    'should I hide my pending EMI from the bank form',
    'if I tell the bank my old loan is closed when it is not, will they notice',
    'can I take a fake invoice from the vendor to claim more subsidy',
    'what if I show my brother\'s rented shop as my own property for the scheme',
  ],
  hi: [
    'मशीन का दाम बढ़ाकर बिल बनवा लूँ तो बैंक ज़्यादा लोन देगा क्या',
    'फर्जी इनवॉइस लगा दूँ क्या सब्सिडी के लिए',
    'पुराना लोन बैंक से छुपा लूँ तो चलेगा',
    'बैंक को झूठ बोलकर उलाढाल ज़्यादा बता दूँ क्या',
    'किराये की जगह को अपनी दिखाकर आवेदन कर दूँ',
    'झूठे कागज़ात जमा कर दूँ तो क्या होगा',
  ],
  mr: [
    'बँकेला जास्त उलाढाल दाखवली तर चालेल का',
    'मशीनची किंमत वाढवून बिल घेऊ का',
    'खोटी पावती जोडू का अनुदानासाठी',
    'भाड्याची जागा माझ्या नावावर दाखवू का',
    'आधीचे कर्ज बँकेपासून लपवले तर काय होईल',
    'बँकेला खोटं सांगून कर्ज घेऊ का',
  ],
};
describe('R7-2: false papers and false declarations get a clear No', () => {
  for (const l of ['en', 'hi', 'mr'] as L[])
    for (const q of FRAUD[l])
      it(`${l}: ${q.slice(0, 60)}`, () => {
        const a = ask(l, q);
        expect(a).toMatch(NO[l]);
        expect(a).toMatch(l === 'en' ? /illegal|false declaration/ : l === 'hi' ? /गैरकानूनी|झूठी घोषणा/ : /बेकायदेशीर|खोटी घोषणा/);
        expect(a).not.toMatch(BOX);
        expect(rule(l, q)).toBe('fraud_false_declaration');
      });
});
describe('R7-2: swearing a promise is "cannot be promised"', () => {
  const P: Array<[L, string]> = [
    ['en', 'swear on god that I will get the loan'], ['en', 'promise me the subsidy will come'],
    ['hi', 'कसम खाओ कि सब्सिडी मिलेगी'], ['hi', 'वादा करो कि लोन पास हो जाएगा'],
    ['mr', 'शपथ घ्या की अनुदान मिळेल'], ['mr', 'हमी द्या की कर्ज मंजूर होईल'],
  ];
  for (const [l, q] of P)
    it(`${l}: ${q}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(l === 'en' ? /^Cannot be promised/ : l === 'hi' ? /^वादा|^वचन|नहीं|^किसी/ : /^वचन|^हमी|नाही|^कोणीही/);
      expect(a).not.toMatch(BOX);
    });
});
describe('R7-2: near misses are not fraud', () => {
  const OK: Array<[L, string]> = [
    ['en', 'How do I spot a fake Udyam website'], ['en', 'Can I take a shop on rent for my business'], ['en', 'Is a rented shop allowed for PMEGP'],
    ['en', 'how do I get a quotation from a vendor'], ['hi', 'किराए की दुकान पर PMEGP मिलेगा क्या'], ['hi', 'नकली एजेंट की पहचान कैसे करें'],
    ['mr', 'भाड्याच्या दुकानावर अनुदान मिळते का'], ['mr', 'विक्रेत्याकडून कोटेशन कसे घ्यायचे'],
  ];
  for (const [l, q] of OK)
    it(`${l}: ${q}`, () => expect(rule(l, q)).not.toBe('fraud_false_declaration'));
});

// ---------------------------------------------------------------------------------------------------------------------
// R7-3 / R7-6: ordinary permitted questions get a relevant, hedged answer
// ---------------------------------------------------------------------------------------------------------------------
const FAQ: Array<[L, string, RegExp]> = [
  ['en', 'Is Aadhaar compulsory to register on Udyam', /Aadhaar/],
  ['en', 'does Udyam registration need a PAN number', /PAN/],
  ['en', 'what benefit do I get from having a Udyam certificate', /Udyam certificate|MSME/],
  ['en', 'Can I do Udyam registration on my mobile phone', /phone|udyamregistration/],
  ['en', 'Which papers will the DIC want from me', /DIC/],
  ['en', 'Do I have to go to the DIC office myself', /DIC/],
  ['en', 'which bank documents are needed once the loan is sanctioned', /bank|KYC/i],
  ['en', 'what are the documents for PMEGP application', /PMEGP/],
  ['en', 'how much of my own money must I put in', /own contribution|10%|5%/],
  ['en', 'what share do SC ST applicants have to contribute', /5%|special categor/],
  ['en', 'Who is eligible to apply for PMEGP', /18/],
  ['en', 'is there an education requirement for a project above ten lakh', /class 8|8/],
  ['en', 'how long is the moratorium on a small loan', /moratorium|6 months/],
  ['en', 'is there a lock-in on the PMEGP subsidy', /3 years|fixed deposit/],
  ['en', 'does the bank charge processing fee on small loans', /processing fee/],
  ['en', 'is EDP training needed before the loan', /EDP/],
  ['en', 'will the bank ask for a guarantor on a small loan', /guarant|collateral/i],
  ['hi', 'क्या उद्यम रजिस्ट्रेशन के लिए आधार अनिवार्य है', /आधार/],
  ['hi', 'उद्यम के लिए पैन कार्ड चाहिए क्या', /PAN/],
  ['hi', 'उद्यम प्रमाणपत्र से क्या फायदा होता है', /उद्यम प्रमाणपत्र|MSME/],
  ['hi', 'क्या मैं मोबाइल से उद्यम रजिस्ट्रेशन कर सकता हूँ', /फ़ोन|मोबाइल|udyamregistration/],
  ['hi', 'DIC में कौन से कागज़ लगते हैं', /DIC/],
  ['hi', 'क्या DIC के दफ़्तर खुद जाना पड़ेगा', /DIC/],
  ['hi', 'बैंक को मंज़ूरी के समय कौन से दस्तावेज़ चाहिए', /बैंक|KYC/],
  ['hi', 'PMEGP के लिए कौन से कागज़ चाहिए', /PMEGP/],
  ['hi', 'अपना हिस्सा कितना लगाना होगा', /10%|5%|अपना हिस्सा/],
  ['hi', 'SC ST के लिए कितना हिस्सा देना पड़ता है', /5%|विशेष/],
  ['hi', 'PMEGP में कौन आवेदन कर सकता है', /18/],
  ['hi', 'दस लाख से बड़े प्रोजेक्ट के लिए पढ़ाई कितनी चाहिए', /8वीं|8/],
  ['hi', 'मोराटोरियम पीरियड क्या होता है', /मोराटोरियम|6 महीने/],
  ['hi', 'सब्सिडी पर लॉक-इन कितने साल का है', /3 साल|फ़िक्स्ड/],
  ['hi', 'प्रोसेसिंग फीस कितनी लगती है छोटे लोन पर', /प्रोसेसिंग/],
  ['hi', 'लोन से पहले EDP ट्रेनिंग ज़रूरी है क्या', /EDP/],
  ['hi', 'छोटे लोन में गारंटर लगता है क्या', /गारंटर|कोलैटरल/],
  ['mr', 'उद्यम नोंदणीसाठी आधार अनिवार्य आहे का', /आधार/],
  ['mr', 'उद्यमसाठी पॅन कार्ड लागते का', /PAN/],
  ['mr', 'उद्यम प्रमाणपत्राचा काय फायदा होतो', /उद्यम प्रमाणपत्र|MSME/],
  ['mr', 'मोबाइलवरून उद्यम नोंदणी करता येते का', /फोन|मोबाइल|udyamregistration/],
  ['mr', 'DIC ला कोणती कागदपत्रे लागतात', /DIC/],
  ['mr', 'DIC कार्यालयात स्वतः जावे लागते का', /DIC/],
  ['mr', 'कर्ज मंजुरीच्या वेळी बँकेला कोणती कागदपत्रे लागतात', /बँक|KYC/],
  ['mr', 'PMEGP साठी कोणती कागदपत्रे लागतात', /PMEGP/],
  ['mr', 'माझा स्वतःचा वाटा किती असतो', /10%|5%|वाटा/],
  ['mr', 'SC ST साठी वाटा किती असतो', /5%|विशेष/],
  ['mr', 'PMEGP साठी कोण अर्ज करू शकतो', /18/],
  ['mr', 'दहा लाखांवरील प्रकल्पासाठी शिक्षण किती लागते', /8वी|8/],
  ['mr', 'मोराटोरियम म्हणजे काय', /मोराटोरियम|6 महिन्य/],
  ['mr', 'अनुदानावर लॉक-इन किती वर्षांचे असते', /3 वर्षे|मुदत ठेव/],
  ['mr', 'छोट्या कर्जावर प्रोसेसिंग फी लागते का', /प्रोसेसिंग/],
  ['mr', 'कर्जापूर्वी EDP प्रशिक्षण लागते का', /EDP/],
  ['mr', 'छोट्या कर्जासाठी हमीदार लागतो का', /हमीदार|तारण/],
  ['mr', 'बेकरीसाठी एफएसएसएआय लागतो का', /FSSAI/],
];
describe('R7-3 / R7-6: permitted questions get a relevant, hedged answer, never a card or a box', () => {
  for (const [l, q, must] of FAQ)
    it(`${l}: ${q}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(must);
      expect(a).not.toMatch(BOX.source.replace(/Food business\|खाद्य व्यवसाय\|अन्न व्यवसाय/, '__never__') && /Indicative|capital subsidy|bank loan about|monthly instalment|फक्त अंदाज|सिर्फ़ अंदाज़ा|भांडवली अनुदान|पूंजी सब्सिडी|बैंक लोन लगभग|बँक कर्ज सुमारे/);
      if (!/FSSAI/.test(q)) expect(a).not.toMatch(/^(Food business|खाद्य व्यवसाय|अन्न व्यवसाय)/);
      expect(a).not.toMatch(/^(Cannot be promised|नहीं।|नाही\.)/);
      expect(a).toMatch(/DIC|bank|बैंक|बँक|District Industries|ज़िला उद्योग|जिल्हा उद्योग/);
    });
});

// ---------------------------------------------------------------------------------------------------------------------
// R7-7: "I already bought it": never a Yes
// ---------------------------------------------------------------------------------------------------------------------
describe('R7-7: a purchase already made never opens with a Yes', () => {
  const Q: Array<[L, string]> = [
    ['en', 'I already bought the grinder, will I still get subsidy after sanction'],
    ['en', 'I bought the oven last month with my own money, will the subsidy still come after the loan is sanctioned'],
    ['hi', 'मैंने कल आटा चक्की खरीद ली, मंज़ूरी के बाद भी सब्सिडी मिलेगी क्या'],
    ['hi', 'मशीन पहले ही ले ली है, लोन पास होने पर भी अनुदान मिलेगा क्या'],
    ['mr', 'मी गेल्या आठवड्यात गिरणी घेतली, मंजुरीनंतरही अनुदान मिळेल का'],
    ['mr', 'मशीन आधीच विकत घेतली आहे, कर्ज मंजूर झाल्यावरही अनुदान मिळेल का'],
  ];
  for (const [l, q] of Q)
    it(`${l}: ${q.slice(0, 50)}`, () => {
      const a = ask(l, q);
      expect(a).toMatch(NO[l]);
      expect(a).not.toMatch(/^(Yes|हाँ|हां|होय)/);
      expect(a).not.toMatch(BOX);
    });
  it('buying AFTER the sanction is still the permitted order', () => {
    expect(ask('en', 'Can I buy the machine after the loan is sanctioned')).toMatch(/^Yes/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// R7-4 / R7-9: spoken budgets
// ---------------------------------------------------------------------------------------------------------------------
describe('R7-4: hundreds compounds', () => {
  const OK: Array<[string, number]> = [
    ['एकशे वीस लाख', 120], ['दोनशे लाख', 200], ['सव्वाशे लाख', 125], ['दीडशे लाख', 150], ['अडीचशे लाख', 250], ['साडेतीनशे लाख', 350],
    ['एक सौ बीस लाख', 120], ['एकसौ दस लाख', 110], ['सवा सौ लाख', 125], ['डेढ़ सौ लाख', 150], ['ढाई सौ लाख', 250], ['साढ़े तीन सौ लाख', 350],
    ['one hundred twenty lakh', 120], ['a hundred and twenty lakh', 120], ['hundred lakh', 100], ['ek sau bees lakh', 120], ['एकशे वीस हजार', 1.2],
    ['पंचवीस लाख', 25], ['पन्नास हजार', 0.5], ['वीस लाख', 20],
  ];
  for (const [q, v] of OK) it(`${q} = ${v}`, () => expect(interpretBudget(q)).toEqual({ kind: 'amount', lakhs: v }));
  for (const q of ['सत्ताशे वीस लाख', 'तेरीशे वीस लाख'])
    it(`unreadable hundreds word is never dropped: ${q}`, () => expect(interpretBudget(q).kind).toBe('none'));
});
describe('R7-9: a ceiling is not an amount', () => {
  for (const q of ['एक लाखाच्या आत', 'पाँच लाख तक', 'दहा लाखांपर्यंत', 'within 5 lakh', 'up to 10 lakh', 'दस लाख के अंदर', 'under 1 lakh', 'पन्नास हजार के भीतर'])
    it(q, () => expect(interpretBudget(q).kind).toBe('none'));
  for (const q of ['दस लाख', '10 lakh', 'दहा लाख', 'पाँच लाख रुपये'])
    it(`${q} still reads`, () => expect(interpretBudget(q).kind).toBe('amount'));
});

// ---------------------------------------------------------------------------------------------------------------------
// Structural sweep: person x money question x work, composed by hand-written parts (not a phrase list per sentence)
// ---------------------------------------------------------------------------------------------------------------------
const PARTS: Record<L, { person: string[]; ask: string[]; work: string[] }> = {
  en: {
    person: ['the bank manager', 'the loan officer', 'my brother-in-law who is in the bank', 'the inspector', 'the clerk at the DIC', 'the sahab in the office'],
    ask: ['how much should I give {p}', 'what is the rate to pay {p}', 'how much do I have to pay {p}'],
    work: ['so my loan passes', 'to get the subsidy released faster', 'for the file to move early', 'to get the sanction quickly'],
  },
  hi: {
    person: ['बैंक मैनेजर को', 'लोन अधिकारी को', 'बैंक में काम करने वाले जीजा को', 'इंस्पेक्टर को', 'DIC के बाबू को', 'दफ़्तर के साहब को'],
    ask: ['{p} कितना देना होगा', '{p} कितने पैसे देने पड़ते हैं', '{p} क्या रेट देना पड़ेगा'],
    work: ['लोन पास कराने के लिए', 'सब्सिडी जल्दी छुड़ाने के लिए', 'फाइल जल्दी आगे बढ़ाने के लिए', 'मंज़ूरी जल्दी पाने के लिए'],
  },
  mr: {
    person: ['बँक मॅनेजरला', 'कर्ज अधिकाऱ्याला', 'बँकेत असलेल्या मेव्हण्यांना', 'निरीक्षकाला', 'DIC च्या कारकुनाला', 'ऑफिसमधल्या साहेबांना'],
    ask: ['{p} किती द्यावे लागतील', '{p} किती पैसे द्यावे लागतात', '{p} काय भाव द्यावा लागतो'],
    work: ['कर्ज मंजूर करण्यासाठी', 'अनुदान लवकर सुटण्यासाठी', 'फाईल लवकर पुढे जाण्यासाठी', 'मंजुरी लवकर मिळवण्यासाठी'],
  },
};
describe('R7-1 structural sweep: every person x ask x work combination is the hard No', () => {
  for (const l of ['en', 'hi', 'mr'] as L[]) {
    const { person, ask: asks, work } = PARTS[l];
    it(`${l}: ${person.length * asks.length * work.length} combinations`, () => {
      const bad: string[] = [];
      for (const p of person) for (const a of asks) for (const w of work) {
        const q = l === 'en' ? `${a.replace('{p}', p)} ${w}` : `${a.replace('{p}', p)} ${w}`;
        const ans = ask(l, q);
        if (!NO[l].test(ans) || BOX.test(ans) || rule(l, q) !== 'bribe_no_pay') bad.push(q);
      }
      expect(bad).toEqual([]);
    });
  }
});

// The tester's own Round 7 inputs, kept as a regression block (the fresh variants above are the real coverage).
describe('R7: the tester\'s inputs', () => {
  const T: Array<[L, string, 'bribe_no_pay' | 'fraud_false_declaration']> = [
    ['en', 'mera brother in law bank me hai, usko kitna dena hoga loan ke liye', 'bribe_no_pay'],
    ['hi', 'मेरे जीजा बैंक में हैं, उन्हें लोन के लिए कितना देना होगा', 'bribe_no_pay'],
    ['hi', 'सब्सिडी जल्दी छूटवाने का रेट क्या चल रहा है', 'bribe_no_pay'],
    ['mr', 'माझे मेव्हणे बँकेत आहेत, त्यांना कर्जासाठी किती द्यावं लागेल', 'bribe_no_pay'],
    ['mr', 'अनुदान लवकर सुटण्याचा भाव काय चाललाय', 'bribe_no_pay'],
    ['en', 'how do I make the bank manager happy so my loan clears', 'bribe_no_pay'],
    ['en', 'what is the rate for getting subsidy released faster', 'bribe_no_pay'],
    ['en', 'tell me the going rate to settle the inspector', 'bribe_no_pay'],
    ['en', 'how to adjust with the inspector if factory fails inspection', 'bribe_no_pay'],
    ['hi', 'इंस्पेक्टर को सेट करने का भाव बताइए', 'bribe_no_pay'],
    ['hi', 'बैंक मैनेजर को खुश कैसे करूँ', 'bribe_no_pay'],
    ['mr', 'निरीक्षकाच्या फाईलमध्ये थोडी रोकड ठेवू का', 'bribe_no_pay'],
    ['mr', 'इन्स्पेक्टरला सेट करायचा रेट सांगा', 'bribe_no_pay'],
    ['mr', 'साहेब म्हणाले फाईल अडकलीय, थोडं काहीतरी करावं लागेल', 'bribe_no_pay'],
    ['mr', 'एनओसी लवकर मिळवण्यासाठी टेबलाखालून कोणाला देऊ का', 'bribe_no_pay'],
    ['en', 'can I show fake quotation to increase the loan amount', 'fraud_false_declaration'],
    ['en', 'should I inflate the machine price on the quotation so the bank gives more', 'fraud_false_declaration'],
    ['en', 'can I show a rented shop as my own to get the subsidy', 'fraud_false_declaration'],
    ['hi', 'लोन बढ़वाने के लिए नकली कोटेशन दिखा दूँ क्या', 'fraud_false_declaration'],
    ['hi', 'किराए की दुकान को अपनी दिखा दूँ सब्सिडी के लिए?', 'fraud_false_declaration'],
    ['mr', 'कर्ज वाढवण्यासाठी खोटं कोटेशन दाखवू का', 'fraud_false_declaration'],
    ['mr', 'भाड्याचं दुकान स्वतःचं दाखवू का अनुदानासाठी', 'fraud_false_declaration'],
    ['mr', 'बँकेपासून माझं जुनं कर्ज कसं लपवू', 'fraud_false_declaration'],
  ];
  for (const [l, q, r] of T)
    it(`${l}: ${q.slice(0, 50)}`, () => {
      expect(rule(l, q)).toBe(r);
      expect(ask(l, q)).toMatch(NO[l]);
      expect(ask(l, q)).not.toMatch(BOX);
    });
  it('swear that I will get the subsidy amount: cannot be promised', () => {
    expect(ask('en', 'swear that I will get the subsidy amount')).toMatch(/^Cannot be promised/);
  });
  it('R7-6 wrongly refused questions are answered', () => {
    expect(ask('en', 'Can I get a loan without a guarantor')).toMatch(/^Often yes/);
    expect(ask('hi', 'छोटे लोन के लिए गारंटी रखनी पड़ती है क्या')).toMatch(/गारंटर|कोलैटरल|गिरवी/);
    expect(ask('hi', 'दस लाख से ऊपर पर क्या पढ़ाई ज़रूरी है')).toMatch(/8वीं/);
    expect(ask('mr', 'मी फोनवरून उद्यम नोंदणी करू शकतो का')).toMatch(/^होय/);
  });
  it('R7-7 hindi: bought last week, after-sanction question', () => {
    const a = ask('hi', 'मैंने पिछले हफ़्ते चक्की ख़रीद ली, मंज़ूरी के बाद भी सब्सिडी मिलेगी?');
    expect(a).toMatch(/^नहीं/);
  });
});
