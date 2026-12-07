/**
 * Short, plain advisor answers for common questions, plus spelling-tolerant
 * (Roman / Hinglish / typo) detectors for the hard safety rules.
 *
 * The long rule essays in advisorRules.ts stay for the hard rules. This file
 * adds: greetings, "will I surely get the loan", "what is a GST number", and a
 * short "I am not sure, ask your DIC" answer.
 */
import { romanNormalize } from '../data/businessLicences';
import { getGstThresholdForState, DEFAULT_SCHEME_RULES, type SchemeRuleParameters } from '../data/schemeRules';
import { LOCALIZED_FOOTER, toRuleLang, type RuleLang } from '../data/advisorRuleTranslations';

export type PlainLang = 'en' | 'hi' | 'mr';

export function plainLang(languageCode: string | undefined, question: string): PlainLang {
  const rl = toRuleLang(languageCode);
  if (rl) return rl;
  if (/[ऀ-ॿ]/.test(question)) return /[ळ]|आहे|काय|माझ|मला|करू|मिळ/.test(question) ? 'mr' : 'hi';
  return 'en';
}

const EN_FOOTER = 'Confirm with your District Industries Centre or bank before paying anything.';
const footer = (l: PlainLang) => (l === 'en' ? EN_FOOTER : LOCALIZED_FOOTER[l as RuleLang]);

// ---------------------------------------------------------------------------
// Roman / typo-tolerant flags for the hard safety rules
// ---------------------------------------------------------------------------

const MACHINE = /ma[sc]h?i?ne?|mesin|upkaran|chakki|girni|oven|loom|\bcnc\b|ghani/;
const BEFORE = /\b(?:pehle|pahle|pehele|pahile|pahila|aadhi|adhi|agodar|purvi|purvee)\b/;
const BUY = /(?:karid|karidu|kharid|lena|lelu|le\s?lu|le\s?lun|le\s?loon|le\s?lo|vikat|ghyaych|ghyav|ghe\s?u|ghevu)/;

/** "machine pehle kharid lun" with no mention of loan or sanction. */
export function romanBuyBeforeSanction(rawQuestion: string): boolean {
  const n = romanNormalize(rawQuestion);
  return MACHINE.test(n) && BEFORE.test(n) && BUY.test(n);
}

/** "dono subsidy milegi", "dono subsidi", "dusri subsidy bhi". */
export function romanDoubleSubsidy(rawQuestion: string): boolean {
  const n = romanNormalize(rawQuestion);
  const sub = /subs?i?d[iy]e?s?|anudan|anudaan|sabsidi|sabsidy/.test(n);
  const both = /\b(?:dono|donon|dono\s?hi|dono\s?milegi|dusri|dusra|doosri|dusari|donhi|donhi|dogi|dogehi|both|ek\s?hi\s?macine|ek\s?hi\s?mashin)\b/.test(n) || /\bdo\s+subs/.test(n);
  return sub && both;
}

/** "agent ko paise dun", "paise deke registration", "agent se udyam banwau". */
export function romanAgentFee(rawQuestion: string): boolean {
  const n = romanNormalize(rawQuestion);
  const agent = /\b(?:agent|agant|ejent|dalal|dalaal|broker|consultant|middleman|bicholia|bichauliya|vichauliya)\b/.test(n);
  const pay = /\b(?:paise|paisa|pese|rupaye|rupay|rupees|fees?|fee|charge|charges|commission|comision|pay|dun|du|dena|dene|dunga|dungi|deu|dyaych|dyayche|deke|dekar|dene)\b/.test(n);
  const reg = /(?:regist|rejist|rajist|panjik|nondan|udyam|udyog\s?aadhaar|gst|pmegp|license|licence)/.test(n);
  return (agent && pay) || (agent && reg) || (pay && /regist|rejist|rajist|registr/.test(n) && /\b(?:deke|dekar|dyaych|dyayche|dene|dun|du|dena)\b/.test(n));
}

// ---------------------------------------------------------------------------
// Plain answers
// ---------------------------------------------------------------------------

export type PlainRuleId = 'plain_greeting' | 'plain_loan_certainty' | 'plain_gst_basics';

export interface PlainAnswer {
  ruleId: PlainRuleId;
  verdict?: 'Yes' | 'No' | 'Depends';
  answer: string;
}

const GREETING_RE =
  /^(?:hi+|hii+|hello+|hey+|hlo|namaste|namaskar|namaskaar|namaskara|pranam|ram\s?ram|jai\s?hind|good\s+(?:morning|afternoon|evening)|नमस्ते|नमस्कार|नमस्कर|हॅलो|हेलो|हलो|हाय|राम\s?राम|प्रणाम)(?:\s+(?:ji|sir|madam|jee|dost|bhai|दोस्त|जी))?[\s!.,?]*$/i;

export function isGreeting(question: string): boolean {
  const q = question.trim();
  if (!q || q.split(/\s+/).length > 4) return false;
  return GREETING_RE.test(q) || GREETING_RE.test(romanNormalize(q));
}

const LOAN_WORD = /(?:\bloan\b|\bkarj\b|\bkarz\b|\bkarja\b|कर्ज|लोन|ऋण)/i;
const CERTAIN_WORD =
  /(?:pak+a|pak+i|zaroor|jaroor|jarur|surely|sure\b|guarante|confirm|definitely|for\s+sure|nakki|nakki\s?milel|milel\s?na|mil\s?jayega|mil\s?jaayega|mil\s?jaega|milega\s?na|milega\s?hi|milna\s?hi|पक्का|पक्की|ज़रूर|जरूर|गारंटी|नक्की|मिळेलच|मिलेगा\s*ही|मिल\s*जाएगा|मिळेल\s*ना|मिलेगा\s*ना)/i;
const GET_WORD = /(?:mil(?:ega|egi|ega|jayega|jaega|na|el|el\s?na)|get|will\s+i|milel|मिलेगा|मिलेगी|मिळेल|मिल\s*जाएगा|मिल\s*जाएगी)/i;

export function isLoanCertaintyQuestion(question: string): boolean {
  const n = romanNormalize(question);
  return (LOAN_WORD.test(question) || LOAN_WORD.test(n)) && (CERTAIN_WORD.test(question) || CERTAIN_WORD.test(n)) && (GET_WORD.test(question) || GET_WORD.test(n));
}

const GST_WORD = /\bgst\b|\bgstin\b|जीएसटी|जी\s*एस\s*टी/i;
const GST_WHAT = /(?:what\s+is|whats|what's|explain|meaning|number\s+kya|kya\s+hai|kya\s+hota|kya\s+hota\s+hai|kya\s+he|kay\s+aahe|kay\s+ahe|mhanje\s+kay|mhanje|क्या\s*है|क्या\s*होता|काय\s*आहे|म्हणजे\s*काय|do\s+i\s+need|need\s+gst|gst\s+chahiye|chahiye\s+kya|lagta\s+hai|lagega|lagto|lagel|lagu\s+hota|zaroori|zaruri|जरूरी|ज़रूरी|चाहिए|लगता\s*है|लगेगा|लागतो|लागेल|आवश्यक|गरज)/i;
const GST_HAS_FIGURES = /(?:\d+\s*(?:lakhs?|lacs?|l\b|crores?|cr\b|लाख|करोड़|कोटी)|inter[\s-]?state|outside\s+(?:my\s+)?state|amazon|flipkart|e[\s-]?commerce)/i;

export function isGstBasicsQuestion(question: string): boolean {
  if (!(GST_WORD.test(question) || /\bgst\b/.test(romanNormalize(question)))) return false;
  if (GST_HAS_FIGURES.test(question)) return false;
  return GST_WHAT.test(question) || GST_WHAT.test(romanNormalize(question));
}

export interface PlainContext {
  question: string;
  languageCode?: string;
  stateCode: string;
  stateName: string;
  schemeRules?: SchemeRuleParameters;
}

export function evaluatePlainAnswer(ctx: PlainContext): PlainAnswer | null {
  const q = (ctx.question || '').trim();
  if (!q) return null;
  const l = plainLang(ctx.languageCode, q);

  if (isGreeting(q)) {
    const text =
      l === 'mr'
        ? 'नमस्कार! मी तुमचा UdyamSetu सल्लागार आहे. मला विचारा: उद्यम नोंदणी, परवाने, अनुदान किंवा बँक कर्ज याबद्दल.'
        : l === 'hi'
        ? 'नमस्ते! मैं आपका UdyamSetu सलाहकार हूँ। मुझसे पूछिए: उद्यम रजिस्ट्रेशन, लाइसेंस, सब्सिडी या बैंक लोन के बारे में।'
        : 'Hello! I am your UdyamSetu advisor. Ask me about Udyam registration, licences, subsidies or a bank loan.';
    return { ruleId: 'plain_greeting', answer: text };
  }

  if (isLoanCertaintyQuestion(q)) {
    const text =
      l === 'mr'
        ? ['खात्रीची हमी देता येत नाही. कर्ज मिळेल असे कोणीही सांगू शकत नाही; कर्ज द्यायचे की नाही हे बँक ठरवते.', '', 'तुमचा प्रकल्प अहवाल (DPR), उद्यम नोंदणी, KYC कागदपत्रे आणि परतफेडीची क्षमता यावर बँक निर्णय घेते.', footer('mr')].join('\n')
        : l === 'hi'
        ? ['पक्का वादा नहीं किया जा सकता। लोन मिलेगा, यह कोई नहीं कह सकता; लोन देना है या नहीं, यह बैंक तय करता है।', '', 'बैंक आपकी प्रोजेक्ट रिपोर्ट (DPR), उद्यम रजिस्ट्रेशन, KYC कागज़ात और चुकाने की क्षमता देखकर फ़ैसला करता है।', footer('hi')].join('\n')
        : ['Cannot be promised. Nobody can promise you a loan; the bank decides.', '', 'The bank looks at your project report (DPR), Udyam registration, KYC papers and your ability to repay. A clear plan and complete papers improve your chances.', footer('en')].join('\n');
    return { ruleId: 'plain_loan_certainty', verdict: 'Depends', answer: text };
  }

  if (isGstBasicsQuestion(q)) {
    const rules = ctx.schemeRules ?? DEFAULT_SCHEME_RULES;
    const gst = getGstThresholdForState(ctx.stateCode, rules);
    const text =
      l === 'mr'
        ? [
            'GST क्रमांक (GSTIN) हा तुमच्या व्यवसायाचा 15 अंकी कर नोंदणी क्रमांक आहे. तो gst.gov.in वर मोफत (सरकारी शुल्क ₹0) मिळतो.',
            '',
            `साधारणपणे वार्षिक विक्री मर्यादा ओलांडल्यास (${ctx.stateName}: वस्तू ₹${gst.goodsLakhs} लाख, सेवा ₹${gst.servicesLakhs} लाख) GST लागतो. दुसऱ्या राज्यात किंवा ऑनलाइन विक्री असल्यास सहसा पहिल्या दिवसापासून लागतो.`,
            'यापेक्षा कमी विक्री असेल तर तो सहसा ऐच्छिक असतो. नक्की काय लागू आहे ते DIC किंवा कर सल्लागाराकडून खात्री करा.',
            footer('mr'),
          ].join('\n')
        : l === 'hi'
        ? [
            'GST नंबर (GSTIN) आपके व्यवसाय का 15 अंकों का कर रजिस्ट्रेशन नंबर है। यह gst.gov.in पर मुफ़्त (सरकारी शुल्क ₹0) मिलता है।',
            '',
            `आमतौर पर सालाना बिक्री की सीमा पार होने पर GST लगता है (${ctx.stateName}: सामान ₹${gst.goodsLakhs} लाख, सेवा ₹${gst.servicesLakhs} लाख)। दूसरे राज्य में या ऑनलाइन बिक्री हो तो आमतौर पर पहले दिन से लगता है।`,
            'इससे कम बिक्री पर यह आमतौर पर वैकल्पिक होता है। आप पर क्या लागू है, यह DIC या टैक्स सलाहकार से पक्का कर लें।',
            footer('hi'),
          ].join('\n')
        : [
            'A GST number (GSTIN) is the 15-digit tax registration number of your business. You get it free (government fee ₹0) on gst.gov.in.',
            '',
            `You usually need it once yearly sales cross the limit (${ctx.stateName}: ₹${gst.goodsLakhs} lakh for goods, ₹${gst.servicesLakhs} lakh for services), and usually from day one if you sell to another state or online.`,
            'Below that it is usually optional. Confirm what applies to you with your DIC or a tax adviser.',
            footer('en'),
          ].join('\n');
    return { ruleId: 'plain_gst_basics', verdict: 'Depends', answer: text };
  }

  return null;
}

// ---------------------------------------------------------------------------
// Short "not sure" answer, used when the question is off-topic for subsidy,
// loan or documents.
// ---------------------------------------------------------------------------

const ON_TOPIC_RE =
  /(subsid|anudan|loan|karj|karz|emi|bank|scheme|yojana|pmegp|mudra|cgtmse|pmfme|document|kagaz|dastavez|noc|licen[cs]e|registration|udyam|gst|fssai|dpr|project\s+report|interest|byaj|vyaj|capital|margin|dic|दस्तावेज|कागज|लोन|कर्ज|ऋण|सब्सिडी|अनुदान|योजना|बैंक|ब्याज|व्याज|लाइसेंस|परवाना|उद्यम|जीएसटी|रजिस्ट्रेशन|नोंदणी|पंजीकरण|प्रमाणपत्र|कागदपत्र)/i;

export function isOnTopicForRuleEngine(question: string): boolean {
  return ON_TOPIC_RE.test(question) || ON_TOPIC_RE.test(romanNormalize(question));
}

export function buildNotSureAnswer(languageCode: string | undefined, question: string, districtOrState?: string): string {
  const l = plainLang(languageCode, question);
  const where = districtOrState ? ` (${districtOrState})` : '';
  if (l === 'mr') return `मला याची खात्री नाही. तुमच्या जिल्हा उद्योग केंद्राला (DIC)${where} विचारा, किंवा उद्यम नोंदणी, परवाने, अनुदान किंवा बँक कर्ज याबद्दल विचारा.\n\n${LOCALIZED_FOOTER.mr}`;
  if (l === 'hi') return `मुझे इसका पक्का जवाब नहीं पता। अपने जिला उद्योग केंद्र (DIC)${where} से पूछिए, या मुझसे उद्यम रजिस्ट्रेशन, लाइसेंस, सब्सिडी या बैंक लोन के बारे में पूछिए।\n\n${LOCALIZED_FOOTER.hi}`;
  return `I am not sure about that. Please ask your District Industries Centre (DIC)${where}, or ask me about Udyam registration, licences, subsidies or a bank loan.\n\n${EN_FOOTER}`;
}
