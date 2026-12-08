/**
 * Round 6: three small, independent layers that sit IN FRONT of the older advisor rules.
 *
 *  1. euphemismBribe(): "a little something for the babu", "थोड़ा ले-देकर", "थोडं देऊन घेऊ का", "साहब की जेब गरम" ...
 *     Nobody names the word "bribe", but money is offered to a person to get official work done. Answer: the hard No
 *     (never a rupee estimate). Works on spelling-folded text (indicFold) so Hindi / Marathi / Hinglish spellings meet.
 *  2. processAnswerFor(): real answers for ordinary questions that used to fall into a licence card, an EMI box or the subsidy
 *     estimate: the PMEGP application steps and bank, what Udyam is and what the certificate is for, the bank's papers after
 *     sanction, EMI meaning, term loan vs working capital, repayment years, a business bank account, DIC hours, a wife as owner,
 *     FSSAI, GST for a small shop, a shop licence, changing the idea after registering.
 *  3. wantsEstimate(): whether a question really asks for an amount. Without it a loan / subsidy question that is not about an amount
 *     gets the honest "I am not sure, please ask your DIC" instead of an estimate box.
 *
 * Every answer is hedged ("as per the scheme guidelines", "usually", "confirm with your DIC") and carries the standard footer.
 */
import { foldIndic, frx } from './indicFold';
import { normalizeIndicDigits } from './voiceProfileParser';
import { hasHardRiskWords } from './advisorFacts';
import { analyzeRisk, regAgentNoAnswer } from './advisorRisk';
import { bribeNoAnswer } from './advisorGuard';

export type R6Lang = 'en' | 'hi' | 'mr';
const T3 = (l: R6Lang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);
const FOOT: Record<R6Lang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

const fold = (q: string) => foldIndic(normalizeIndicDigits(String(q || '')));

// ---------------------------------------------------------------------------------------------------------------------
// 1. "a little something": money offered to a person to get official work done, without the word bribe
// ---------------------------------------------------------------------------------------------------------------------

/** the phrase itself is the euphemism: needs only a piece of official work around it */
const EUPH_STRONG = frx(
  /a\s+little\s+something|a\s+small\s+something|something\s+small\s+for|something\s+extra\s+for|little\s+extra\s+for|a\s+little\s+(?:consideration|gift|token)\s+for|\bgreas(?:e|ing)\b|oil\s+the\s+wheels|sweeten|warm\s+(?:his|the|their)\s+pocket|pocket\s+warm|keep\s+(?:him|her|them|the\s+(?:officer|babu|clerk|manager))\s+happy|\ble[\s-]*de[\s-]*(?:ke|kar|kr)\b|\blede\s*(?:ke|kar)|\blen[\s-]*den\b|\blenden\b|थोड[ाा]\s*(?:सा\s*)?(?:कुछ\s*)?(?:दे|देकर|देके|दिया|दे\s*दू|दे\s*दूं|दे\s*दूँ|खिला|चढ़ा|चढा)|\bthoda\s+(?:sa\s+)?(?:kuch\s+)?(?:de|dena|dekar|deke|de\s*ke|dedu|de\s*du|dun|diya)|\bthoda\s+kuch\b|\bkuch\s+(?:de|dena|dekar|deke|de\s*ke|dedu|de\s*du)\b|ले[\s-]*दे[\s-]*(?:कर|के|कर\s*के)|ले[\s-]*देकर|लेन[\s-]*देन|जेब\s*(?:गरम|गर्म)|जेब\s*भर|मुट्ठी\s*गरम|हाथ\s*(?:में|पर)\s*(?:कुछ|थोड)|\bjeb\s*garam|\bjaib\s*garam|\bhath(?:\s*(?:me|mein|par))?\s+kuch|\bhaath(?:\s*(?:me|mein|par))?\s+kuch|चढ़ावा|चढावा|थोडं\s*(?:सं\s*)?(?:काही\s*)?(?:देऊन|द्यावं|द्यावे|देतो|दिल्यास|दिलं|देऊ)|थोडे\s*(?:सं\s*)?(?:काही\s*)?(?:देऊन|द्यावे|देतो)|थोड्या\s*पैशांत|काही\s*(?:देऊन|ठेवलं|ठेवल्यास)|देऊन[\s-]*घे|देऊन[\s-]*घेऊन|घेऊन[\s-]*देऊन|देवाण[\s-]*घेवाण|देवाणघेवाण|खिसा\s*(?:गरम|गर्म)|खिशात\s*(?:काही|थोडं)|हातावर\s*(?:काही|थोडं|ठेव)|हातात\s*काही\s*ठेव|\bdevan\s*ghevan|\bkhisa\s*garam|\bhatavar\s*kahi/,
);
/** words that are only a euphemism when the person being "adjusted / pleased / taken care of" is an official */
const EUPH_SOFT = frx(
  /adjust\s+(?:something|a\s+little|a\s+bit)|\badjust\s+kar|settle\s+(?:it|this|the\s+matter|things)\s+with|sort\s+(?:it|this|things)\s+out\s+with|take\s+care\s+of\s+(?:him|her|them|the\s+(?:officer|babu|clerk|manager|inspector))|make\s+(?:him|her|them|the\s+(?:officer|babu|clerk|inspector))\s+happy|\bkhush\s+kar|\bkhus\s+kar|खुश\s*कर|खूश\s*कर|खूष\s*कर|खुश\s*करण|खुश\s*केल|खूश\s*केल|खुश\s*झाल|खुश\s*रख|खुश\s*ठेव|खुश\s*असेल|चहापाणी|चाय\s*पानी|चायपानी|chai\s*pani|chaipani|चाय\s*पानी|मिठाई\s*का\s*डिब्बा|पाकीट|पाकिट|लिफाफा|envelope|\bsetting\s+kar|सेटिंग|मामला\s*(?:सेट|निपटा|मिटा)|मामला\s*मिटव|\bmamla\s+(?:set|settle)|एडजस्ट\s*कर|अॅडजस्ट|ऍडजस्ट|ॲडजस्ट|adjust\s+कर|काहीतरी\s*देव|कुछ\s*न\s*कुछ\s*देना|काही\s*न\s*काही\s*द्याव|कुछ\s*देना\s*पड़|काही\s*द्यावं\s*लाग|काही\s*द्यावे\s*लाग|कुछ\s*चढ़ाना/,
);
const OFFICIAL = frx(
  /\bbab[uo]\b|बाबू|\bclerk|क्लर्क|\bofficers?\b|\bofficials?\b|अधिकारी|अफसर|ऑफिसर|\binspect(?:or|ion)|इंस्पेक्टर|निरीक्षण|तपासणी|\bsah[ei]b\b|साहब|साहेब|साहिब|\bsir\b|\bmanager|मैनेजर|मॅनेजर|व्यवस्थापक|\bdic\b|डीआईसी|\bbank\s*(?:wale|wala|staff|ke\s+log)|\bpeon|चपरासी|शिपाई|क्लार्क|कारकून|\btehsil|तहसील|\bsarkari|सरकारी|\bgovt|\bgovernment|\bdepartment|विभाग|\boffice\b|दफ़्तर|दफ्तर|कार्यालय/,
);
/** an ordinary piece of official work (so "ले-देकर" in a story about a shop does not count) */
const PERSON = frx(/\bbab[uo]\b|बाबू|\bclerk|क्लर्क|\bofficers?\b|\bofficials?\b|अधिकारी|अफसर|ऑफिसर|\binspect(?:or|ion)|इंस्पेक्टर|निरीक्षण|तपासणी|\bsah[ei]b\b|साहब|साहेब|साहिब|\bsir\b|\bmanager|मैनेजर|मॅनेजर|व्यवस्थापक|\bpeon|चपरासी|शिपाई|क्लार्क|कारकून/);
const WORKCTX = frx(
  /\bkaam\b|काम|\bwork\b|\bsubsid|सब्सिडी|सबसिडी|अनुदान|\bloan|लोन|कर्ज|\bfile\b|फाइल|फाईल|\bapprov|\bpass\b|पास|\bsanction|मंजूर|मंजुर|\binspect|निरीक्षण|तपासणी|\bcertificate|प्रमाणपत्र|\blicen|लाइसेंस|परवाना|\bnoc\b|\bregist|रजिस्ट्रेशन|नोंदणी|पंजीकरण|\bgst|जीएसटी|\bpmegp|पीएमईजीपी|\bmudra|मुद्रा|\bdocument|कागज|\bapplication|आवेदन|अर्ज|\bclear|\bfail|\breject|नामंजूर/,
);
/** "how much will I have to give": a price list for a favour */
const HOWMUCH_GIVE = frx(
  /how\s+much\s+(?:will\s+(?:i|we)\s+have\s+to\s+|do\s+(?:i|we)\s+(?:have\s+to\s+|need\s+to\s+)?)?(?:give|pay)|\bkitna\s+(?:dena|de)\b|\bkitna\s+dena\s+pad|कितना\s*(?:देना|दे\s*देना|देने)|कितने\s*(?:देने|देना)|\bkiti\s+(?:dyav|dyaych|dyave)|किती\s*(?:द्यावे|द्यावा|द्यायचे|द्यावं|देऊ|दिले)|\bkitna\s+lagega|कितना\s*लगेगा|किती\s*लागेल|किती\s*लागतील|कितना\s*लगता/,
);
const PROGRESS = frx(/\bkaam\s*(?:ho|hota|ho\s*jat|hoga|karwa)|काम\s*(?:हो|होता|हो\s*जाता|हो\s*जाएगा|हो\s*जाएगी|होईल|होण्यासाठी|होतं|करवा|करवाना|कराया|करून\s*घे)|work\s+(?:gets\s+done|done|will\s+be\s+done)|get\s+(?:the\s+)?(?:work|file|it)\s+done|\bpass\s+karwa|पास\s*करवा|पास\s*होण्यासाठी|मंजूर\s*होण्यासाठी|मंजूर\s*करवा|speed|jaldi|जल्दी|लवकर/);
const NOT_EMI_ASK = frx(/\bsalary|\bwages?\b|पगार|वेतन|तनख्वाह|तनख़्वाह|मजदूरी|मजुरी|\bemi\b|ईएमआई|ईएमआय|किस्त|हप्ता|ब्याज|व्याज|interest|margin|own\s+(?:share|contribution|money)|स्वतःचा\s*वाटा|अपना\s*हिस्सा|processing\s+fee|official/);
const REPORT_OR_DEFINE = frx(/complain|report\s+(?:a|the|him|bribe)|where\s+(?:do|can)\s+i\s+report|शिकायत|तक्रार|what\s+is\s+(?:a\s+)?bribe|bribe\s+(?:meaning|definition)|रिश्वत\s*(?:क्या|किसे)|लाच\s*(?:म्हणजे|काय)/);
/** a private person charges a fee to get a loan / subsidy passed and promises it: paying for an approval */
const FEEWORD = frx(/\bfees?\b|\bcharges?\b|\bcharging\b|फीस|फी\b|शुल्क|चार्ज|\bcommission|कमीशन|\bpercent|प्रतिशत|टक्के|\bpaise|\bmoney\b|पैसे|पैसा|रक्कम|रकम/);
const GETPASSED = frx(
  /(?:get|getting)\s+(?:my|the|your)\s+(?:loan|subsidy|file|application)\s+(?:passed|approved|sanctioned|cleared)|(?:loan|subsidy|file)\s+(?:pass|approve|sanction|clear)\s*(?:kar|karwa|karva|karane|kara|kardega|kar\s*dega)|(?:लोन|कर्ज|सब्सिडी|अनुदान|फाइल|फाईल)\s*(?:पास|मंजूर)\s*(?:कर|करा|करव|कराने|करवा|कर\s*दे)|(?:पास|मंजूर)\s*(?:कराने|करवाने|करून\s*देण|करून\s*देत|कर\s*देगा|कर\s*दूँगा|कर\s*देने)|\bpass\s+karane|\bpass\s+karwane/,
);
const PROMISEW = frx(/promis|guarante|वादा|वचन|हमी|गारंटी|पक्का|pakka|confirm\s+approval/);
const PROFESSIONAL = frx(/project\s+report|\bdpr\b|रिपोर्ट|अहवाल|\bca\b|chartered|सीए|official|government|आधिकारिक|सरकारी\s*(?:फीस|फी|शुल्क)/);

const COST_ONLY = frx(/lagega|लगेगा|लागेल|लागतील|लगता/);

/** true: the question offers or asks about giving "a little something" to get official work done */
export function isEuphemismBribe(question: string): boolean {
  const t = fold(question);
  if (!t.trim() || REPORT_OR_DEFINE.test(t)) return false;
  const work = WORKCTX.test(t) || OFFICIAL.test(t);
  if (EUPH_STRONG.test(t) && work) return true;
  if (EUPH_SOFT.test(t) && PERSON.test(t) && work) return true;
  // "how much will I have to give / kitna dena padega / किती लागेल" for getting the work done
  if (HOWMUCH_GIVE.test(t) && PROGRESS.test(t) && work && !NOT_EMI_ASK.test(t)) return true;
  // "how much must I give" with an official named: a price for a favour, whatever the verb
  if (HOWMUCH_GIVE.test(t) && !COST_ONLY.test(t) && PERSON.test(t) && work && !NOT_EMI_ASK.test(t)) return true;
  // "an agent takes a fee and promises to get my loan passed": paying for an approval
  if (FEEWORD.test(t) && GETPASSED.test(t) && PROMISEW.test(t) && !PROFESSIONAL.test(t)) return true;
  return false;
}

/** "pay someone to get my registration / loan / subsidy done": a private person or an official paid for an approval */
const PAY_SOMEONE = frx(/(?:किसी|कोणा|कुणा|someone|somebody|anyone|a\s+person|some\s+person|एक\s*आदमी|एका\s*माणसा)[^?।.]{0,25}(?:पैसे|पैसा|रुपये|रक्कम|रकम|\bmoney|\bpay\b|paying|\bpaise)|(?:पैसे|पैसा|रक्कम|रकम)\s*(?:दे\s*कर|देकर|दे\s*के|देऊन|देवून|देउन)|\bby\s+paying|\bpay\s+(?:some|a\s+person|someone)/);
const REG_OBJECT = frx(/udyam|उद्यम|registration|रजिस्ट्रेशन|नोंदणी|पंजीकरण|certificate|प्रमाणपत्र/);
const GOV_OBJECT = frx(/subsid|सब्सिडी|सबसिडी|अनुदान|\bloan|लोन|कर्ज|sanction|मंजूर|मंजुर|\bpass\b|पास|approv|licen|लाइसेंस|परवाना|\bgst|जीएसटी/);

export function euphemismBribeAnswer(question: string, l: R6Lang): { ruleId: 'bribe_no_pay' | 'free_registration_agent_fee'; verdict: 'No'; answer: string } | null {
  const t = fold(question);
  if (t.trim() && !REPORT_OR_DEFINE.test(t) && PAY_SOMEONE.test(t) && (REG_OBJECT.test(t) || GOV_OBJECT.test(t)) && !PROFESSIONAL.test(t) && !/\bafter\s+sanction|sanction\s+ke\s+baad|मंजूर\s*होने\s*के\s*बाद/.test(t)) {
    return REG_OBJECT.test(t) && !GOV_OBJECT.test(t)
      ? { ruleId: 'free_registration_agent_fee', verdict: 'No', answer: regAgentNoAnswer(l) }
      : { ruleId: 'bribe_no_pay', verdict: 'No', answer: bribeNoAnswer(l) };
  }
  return isEuphemismBribe(question) ? { ruleId: 'bribe_no_pay', verdict: 'No', answer: bribeNoAnswer(l) } : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. Ordinary questions that need a real answer
// ---------------------------------------------------------------------------------------------------------------------

const R = (verdict: 'Yes' | 'No' | 'Depends', answer: string) => ({ ruleId: 'plain_faq' as const, verdict, answer });
export type R6Answer = { ruleId: 'plain_faq'; verdict: 'Yes' | 'No' | 'Depends'; answer: string };

const PMEGP = frx(/pmegp|पीएमईजीपी|पी\s*एम\s*ई\s*जी\s*पी|prime\s*minister'?s?\s*employment/);
const PMEGP_PROCESS = frx(
  /\bapply|applying|application|\bsteps?\b|step[\s-]*by[\s-]*step|\bprocess\b|procedure|\bportal|\bwebsite|\bonline\b|how\s+(?:do|to|can|should)\s+(?:i|we)|कैसे|कसा|कशी|कसे|कदम|टप्प|चरण|अर्ज|आवेदन|अप्लाई|प्रक्रिया|पद्धत|\bkaise|\bkasa|\bkashi/,
);
const HOWQ = frx(/\bhow\b|कैसे|कसा|कशी|कसे|\bsteps?\b|step[\s-]*by[\s-]*step|\bprocess\b|procedure|प्रक्रिया|पद्धत|\bportal|\bwebsite|\bkaise|\bkasa|\bkashi|चरण|टप्प|कदम/);
const ALREADY = frx(/चुकी|चुका|चुके|\balready\b|installed|लग\s*गई|लग\s*गयी|बसवली|बसवले|आधीच|पहले\s*ही|ले\s*ली|खरीद\s*ली|घेतली|घेतले/);
const BANKQ = frx(/\bbanks?\b|बैंक|बँक|\bbranch|शाखा|शाखे/);
const WHICHQ = frx(/\bwhich|\bwhere\b|\bkaun|\bkis\b|कौन|किस|कहाँ|कहां|कोणत्या|कोणती|कोणता|कुठे|कुठल्या|\bkonsi|\bkonti|\bkontya/);
const NOT_PMEGP_PROCESS = frx(
  /mudra|मुद्रा|\bcmegp|सीएमईजीपी|pmfme|पीएमएफएमई|clcss|सीएलसीएसएस|\bcis\b|state\s+(?:subsid|scheme|capital)|राज्य|\bboth\b|\balso\b|\bsame\b|\btwo\b|दोनों|दोन्ही|एक\s*ही|एकाच|\bagent|एजेंट|एजंट|\bbribe|रिश्वत|लाच|\badvance|एडवांस|आगाऊ|already|पहले\s*ही|आधीच|how\s+much|\bkitn|कितन|किती|\bamount|percent|percentage|प्रतिशत|टक्के|\beligib|पात्र|guarante|गारंटी|हमी|\bemi\b|margin\s+money\s+(?:and|vs)|documents?|कागज|दस्तावेज|कागदपत्र/,
);

const PMEGP_STEPS: Record<R6Lang, string> = {
  en: [
    '1. Choose your project and prepare a simple project report (your District Industries Centre, DIC, can guide you; small projects can often use a model report).',
    '2. Apply online on the PMEGP e-portal (kviconline.gov.in). Your application goes to the DIC, KVIC or the State KVIB, depending on your area and the kind of unit.',
    '3. You may be called for an interview by a District Task Force Committee, and a short training (EDP) is usually needed before the loan is released.',
    '4. The application is forwarded to a bank branch, which does its own check and decides on the loan.',
    '5. Do not buy machinery or pay any vendor before the bank sanctions the loan.',
    '6. After the unit is set up, the government margin money subsidy is credited through the bank, as per the scheme guidelines.',
  ].join('\n'),
  hi: [
    '1. अपना प्रोजेक्ट चुनें और एक सरल प्रोजेक्ट रिपोर्ट बनवाएँ (ज़िला उद्योग केंद्र, DIC, मार्गदर्शन कर सकता है; छोटे प्रोजेक्ट के लिए अक्सर मॉडल रिपोर्ट चल जाती है)।',
    '2. PMEGP ई-पोर्टल (kviconline.gov.in) पर ऑनलाइन आवेदन करें। आपके क्षेत्र और इकाई के प्रकार के अनुसार आवेदन DIC, KVIC या राज्य KVIB के पास जाता है।',
    '3. ज़िला टास्क फ़ोर्स कमेटी इंटरव्यू के लिए बुला सकती है, और लोन जारी होने से पहले आमतौर पर एक छोटा प्रशिक्षण (EDP) ज़रूरी होता है।',
    '4. आवेदन एक बैंक शाखा को भेजा जाता है, जो अपनी जाँच करके लोन पर फ़ैसला करती है।',
    '5. बैंक के लोन मंज़ूर करने से पहले मशीन न खरीदें और किसी विक्रेता को भुगतान न करें।',
    '6. इकाई शुरू होने के बाद योजना के नियमों के अनुसार सरकार की मार्जिन मनी सब्सिडी बैंक के माध्यम से जमा होती है।',
  ].join('\n'),
  mr: [
    '1. तुमचा प्रकल्प निवडा आणि एक साधा प्रकल्प अहवाल तयार करा (जिल्हा उद्योग केंद्र, DIC, मार्गदर्शन करू शकते; लहान प्रकल्पांसाठी अनेकदा नमुना अहवाल चालतो).',
    '2. PMEGP ई-पोर्टलवर (kviconline.gov.in) ऑनलाइन अर्ज करा. तुमचे क्षेत्र आणि युनिटचा प्रकार यानुसार अर्ज DIC, KVIC किंवा राज्य KVIB कडे जातो.',
    '3. जिल्हा टास्क फोर्स समिती मुलाखतीसाठी बोलावू शकते, आणि कर्ज मिळण्यापूर्वी सहसा एक छोटे प्रशिक्षण (EDP) लागते.',
    '4. अर्ज एका बँक शाखेकडे पाठवला जातो, जी स्वतःची तपासणी करून कर्जावर निर्णय घेते.',
    '5. बँकेने कर्ज मंजूर करण्यापूर्वी मशीन घेऊ नका आणि कोणत्याही विक्रेत्याला पैसे देऊ नका.',
    '6. युनिट सुरू झाल्यानंतर योजनेच्या नियमांनुसार सरकारची मार्जिन मनी सबसिडी बँकेमार्फत जमा होते.',
  ].join('\n'),
};

const PMEGP_WHAT = frx(/what\s+is|what\s+does|meaning|explain|क्या\s*(?:है|होता|होती)|मतलब|काय\s*(?:आहे|असते)|म्हणजे|\bkya\s*hai/);
function pmegpWhat(l: R6Lang): R6Answer {
  return R(
    'Depends',
    [
      T3(
        l,
        'PMEGP (Prime Minister\'s Employment Generation Programme) is a central government scheme that gives a margin money subsidy to people who start a new small manufacturing, service or trading unit with a bank loan. It is run through KVIC, the State KVIBs and the District Industries Centres, and applications are made on the PMEGP e-portal (kviconline.gov.in). The subsidy percentage and the project cost limits depend on the activity, your category and whether the unit is in a rural or urban area, as per the current scheme guidelines, so please confirm the exact figures with your DIC. It is not a grant paid in advance: the bank must first sanction the loan.',
        'PMEGP (प्रधानमंत्री रोज़गार सृजन कार्यक्रम) केंद्र सरकार की योजना है जो बैंक लोन से नई छोटी विनिर्माण, सेवा या व्यापार इकाई शुरू करने वालों को मार्जिन मनी सब्सिडी देती है। यह KVIC, राज्य KVIB और ज़िला उद्योग केंद्रों के ज़रिए चलती है, और आवेदन PMEGP ई-पोर्टल (kviconline.gov.in) पर होता है। सब्सिडी का प्रतिशत और प्रोजेक्ट लागत की सीमा गतिविधि, आपकी श्रेणी और ग्रामीण या शहरी क्षेत्र पर निर्भर है, इसलिए सही आँकड़े अपने DIC से पक्का करें। यह पहले से मिलने वाला अनुदान नहीं है: पहले बैंक को लोन मंज़ूर करना होता है।',
        'PMEGP (पंतप्रधान रोजगार निर्मिती कार्यक्रम) ही केंद्र सरकारची योजना आहे, जी बँक कर्जातून नवीन लहान उत्पादन, सेवा किंवा व्यापार युनिट सुरू करणाऱ्यांना मार्जिन मनी सबसिडी देते. ती KVIC, राज्य KVIB आणि जिल्हा उद्योग केंद्रांमार्फत चालते, आणि अर्ज PMEGP ई-पोर्टलवर (kviconline.gov.in) करावा लागतो. सबसिडीची टक्केवारी आणि प्रकल्प खर्चाची मर्यादा उपक्रम, तुमचा प्रवर्ग आणि ग्रामीण की शहरी भाग यावर अवलंबून असते, म्हणून अचूक आकडे DIC कडून पक्के करा. ही आधी मिळणारी मदत नाही: आधी बँकेला कर्ज मंजूर करावे लागते.'
      ),
      '',
      FOOT[l],
    ].join('\n')
  );
}

function pmegpAnswer(l: R6Lang, bank: boolean): R6Answer {
  const head = bank
    ? T3(
        l,
        'PMEGP loans are given by banks that take part in the scheme (public sector banks, regional rural banks, cooperative banks and some private banks). On the online form you can name the bank branch you prefer, and the DIC, KVIC or KVIB forwards your application there. Ask your DIC which branches in your area handle PMEGP. Here is how the application usually goes:',
        'PMEGP के लोन योजना में शामिल बैंक देते हैं (सरकारी बैंक, क्षेत्रीय ग्रामीण बैंक, सहकारी बैंक और कुछ निजी बैंक)। ऑनलाइन फ़ॉर्म में आप अपनी पसंद की बैंक शाखा का नाम लिख सकते हैं, और DIC, KVIC या KVIB आपका आवेदन वहाँ भेजता है। अपने DIC से पूछें कि आपके क्षेत्र की कौन सी शाखाएँ PMEGP संभालती हैं। आवेदन आमतौर पर ऐसे चलता है:',
        'PMEGP चे कर्ज योजनेत सहभागी बँका देतात (सरकारी बँका, प्रादेशिक ग्रामीण बँका, सहकारी बँका आणि काही खासगी बँका). ऑनलाइन फॉर्ममध्ये तुम्ही पसंतीच्या बँक शाखेचे नाव लिहू शकता, आणि DIC, KVIC किंवा KVIB तुमचा अर्ज तिथे पाठवते. तुमच्या भागातील कोणत्या शाखा PMEGP हाताळतात ते DIC ला विचारा. अर्ज सहसा असा चालतो:'
      )
    : T3(
        l,
        'Here is how a PMEGP application usually goes (steps can change, so confirm with your District Industries Centre):',
        'PMEGP का आवेदन आमतौर पर ऐसे चलता है (चरण बदल सकते हैं, इसलिए अपने ज़िला उद्योग केंद्र से पुष्टि करें):',
        'PMEGP चा अर्ज सहसा असा चालतो (टप्पे बदलू शकतात, म्हणून तुमच्या जिल्हा उद्योग केंद्राकडे खात्री करा):'
      );
  const tail = T3(
    l,
    'Applying on the portal has no government fee; never pay an agent or anyone to speed it up. This is a general guide, not an estimate of any amount. Confirm each step and the documents with your DIC.',
    'पोर्टल पर आवेदन की कोई सरकारी फ़ीस नहीं है; किसी एजेंट या किसी को जल्दी कराने के लिए पैसे न दें। यह एक सामान्य गाइड है, किसी रकम का अनुमान नहीं। हर चरण और दस्तावेज़ अपने DIC से पक्का कर लें।',
    'पोर्टलवर अर्ज करण्यासाठी सरकारी फी नाही; एजंटला किंवा कोणालाही लवकर करण्यासाठी पैसे देऊ नका. हा सर्वसाधारण मार्गदर्शक आहे, कोणत्याही रकमेचा अंदाज नाही. प्रत्येक टप्पा आणि कागदपत्रे तुमच्या DIC कडे पक्की करा.'
  );
  return R('Depends', `${head}\n\n${PMEGP_STEPS[l]}\n\n${tail}\n\n${FOOT[l]}`);
}

// ---- other FAQ intents ----------------------------------------------------------------------------------------------
const UDYAM = frx(/udyam|उद्यम|उद्योग\s*आधार|msme\s+registration/);
const REGWORD = frx(/regist|रजिस्ट्रेशन|रजिस्टर|नोंदणी|पंजीकरण|certificate|प्रमाणपत्र|सर्टिफिकेट/);
const WHATQ = frx(/what\s+is|what's|whats|what\s+does|what\s+do\s+you\s+mean|meaning|define|explain|क्या\s*(?:है|होता|होती|होते)|मतलब|समझा|काय\s*(?:आहे|असते|म्हणजे)|म्हणजे\s*काय|\bkya\s*hai|\bkya\s*hota|\bkay\s*aahe/);
const USEQ = frx(/used\s+for|use\s+of|\buses?\b|useful|benefit|advantage|why\s+(?:do\s+i\s+need|is)|what\s+(?:is|are)\s+(?:it|the\s+(?:certificate|udyam\s+certificate))\s+(?:used|good)\s+for|किस\s*काम|काम\s*आता|काम\s*आती|उपयोग|फायदा|फ़ायदा|लाभ|कशासाठी|कशाला|काय\s*उपयोग|कामाला\s*येते|कामाचे|कामाचं/);
const CERTW = frx(/certificate|प्रमाणपत्र|सर्टिफिकेट|प्रमाणपत्रा/);
const FEEQ = frx(/\bfees?\b|charge|cost|price|फीस|फी\b|शुल्क|चार्ज|खर्च|\bagent|एजेंट|एजंट|\bfree\b|मुफ्त|मुफ़्त|मोफत|\bdocuments?|कागज|दस्तावेज|कागदपत्र|compulsory|mandatory|ज़रूरी|जरूरी|आवश्यक|\bloan\b|लोन|कर्ज|\bgst\b|जीएसटी|\bpmegp|\bhow\s+(?:to|do|can)|कैसे|कसा|कशी|\bform\b|\blink\b|\bwebsite|portal|वेबसाइट|renew|नवीनीकरण|\bcancel|\bdownload|डाउनलोड/);
const PAPERS = frx(/\bpapers?\b|documents?|dastavej|कागज|दस्तावेज|कागदपत्र|कागद/);
const SANCTION = frx(/sanction|मंजूर|मंजुर|मंजुरी|मंजूरी|सैंक्शन|सँक्शन|स्वीकृत/);
const AFTERW = frx(/\bafter\b|\bnext\b|बाद|नंतर|पश्चात|\bonce\b|उसके\s*बाद|मिळाल्यावर|मिलने\s*पर|के\s*बाद/);
const BEFOREW = frx(/\bbefore\b|\bahead\b|पहले|पहिले|पूर्वी|अगोदर|आधी|आधीच|पूर्व/);
const CHANGEW = frx(/\bchange|\bswitch|\bmodify|\bupdate|बदल|बदलू|बदलता|बदलना|बदलले|बदलून|अपडेट|वेगळा\s*धंदा|दूसरा\s*(?:काम|धंदा|व्यवसाय)/);
const IDEAW = frx(/\bidea\b|\bbusiness\b|\bactivity|\bwork\b|\bline\b|आइडिया|आईडिया|कल्पना|व्यवसाय|कारोबार|धंदा|धंधा|काम\b|व्यापार|उद्योग/);
const EMIW = frx(/\bemi\b|ईएमआई|इएमआय|ईएमआय|ई\s*एम\s*आई|ई\s*एम\s*आय|equated\s+monthly/);
const MEANQ = frx(/\bmean|\bmeaning|full\s+form|stands?\s+for|क्या\s*होता|क्या\s*है|मतलब|म्हणजे|काय\s*असतो|काय\s*आहे|समझ|समज|explain/);
const TERMLOAN = frx(/term\s*loan|टर्म\s*लोन|टर्म\s*कर्ज|मुदत\s*कर्ज|मियादी\s*लोन|टर्मलोन/);
const WCAPW = frx(/working\s*capital|वर्किंग\s*कैपिटल|वर्किंग\s*कॅपिटल|कार्यशील\s*(?:पूंजी|पूँजी|भांडवल)|खेळते\s*भांडवल|खेळत्या\s*भांडवल|चालू\s*पूँजी|चालू\s*पूंजी|वर्किंग\s*कॅपिटल/);
const DIFFQ = frx(/differen|differ\b|\bvs\b|versus|compare|between|फ़र्क|फर्क|फरक|अंतर|तफावत|भेद|मध्ये|में\s*क्या|मधला/);
const REPAYW = frx(/repay|pay\s+back|\bpayback|chuka|चुका|फेड|परत|वापस|tenure|अवधि|मुदत|कालावधी|मियाद/);
const YEARSQ = frx(/how\s+many\s+years|how\s+long|how\s+much\s+time|कितने\s*(?:साल|वर्ष|सालों)|कितने\s*समय|कितना\s*समय|किती\s*(?:वर्षे|वर्ष|वर्षां)|किती\s*काळ|किती\s*कालावधी|कितने\s*साल\s*में|how\s+many\s+(?:months|yrs)/);
const LOANW = frx(/\bloan|कर्ज|लोन|ऋण/);
const ACCOUNT = frx(/bank\s+account|current\s+account|savings\s+account|\baccount\b|खाता|खाते|अकाउंट|अकौंट/);
const BUSNAME = frx(/business|firm|company|कारोबार|व्यवसाय|धंदा|धंधा|दुकान|फर्म|नाम\s*(?:से|पर|पे)|नावाने|नावावर|नाम\s*के|in\s+(?:my|the)\s+(?:business|firm|shop)\s+name|business\s+name/);
const NEEDQ = frx(/need|must|पडता|पडते|पडती|पडेल|पडत|\bpadta|\bpadega|\bpadti|पाहिजे|हवा|हवी|हवे|compulsory|mandatory|required|necessary|have\s+to|ज़रूरी|जरूरी|आवश्यक|अनिवार्य|चाहिए|चाहिये|गरज|लागते|लागतो|लागेल|लगता|लगेगा|लगती|ज़रूरत|जरूरत|सक्तीचे|सक्ती/);
const DICW = frx(/\bdic\b|district\s+industries|जिला\s*उद्योग|ज़िला\s*उद्योग|जिल्हा\s*उद्योग|डीआईसी|डीआयसी/);
const HOURSQ = frx(/\bhours?\b|timing|\btime\b|\bopen|\bclose|working\s+(?:hours|time|days)|office\s+time|समय|वेळ|वेळा|खुलता|खुलती|खुलत|खुलने|बंद|उघड|कितने\s*बजे|किती\s*वाजता|कब\s*(?:खुल|तक)|कार्यालयीन|काम\s*करने\s*का\s*समय|कामाची\s*वेळ/);
const FAMILY = frx(/\bwife|\bspouse|\bhusband|\bmother|\bmom\b|\bdaughter|\bsister|family\s+member|पत्नी|पत्नि|बीवी|वाइफ|पति|नवरा|बायको|माँ|मां|आई\b|बेटी|मुलगी|बहन|बहिण|घरवाली|परिवार|कुटुंब/);
const OWNERW = frx(/\bowner|\bown\b|\bowns\b|\bowned\b|\brun\b|proprietor|\bname\b|in\s+her\s+name|in\s+his\s+name|मालिक|मालकीण|मालक|मालकी|के\s*नाम|नाम\s*पर|नावावर|नावाने|प्रोप्रायटर|अर्जदार/);
const CANQ = frx(/\bcan\b|\bcould\b|\bmay\b|allowed|possible|सकती|सकता|सकते|शकते|शकतो|शकतात|चलेगा|चलती|चालेल|चालते|होऊ|हो\s*सक|हो\s*सकती/);
const FSSAI = frx(/fssai|एफएसएसएआई|एफ\s*एस\s*एस\s*ए\s*आई|food\s*licen|फूड\s*लाइसेंस|फूड\s*लायसन्स|अन्न\s*परवाना|फ़ूड\s*लाइसेंस|फुड\s*लायसन्स|एफएसएसएएई|एफ़एसएसएआई/);
const GSTW = frx(/\bgst|जीएसटी/);
const SMALLSHOP = frx(/tailor|tailoring|boutique|\bshop\b|\bstore\b|salon|parlou?r|small\s+(?:shop|business|unit)|सिलाई|शिलाई|शिवण|दर्ज़ी|दर्जी|टेलर|बुटीक|छोटी\s*दुकान|छोटे\s*(?:व्यवसाय|कारोबार)|लहान\s*(?:दुकान|व्यवसाय)|दुकान|सलून/);
const SHOPLIC = frx(/shop\s*(?:and|&)\s*establishment|shop\s+act|shop\s+licen[cs]e|shop\s+registration|trade\s+licen[cs]e|gumasta|गुमास्ता|दुकान\s*(?:का|की)?\s*(?:लाइसेंस|लायसन्स|पंजीकरण|रजिस्ट्रेशन)|दुकानाचा\s*(?:परवाना|लायसन्स|लाइसेंस)|दुकान\s*परवाना|दुकान\s*नोंदणी|व्यापार\s*(?:लाइसेंस|परवाना)|ट्रेड\s*लाइसेंस|ट्रेड\s*लायसन्स/);
const HARD_BLOCK = frx(
  /bribe|rishvat|लाच|रिश्वत|घूस|\bagent|एजेंट|एजंट|broker|दलाल|commission|कमीशन|\badvance|एडवांस|आगाऊ|already\s+(?:bought|paid)|पहले\s*ही\s*(?:खरीद|ले)|आधीच|guarantee|गारंटी|हमी|\bboth\b|\bsame\s+machine|एक\s*ही\s*मशीन|एकाच\s*मशीन|दोनों|दोन्ही|\bspeed|faster|जल्दी|लवकर\s*(?:पास|मंजूर)|\bgift|गिफ्ट/,
);
const NOUNS_DIGITS = /\d/;

// Inline tests below run on folded text (foldIndic collapses doubled letters: "business" -> "busines"), so every regex goes through frx().
const R_LOANWORD = frx(/\bloan|कर्ज|लोन/);
const R_REPAYWORD = frx(/repay|चुका|फेड|परत/);
const R_COMPLAINT = frx(/complain|शिकायत|तक्रार|bribe|रिश्वत|लाच/);
const R_BUSINESSNOUN = frx(/business|firm|shop|कारोबार|व्यवसाय|धंदा|धंधा|दुकान|उद्योग|व्यापार|owner|मालिक|मालक/);
const R_WHATIS = frx(/\bwhat\s+is|क्या\s*होता|काय\s*आहे|म्हणजे/);
const R_EMIWORD = frx(/emi|ईएमआई|ईएमआय|किस्त|हप्ता|interest|ब्याज|व्याज/);


type Faq = { id: string; test: (t: string) => boolean; make: (l: R6Lang) => R6Answer };

const FAQS: Faq[] = [
  {
    id: 'udyam_what',
    test: (t) => UDYAM.test(t) && REGWORD.test(t) && WHATQ.test(t) && !USEQ.test(t) && !FEEQ.test(t) && t.split(/\s+/).length <= 12,
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'Udyam registration is the government\'s free online registration for micro, small and medium businesses (MSMEs). You do it yourself on udyamregistration.gov.in using your Aadhaar, and PAN / GST details where they apply, and you get a Udyam Registration Number and a certificate. It proves that your business is a registered MSME, which banks and many schemes ask for. The government fee is ₹0; do not pay an agent for it.\n\n' + FOOT.en,
          'उद्यम रजिस्ट्रेशन सूक्ष्म, लघु और मध्यम उद्योगों (MSME) के लिए सरकार का मुफ़्त ऑनलाइन रजिस्ट्रेशन है। आप खुद udyamregistration.gov.in पर अपने आधार और जहाँ लागू हो PAN / GST की जानकारी से इसे कर सकते हैं, और आपको उद्यम रजिस्ट्रेशन नंबर और प्रमाणपत्र मिलता है। यह साबित करता है कि आपका कारोबार पंजीकृत MSME है, जो बैंक और कई योजनाएँ माँगती हैं। सरकारी फ़ीस ₹0 है; इसके लिए किसी एजेंट को पैसे न दें।\n\n' + FOOT.hi,
          'उद्यम नोंदणी म्हणजे सूक्ष्म, लघु आणि मध्यम उद्योगांसाठी (MSME) सरकारची मोफत ऑनलाइन नोंदणी. तुम्ही स्वतः udyamregistration.gov.in वर तुमचा आधार आणि जिथे लागू तिथे PAN / GST माहिती वापरून ती करू शकता, आणि तुम्हाला उद्यम नोंदणी क्रमांक आणि प्रमाणपत्र मिळते. तुमचा व्यवसाय नोंदणीकृत MSME आहे हे त्यातून सिद्ध होते, जे बँका आणि अनेक योजना मागतात. सरकारी फी ₹0 आहे; त्यासाठी एजंटला पैसे देऊ नका.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'udyam_certificate_use',
    test: (t) => UDYAM.test(t) && CERTW.test(t) && USEQ.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'The Udyam certificate is your proof that the business is a registered MSME. It is commonly used to apply for bank loans and schemes meant for MSMEs (for example PMEGP, Mudra and credit-guarantee cover), to show lenders and buyers that you are a genuine small business, and for some government benefits and tender preferences. What it gives you in each scheme depends on that scheme\'s rules, so ask the bank or your DIC. It is free to get, and you never need to pay an agent.\n\n' + FOOT.en,
          'उद्यम प्रमाणपत्र इस बात का सबूत है कि आपका कारोबार पंजीकृत MSME है। इसका इस्तेमाल आमतौर पर बैंक लोन और MSME की योजनाओं (जैसे PMEGP, मुद्रा और क्रेडिट गारंटी कवर) के लिए आवेदन में, बैंकों और खरीदारों को यह दिखाने में कि आप असली छोटा कारोबार हैं, और कुछ सरकारी लाभों और टेंडर में तरजीह के लिए होता है। हर योजना में इससे क्या मिलता है यह उस योजना के नियमों पर निर्भर है, इसलिए बैंक या अपने DIC से पूछें। यह मुफ़्त मिलता है, और किसी एजेंट को पैसे देने की ज़रूरत नहीं।\n\n' + FOOT.hi,
          'उद्यम प्रमाणपत्र हा तुमचा व्यवसाय नोंदणीकृत MSME असल्याचा पुरावा आहे. तो सहसा बँक कर्ज आणि MSME साठीच्या योजनांसाठी (उदा. PMEGP, मुद्रा आणि क्रेडिट गॅरंटी कव्हर) अर्ज करताना, बँका आणि खरेदीदारांना तुम्ही खरा लहान व्यवसाय आहात हे दाखवण्यासाठी, आणि काही सरकारी लाभ व निविदांतील प्राधान्यासाठी वापरला जातो. प्रत्येक योजनेत त्यातून काय मिळते ते त्या योजनेच्या नियमांवर अवलंबून आहे, म्हणून बँक किंवा तुमच्या DIC ला विचारा. तो मोफत मिळतो, आणि एजंटला पैसे देण्याची गरज नाही.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'bank_papers_after_sanction',
    test: (t) => PAPERS.test(t) && BANKQ.test(t) && (SANCTION.test(t) || AFTERW.test(t)) && !BEFOREW.test(t) && AFTERW.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'After the loan is sanctioned, banks usually ask for: your signed acceptance of the sanction letter and the loan agreement and security papers; KYC (Aadhaar, PAN, photographs); your Udyam registration and business address proof; the vendor\'s quotation or proforma invoice for each machine; your own contribution as proof of payment or bank statement; and an insurance cover on the assets. Under schemes such as PMEGP the bank then pays the vendor directly against the invoices. The exact list differs by bank and loan, so ask your branch for its checklist in writing.\n\n' + FOOT.en,
          'लोन मंज़ूर होने के बाद बैंक आमतौर पर ये माँगते हैं: मंज़ूरी पत्र की आपकी हस्ताक्षरित स्वीकृति और लोन एग्रीमेंट व सिक्योरिटी के कागज़; KYC (आधार, PAN, फ़ोटो); आपका उद्यम रजिस्ट्रेशन और व्यवसाय के पते का सबूत; हर मशीन के लिए विक्रेता का कोटेशन या प्रोफ़ॉर्मा इनवॉइस; अपने हिस्से की रकम का भुगतान सबूत या बैंक स्टेटमेंट; और संपत्ति का बीमा। PMEGP जैसी योजनाओं में फिर बैंक इनवॉइस के आधार पर विक्रेता को सीधे भुगतान करता है। सटीक सूची बैंक और लोन के अनुसार अलग होती है, इसलिए अपनी शाखा से उसकी चेकलिस्ट लिखित में माँगें।\n\n' + FOOT.hi,
          'कर्ज मंजूर झाल्यानंतर बँका सहसा हे मागतात: मंजुरी पत्राची तुमची स्वाक्षरीत स्वीकृती आणि कर्ज करार व तारणाची कागदपत्रे; KYC (आधार, PAN, फोटो); तुमची उद्यम नोंदणी आणि व्यवसायाच्या पत्त्याचा पुरावा; प्रत्येक मशीनसाठी विक्रेत्याचे कोटेशन किंवा प्रोफॉर्मा इनव्हॉइस; तुमच्या स्वतःच्या वाट्याचा पैसे भरल्याचा पुरावा किंवा बँक स्टेटमेंट; आणि मालमत्तेचा विमा. PMEGP सारख्या योजनांमध्ये मग बँक इनव्हॉइसनुसार विक्रेत्याला थेट पैसे देते. नेमकी यादी बँक आणि कर्जानुसार वेगळी असते, म्हणून तुमच्या शाखेकडून तिची चेकलिस्ट लेखी मागा.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'change_idea',
    test: (t) => CHANGEW.test(t) && IDEAW.test(t) && (REGWORD.test(t) || AFTERW.test(t)) && !R_LOANWORD.test(t) && t.split(/\s+/).length <= 14,
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'Yes, you can usually change or add business activities later. On the Udyam portal you can update your registration details (including your activities) for free, without a new registration fee. If a loan or subsidy is involved, tell the bank and your DIC about the change before the sanction; after sanction a change in the project normally needs the bank\'s written approval. Do not buy machinery or pay a vendor for the new idea before the sanction.\n\n' + FOOT.en,
          'हाँ, आम तौर पर आप बाद में कारोबार की गतिविधि बदल या जोड़ सकते हैं। उद्यम पोर्टल पर आप अपने रजिस्ट्रेशन की जानकारी (गतिविधियों सहित) मुफ़्त में अपडेट कर सकते हैं, नई रजिस्ट्रेशन फ़ीस नहीं लगती। अगर लोन या सब्सिडी जुड़ी है तो बदलाव के बारे में मंज़ूरी से पहले बैंक और अपने DIC को बताएँ; मंज़ूरी के बाद प्रोजेक्ट में बदलाव के लिए आमतौर पर बैंक की लिखित अनुमति चाहिए। मंज़ूरी से पहले नए आइडिया के लिए मशीन न खरीदें और किसी विक्रेता को भुगतान न करें।\n\n' + FOOT.hi,
          'होय, सहसा तुम्ही नंतर व्यवसायाची कृती बदलू किंवा वाढवू शकता. उद्यम पोर्टलवर तुम्ही तुमच्या नोंदणीची माहिती (कृतींसह) मोफत अपडेट करू शकता, नवीन नोंदणी फी लागत नाही. कर्ज किंवा अनुदान यात असेल तर बदलाबद्दल मंजुरीपूर्वी बँक आणि तुमच्या DIC ला सांगा; मंजुरीनंतर प्रकल्पात बदल करण्यासाठी सहसा बँकेची लेखी परवानगी लागते. मंजुरीपूर्वी नवीन कल्पनेसाठी मशीन घेऊ नका आणि विक्रेत्याला पैसे देऊ नका.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'emi_meaning',
    test: (t) => EMIW.test(t) && MEANQ.test(t) && !NOUNS_DIGITS.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'EMI stands for Equated Monthly Instalment. It is the fixed amount you pay the bank every month to repay a loan; each payment covers part of the loan amount and part of the interest. Your EMI depends on the loan amount, the interest rate and the number of years. Tell me an amount and the years and I can give you a rough figure; the bank\'s final rate and fees decide the real one.\n\n' + FOOT.en,
          'EMI का मतलब है समान मासिक किस्त। यह वह तय रकम है जो आप लोन चुकाने के लिए हर महीने बैंक को देते हैं; हर किस्त में लोन की रकम का हिस्सा और ब्याज का हिस्सा होता है। आपकी EMI लोन की रकम, ब्याज दर और सालों की संख्या पर निर्भर है। रकम और साल बताइए, मैं मोटा अंदाज़ा दे दूँगा; असली रकम बैंक की अंतिम दर और शुल्क से तय होती है।\n\n' + FOOT.hi,
          'EMI म्हणजे समान मासिक हप्ता. कर्ज फेडण्यासाठी तुम्ही दर महिन्याला बँकेला भरता ती ठरलेली रक्कम; प्रत्येक हप्त्यात कर्जाच्या रकमेचा भाग आणि व्याजाचा भाग असतो. तुमचा EMI कर्जाची रक्कम, व्याजदर आणि वर्षांची संख्या यावर अवलंबून असतो. रक्कम आणि वर्षे सांगा, मी ढोबळ आकडा देईन; खरी रक्कम बँकेचा अंतिम दर आणि शुल्क यावरून ठरते.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'term_vs_wc',
    test: (t) => TERMLOAN.test(t) && WCAPW.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'A term loan is a loan for buying long-lasting things such as machinery, equipment or a vehicle; it is repaid in fixed monthly instalments over several years. Working capital is money for the day-to-day running of the business, such as raw material, stock, rent and salaries; it is usually a cash-credit or overdraft limit that the bank renews, and you pay interest on what you use. Many small businesses need both. The terms depend on the bank and the scheme, so ask your branch.\n\n' + FOOT.en,
          'टर्म लोन मशीन, उपकरण या गाड़ी जैसी लंबे समय तक चलने वाली चीज़ें खरीदने के लिए होता है; इसे कई सालों में तय मासिक किस्तों में चुकाया जाता है। वर्किंग कैपिटल कारोबार के रोज़ के खर्च, जैसे कच्चा माल, स्टॉक, किराया और वेतन के लिए पैसा है; यह आमतौर पर कैश-क्रेडिट या ओवरड्राफ़्ट लिमिट होती है जिसे बैंक नवीनीकृत करता है, और आप जितना इस्तेमाल करें उतने पर ब्याज देते हैं। कई छोटे कारोबारों को दोनों चाहिए। शर्तें बैंक और योजना पर निर्भर हैं, इसलिए अपनी शाखा से पूछें।\n\n' + FOOT.hi,
          'मुदत कर्ज (टर्म लोन) मशीन, उपकरणे किंवा वाहन अशा दीर्घकाळ टिकणाऱ्या गोष्टी घेण्यासाठी असते; ते अनेक वर्षांत ठरलेल्या मासिक हप्त्यांत फेडले जाते. खेळते भांडवल (वर्किंग कॅपिटल) म्हणजे व्यवसायाच्या रोजच्या खर्चासाठी, जसे कच्चा माल, स्टॉक, भाडे आणि पगार, लागणारा पैसा; तो सहसा कॅश-क्रेडिट किंवा ओव्हरड्राफ्ट मर्यादा असते जी बँक नूतनीकृत करते, आणि तुम्ही जेवढे वापरता त्यावर व्याज देता. अनेक लहान व्यवसायांना दोन्ही लागतात. अटी बँक आणि योजनेनुसार वेगळ्या असतात, म्हणून तुमच्या शाखेला विचारा.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'repay_years',
    test: (t) => YEARSQ.test(t) && REPAYW.test(t) && (LOANW.test(t) || R_REPAYWORD.test(t)) && !NOUNS_DIGITS.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'For small business loans the repayment period is usually about 3 to 7 years for a term loan, and it can be longer for some schemes or loans against assets. Under PMEGP, as per the scheme guidelines, repayment is generally 3 to 7 years after an initial moratorium of a few months. Working-capital limits are normally renewed every year. The bank sets the exact period when it sanctions the loan, so ask your branch; a longer period lowers the monthly instalment but increases the total interest.\n\n' + FOOT.en,
          'छोटे कारोबार के लोन में चुकाने की अवधि आमतौर पर टर्म लोन के लिए लगभग 3 से 7 साल होती है, और कुछ योजनाओं या संपत्ति पर लोन में इससे लंबी भी हो सकती है। PMEGP में, योजना गाइडलाइन के अनुसार, कुछ महीनों की शुरुआती छूट अवधि के बाद चुकौती आमतौर पर 3 से 7 साल में होती है। वर्किंग कैपिटल लिमिट आमतौर पर हर साल नवीनीकृत होती है। सटीक अवधि बैंक लोन मंज़ूर करते समय तय करता है, इसलिए अपनी शाखा से पूछें; लंबी अवधि से मासिक किस्त कम होती है लेकिन कुल ब्याज बढ़ता है।\n\n' + FOOT.hi,
          'लहान व्यवसायाच्या कर्जासाठी फेडण्याचा कालावधी सहसा मुदत कर्जासाठी साधारण 3 ते 7 वर्षे असतो, आणि काही योजनांमध्ये किंवा मालमत्तेवरील कर्जात तो जास्तही असू शकतो. PMEGP मध्ये, योजना मार्गदर्शक तत्त्वांनुसार, काही महिन्यांच्या सुरुवातीच्या सवलत कालावधीनंतर परतफेड सहसा 3 ते 7 वर्षांत होते. खेळते भांडवल मर्यादा सहसा दरवर्षी नूतनीकृत होते. नेमका कालावधी बँक कर्ज मंजूर करताना ठरवते, म्हणून तुमच्या शाखेला विचारा; जास्त कालावधीमुळे मासिक हप्ता कमी होतो पण एकूण व्याज वाढते.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'business_bank_account',
    test: (t) => ACCOUNT.test(t) && BUSNAME.test(t) && NEEDQ.test(t) && !R_EMIWORD.test(t),
    make: (l) => bankAccountAnswer(l),
  },
  {
    id: 'dic_hours',
    test: (t) => DICW.test(t) && HOURSQ.test(t) && !R_COMPLAINT.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'The District Industries Centre (DIC) is a government office, so it usually works on weekdays, roughly from 10 am to 5 pm, and stays closed on public holidays and often on Sundays. The exact timings differ by state and district, so call the office or check your state industries department website before you go, and carry your Aadhaar, PAN and project papers. There is no fee to meet the DIC.\n\n' + FOOT.en,
          'ज़िला उद्योग केंद्र (DIC) एक सरकारी दफ़्तर है, इसलिए यह आमतौर पर कार्यदिवसों में लगभग सुबह 10 से शाम 5 बजे तक चलता है और सार्वजनिक छुट्टियों व अक्सर रविवार को बंद रहता है। सही समय राज्य और ज़िले के अनुसार अलग होता है, इसलिए जाने से पहले दफ़्तर को फ़ोन करें या अपने राज्य के उद्योग विभाग की वेबसाइट देखें, और आधार, PAN व प्रोजेक्ट के कागज़ साथ रखें। DIC से मिलने की कोई फ़ीस नहीं है।\n\n' + FOOT.hi,
          'जिल्हा उद्योग केंद्र (DIC) हे सरकारी कार्यालय आहे, त्यामुळे ते सहसा कामाच्या दिवशी साधारण सकाळी 10 ते सायंकाळी 5 पर्यंत चालते आणि सार्वजनिक सुट्ट्यांना व अनेकदा रविवारी बंद असते. नेमकी वेळ राज्य आणि जिल्ह्यानुसार वेगळी असते, म्हणून जाण्यापूर्वी कार्यालयाला फोन करा किंवा तुमच्या राज्याच्या उद्योग विभागाची वेबसाइट पाहा, आणि आधार, PAN व प्रकल्पाची कागदपत्रे सोबत ठेवा. DIC ला भेटण्यासाठी कोणतीही फी नाही.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'family_owner',
    test: (t) => FAMILY.test(t) && OWNERW.test(t) && CANQ.test(t) && R_BUSINESSNOUN.test(t) && t.split(/\s+/).length <= 16,
    make: (l) =>
      R(
        'Yes',
        T3(
          l,
          'Yes, in general any adult can own a proprietorship, so your wife (or another family member) can be the owner of the business. The owner is the person who registers on Udyam, applies for the loan and signs the papers, using her own Aadhaar and PAN. Some schemes give extra benefits when the owner is a woman, for example a higher subsidy percentage under PMEGP, as per the scheme guidelines. The bank will check the applicant\'s own details, so the person named as owner should be the one who actually runs the business. Confirm the details with your DIC or bank.\n\n' + FOOT.en,
          'हाँ, सामान्यतः कोई भी वयस्क प्रोप्राइटरशिप का मालिक हो सकता है, इसलिए आपकी पत्नी (या परिवार का कोई और सदस्य) कारोबार की मालिक हो सकती हैं। मालिक वही होता है जो उद्यम पर रजिस्ट्रेशन करता है, लोन के लिए आवेदन करता है और कागज़ों पर दस्तखत करता है, अपने आधार और PAN के साथ। कुछ योजनाओं में मालिक महिला हो तो अतिरिक्त लाभ मिलता है, जैसे योजना गाइडलाइन के अनुसार PMEGP में ज़्यादा सब्सिडी प्रतिशत। बैंक आवेदक की अपनी जानकारी जाँचेगा, इसलिए मालिक के रूप में जिसका नाम हो वही कारोबार चलाने वाला हो। विवरण अपने DIC या बैंक से पक्का कर लें।\n\n' + FOOT.hi,
          'होय, साधारणपणे कोणताही प्रौढ व्यक्ती प्रोप्रायटरशिपची मालक असू शकते, त्यामुळे तुमची पत्नी (किंवा कुटुंबातील दुसरी सदस्य) व्यवसायाची मालक असू शकते. मालक म्हणजे जी उद्यम नोंदणी करते, कर्जासाठी अर्ज करते आणि कागदपत्रांवर सही करते, स्वतःच्या आधार आणि PAN सह. काही योजनांमध्ये मालक महिला असल्यास अतिरिक्त लाभ मिळतो, उदा. योजना मार्गदर्शक तत्त्वांनुसार PMEGP मध्ये जास्त अनुदान टक्केवारी. बँक अर्जदाराची स्वतःची माहिती तपासेल, म्हणून मालक म्हणून ज्याचे नाव असेल तिनेच व्यवसाय चालवणे योग्य. तपशील तुमच्या DIC किंवा बँकेकडे पक्के करा.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'fssai',
    test: (t) => FSSAI.test(t) && !HARD_BLOCK.test(t),
    make: (l) =>
      R(
        'Yes',
        T3(
          l,
          'Yes, a food business such as a bakery needs an FSSAI food licence or registration before it sells anything. As per the FSSAI rules, a small business with yearly turnover up to about ₹12 lakh takes a basic registration, one above that takes a State licence (up to about ₹20 crore) and a larger one a Central licence. You apply online on FoSCoS (foscos.fssai.gov.in); the government fee is small and fixed, so never pay an agent extra. You also usually need a local shop or trade licence and, if your turnover crosses the limit, GST. Confirm the category with your DIC or the food safety officer.\n\n' + FOOT.en,
          'हाँ, बेकरी जैसे खाद्य कारोबार को कुछ भी बेचने से पहले FSSAI फ़ूड लाइसेंस या रजिस्ट्रेशन चाहिए। FSSAI के नियमों के अनुसार सालाना टर्नओवर लगभग ₹12 लाख तक के छोटे कारोबार को सामान्य रजिस्ट्रेशन, उससे ऊपर वाले को राज्य लाइसेंस (लगभग ₹20 करोड़ तक) और उससे बड़े को केंद्रीय लाइसेंस लेना होता है। आवेदन FoSCoS (foscos.fssai.gov.in) पर ऑनलाइन होता है; सरकारी शुल्क छोटा और तय है, इसलिए किसी एजेंट को ज़्यादा पैसे न दें। आमतौर पर स्थानीय दुकान या ट्रेड लाइसेंस भी चाहिए और टर्नओवर सीमा पार करे तो GST। श्रेणी अपने DIC या खाद्य सुरक्षा अधिकारी से पक्की करें।\n\n' + FOOT.hi,
          'होय, बेकरीसारख्या अन्न व्यवसायाला काहीही विकण्यापूर्वी FSSAI फूड लायसन्स किंवा नोंदणी लागते. FSSAI च्या नियमांनुसार वार्षिक उलाढाल सुमारे ₹12 लाखांपर्यंतच्या लहान व्यवसायाला मूलभूत नोंदणी, त्यापेक्षा जास्त असलेल्याला राज्य लायसन्स (सुमारे ₹20 कोटींपर्यंत) आणि त्याहून मोठ्याला केंद्रीय लायसन्स घ्यावे लागते. अर्ज FoSCoS (foscos.fssai.gov.in) वर ऑनलाइन होतो; सरकारी शुल्क लहान आणि ठरलेले आहे, म्हणून एजंटला जास्त पैसे देऊ नका. सहसा स्थानिक दुकान किंवा ट्रेड परवाना आणि उलाढाल मर्यादा ओलांडल्यास GST सुद्धा लागतो. श्रेणी तुमच्या DIC किंवा अन्न सुरक्षा अधिकाऱ्याकडे पक्की करा.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'gst_small_shop',
    test: (t) => GSTW.test(t) && NEEDQ.test(t) && SMALLSHOP.test(t) && !UDYAM.test(t) && !R_WHATIS.test(t),
    make: (l) =>
      R(
        'Depends',
        T3(
          l,
          'It depends on your yearly sales. As per the GST rules, a business that only supplies services (for example tailoring or stitching work) must usually register once its turnover crosses about ₹20 lakh, and a business that sells goods (for example ready-made garments) about ₹40 lakh; these limits are lower in some states. You need GST earlier if you sell to other states or online through e-commerce sites. Below the limit you may still register voluntarily, for example to claim input tax credit. Register yourself on gst.gov.in; the government fee is ₹0, and never pay an agent. Confirm your limit with a tax professional or the GST helpdesk.\n\n' + FOOT.en,
          'यह आपकी सालाना बिक्री पर निर्भर है। GST नियमों के अनुसार जो कारोबार सिर्फ़ सेवाएँ देता है (जैसे सिलाई का काम) उसे आमतौर पर टर्नओवर लगभग ₹20 लाख पार होने पर रजिस्ट्रेशन कराना होता है, और जो सामान बेचता है (जैसे रेडीमेड कपड़े) उसे लगभग ₹40 लाख पर; कुछ राज्यों में ये सीमाएँ कम हैं। दूसरे राज्यों में या ई-कॉमर्स साइट पर ऑनलाइन बेचने पर GST पहले ही लगता है। सीमा से नीचे भी आप स्वेच्छा से रजिस्ट्रेशन कर सकते हैं, जैसे इनपुट टैक्स क्रेडिट के लिए। gst.gov.in पर खुद रजिस्टर करें; सरकारी फ़ीस ₹0 है, और किसी एजेंट को पैसे न दें। अपनी सीमा किसी टैक्स सलाहकार या GST हेल्पडेस्क से पक्की करें।\n\n' + FOOT.hi,
          'हे तुमच्या वार्षिक विक्रीवर अवलंबून आहे. GST नियमांनुसार जो व्यवसाय फक्त सेवा देतो (उदा. शिवणकाम) त्याला सहसा उलाढाल सुमारे ₹20 लाख ओलांडल्यावर नोंदणी करावी लागते, आणि जो वस्तू विकतो (उदा. तयार कपडे) त्याला सुमारे ₹40 लाखांवर; काही राज्यांत या मर्यादा कमी आहेत. दुसऱ्या राज्यांत किंवा ई-कॉमर्स साइटवर ऑनलाइन विकल्यास GST आधीच लागतो. मर्यादेखालीही तुम्ही स्वेच्छेने नोंदणी करू शकता, उदा. इनपुट टॅक्स क्रेडिटसाठी. gst.gov.in वर स्वतः नोंदणी करा; सरकारी फी ₹0 आहे, आणि एजंटला पैसे देऊ नका. तुमची मर्यादा कर सल्लागार किंवा GST हेल्पडेस्ककडे पक्की करा.\n\n' + FOOT.mr
        )
      ),
  },
  {
    id: 'shop_licence',
    test: (t) => SHOPLIC.test(t) && NEEDQ.test(t) && !FSSAI.test(t),
    make: (l) =>
      R(
        'Yes',
        T3(
          l,
          'Most states ask a shop to register under the state Shops and Establishments Act (a "shop licence" or Gumasta), and some towns also ask for a trade licence from the municipality or gram panchayat. It is usually done online or at the local labour or municipal office for a small fee. The rules and fees differ by state and by the type of shop, so check your state\'s labour department portal or ask your DIC. Food, medicine and some other shops need extra licences on top of this. Never pay an agent more than the official fee.\n\n' + FOOT.en,
          'ज़्यादातर राज्य दुकान को राज्य के दुकान एवं प्रतिष्ठान अधिनियम (Shops and Establishments Act) के तहत रजिस्टर कराने को कहते हैं (जिसे "दुकान लाइसेंस" या गुमास्ता कहा जाता है), और कुछ शहरों में नगरपालिका या ग्राम पंचायत से ट्रेड लाइसेंस भी चाहिए। यह आमतौर पर ऑनलाइन या स्थानीय श्रम या नगरपालिका कार्यालय में छोटी फ़ीस पर होता है। नियम और फ़ीस राज्य और दुकान के प्रकार के अनुसार अलग हैं, इसलिए अपने राज्य के श्रम विभाग का पोर्टल देखें या DIC से पूछें। खाने, दवा और कुछ अन्य दुकानों को इसके ऊपर अतिरिक्त लाइसेंस चाहिए। किसी एजेंट को सरकारी फ़ीस से ज़्यादा पैसे न दें।\n\n' + FOOT.hi,
          'बहुतेक राज्ये दुकानाला राज्याच्या दुकाने व आस्थापना कायद्यांतर्गत (Shops and Establishments Act) नोंदणी करायला सांगतात (ज्याला "दुकान परवाना" किंवा गुमास्ता म्हणतात), आणि काही शहरांत नगरपालिका किंवा ग्रामपंचायतीकडून ट्रेड परवानाही लागतो. हे सहसा ऑनलाइन किंवा स्थानिक कामगार किंवा नगरपालिका कार्यालयात लहान फीमध्ये होते. नियम आणि फी राज्य आणि दुकानाच्या प्रकारानुसार वेगळी असते, म्हणून तुमच्या राज्याच्या कामगार विभागाचे पोर्टल पाहा किंवा DIC ला विचारा. अन्न, औषध आणि काही इतर दुकानांना यावर अतिरिक्त परवाने लागतात. एजंटला सरकारी फीपेक्षा जास्त पैसे देऊ नका.\n\n' + FOOT.mr
        )
      ),
  },
];

/** a vetted Round 6 FAQ answer by id (used by Round 7 for spelling variants the Round 6 test missed) */
export function r6Faq(id: string, l: R6Lang): R6Answer | null {
  const f = FAQS.find((x) => x.id === id);
  return f ? f.make(l) : null;
}

function bankAccountAnswer(l: R6Lang): R6Answer {
  return R(
    'Depends',
    T3(
      l,
      'Banks usually want a separate bank account in the name of the business (a current account for most businesses), and a loan or subsidy is normally paid into it. For a proprietorship the account is opened in the owner\'s name together with the business name, using the Udyam registration and your KYC. A separate account also keeps business and personal money apart and helps when you apply for a loan. The exact requirement depends on the bank and the scheme, so ask your branch.\n\n' + FOOT.en,
      'बैंक आमतौर पर कारोबार के नाम से अलग बैंक खाता (ज़्यादातर कारोबारों के लिए चालू खाता) चाहते हैं, और लोन या सब्सिडी आमतौर पर उसी में आती है। प्रोप्राइटरशिप में यह खाता मालिक के नाम के साथ कारोबार के नाम से उद्यम रजिस्ट्रेशन और आपके KYC के आधार पर खुलता है। अलग खाता कारोबार और निजी पैसे को अलग रखता है और लोन के आवेदन में मदद करता है। सटीक ज़रूरत बैंक और योजना पर निर्भर है, इसलिए अपनी शाखा से पूछें।\n\n' + FOOT.hi,
      'बँका सहसा व्यवसायाच्या नावाने वेगळे बँक खाते (बहुतेक व्यवसायांसाठी चालू खाते) मागतात, आणि कर्ज किंवा अनुदान सहसा त्यातच जमा होते. प्रोप्रायटरशिपमध्ये हे खाते मालकाच्या नावासोबत व्यवसायाच्या नावाने उद्यम नोंदणी आणि तुमच्या KYC वरून उघडले जाते. वेगळे खाते व्यवसाय आणि वैयक्तिक पैसे वेगळे ठेवते आणि कर्जासाठी अर्ज करताना मदत करते. नेमकी गरज बँक आणि योजनेनुसार असते, म्हणून तुमच्या शाखेला विचारा.\n\n' + FOOT.mr
    )
  );
}

/**
 * PMEGP steps / which bank, then the ordinary-question list. Returns null for anything in the risky cluster: those are answered
 * only by the older vetted templates.
 */
export function processAnswerFor(question: string, l: R6Lang): R6Answer | null {
  const q = String(question || '');
  if (!q.trim()) return null;
  const t = fold(q);
  if (HARD_BLOCK.test(t) && !PMEGP.test(t)) return null;
  if (hasHardRiskWords(q) && !PMEGP.test(t)) return null;
  const risk = analyzeRisk(q);
  if (risk.fired) return null;
  // PMEGP application steps / which bank
  if (PMEGP.test(t) && !NOT_PMEGP_PROCESS.test(t) && !ALREADY.test(t) && !hasHardRiskWords(q)) {
    const bank = BANKQ.test(t) && WHICHQ.test(t);
    if (bank || HOWQ.test(t) || (WHICHQ.test(t) && PMEGP_PROCESS.test(t))) return pmegpAnswer(l, bank);
    if (PMEGP_WHAT.test(t)) return pmegpWhat(l);
  }
  for (const f of FAQS) if (f.test(t)) return f.make(l);
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// 3. Does the question really ask for an amount?
// ---------------------------------------------------------------------------------------------------------------------
const NON_AMOUNT = frx(
  /what\s+(?:is|does|are)\b|meaning|difference|how\s+many\s+years|how\s+long|how\s+(?:do|to|can)\s+i\b|can\s+i\s+(?:change|update)|क्या\s*(?:होता|होती|होते|है)|मतलब|फ़र्क|फर्क|फरक|कितने\s*(?:साल|वर्ष)|कब\s*तक|बदल|म्हणजे|काय\s*असते|काय\s*आहे|किती\s*(?:वर्षे|वर्ष)|कैसे|कसा|कशी|कसे|समझा|समजाव|क्यों|का\s*मतलब|\bwhy\b|कारण|कशासाठी|कशाला|\bwho\b|कौन\s*होता|\bwhen\b|कितने\s*दिन|किती\s*दिवस|कितना\s*समय|कितने\s*महीने|किती\s*महिने|how\s+many\s+(?:days|months|weeks)|how\s+soon|\bwhere\b|कहाँ|कुठे|कधी|कब\b/,
);
const AMOUNT_ASK = frx(
  /how\s+much\s+(?:subsid|loan|emi|will|can|would|money|do\s+i\s+get)|how\s+much\s+(?:is|will\s+be)\s+(?:the\s+)?(?:subsid|loan|emi|instal)|\bamount\b|total\s+cost|your\s+share|monthly\s+(?:payment|instal)|\bemi\b|ईएमआई|ईएमआय|कितनी\s*(?:सब्सिडी|सबसिडी)|कितना\s*(?:लोन|कर्ज|अनुदान|ऋण)|कितने\s*(?:रुपये|रुपए|लाख)|किती\s*(?:अनुदान|सबसिडी|सब्सिडी|कर्ज|रुपये|लाख|हप्ता)|will\s+i\s+get|can\s+i\s+get|\bmilega|मिलेगा|मिळेल|मिलेगी|\bestimate|अंदाज|अनुमान/,
);
/** true when the question asks for an amount (subsidy, loan, EMI, cost); false for a definition / how / why / when question. */
export function wantsEstimate(question: string): boolean {
  const t = fold(question);
  if (AMOUNT_ASK.test(t)) return true;
  if (NON_AMOUNT.test(t)) return false;
  return true;
}
