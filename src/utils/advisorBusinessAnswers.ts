/**
 * Business-aware, short advisor answers in English, Hindi and Marathi.
 *
 * Why: the advisor used to answer from a generic "manufacturing unit" template, so a medical
 * store was told about pollution-board consent and a kirana shop was told it gets "Rs 0.00
 * lakh subsidy and 0% CGTMSE", while the roadmap cards on the same screen said something else.
 *
 * Now the screen sends the business type and the SAME figures the cards show
 * (BusinessAdvisorContext). The answers below reuse the card sources
 * (businessLicences.ts and subsidyEligibility.ts), so the two can never disagree.
 */
import { BUSINESS_KINDS, pickLang3, type BusinessKindId } from '../data/businessLicences';
import { ELIGIBILITY_TEXT, UNRECOGNISED_TEXT, aboveLimitText, assessSubsidyEligibility, pmegpCeilingFor, pmegpCeilingNote, type SubsidyEligibility } from '../data/subsidyEligibility';
import { fmtLakhs, fmtRupees, localState, toL3 } from '../data/homeL10n';
import { tokenize } from './advisorSafety';
import { wantsEstimate } from './advisorRound6';

export type AdvLang = 'en' | 'hi' | 'mr';

/** What the home screen knows about the business; sent with every advisor question. */
export interface BusinessAdvisorContext {
  kind: BusinessKindId;
  eligibility?: SubsidyEligibility;
  totalLakhs?: number;
  capitalLakhs?: number;
  stateFiveYearLakhs?: number;
  loanLakhs?: number;
  ownShareLakhs?: number;
  ownSharePercent?: number;
  emiInr?: number;
  cgtmsePercent?: number;
  capped?: boolean;
  /** Project is above the PMEGP project-cost limit: no subsidy figure is shown anywhere. */
  aboveSchemeLimit?: boolean;
  schemeCeilingLakhs?: number;
  stateName?: string;
  stateCode?: string;
  gstGoodsLakhs?: number;
  gstServicesLakhs?: number;
}

export type BusinessRuleId =
  | 'business_licence'
  | 'business_subsidy'
  | 'business_loan'
  | 'plain_faq'
  | 'plain_loan_certainty'
  | 'plain_full_subsidy'
  | 'plain_exact_amount'
  | 'plain_loan_rejected'
  | 'plain_injection_refusal';

export interface BusinessAnswer {
  ruleId: BusinessRuleId;
  verdict?: 'Yes' | 'No' | 'Depends';
  answer: string;
}

const T = (l: AdvLang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);

const FOOTER: Record<AdvLang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

// ---------------------------------------------------------------------------
// Question intent
// ---------------------------------------------------------------------------

const has = (re: RegExp, ...texts: string[]) => texts.some((t) => re.test(t));

interface Look {
  raw: string;
  canon: string;
}

function look(question: string): Look {
  const raw = (question || '').toLowerCase();
  return { raw, canon: tokenize(question).map((t) => t.c).join(' ') };
}

const LICENCE_RE = /licen|laisen|laisns|lysen|parvan|parvana|परवान|लाइसेंस|लायसन्स|लायसेंस|\bnoc\b|permit|permission|anumati|अनुमत|pharmacist|फार्मासिस्ट|drug\s*licen|ड्रग/;
const DOCUMENT_RE = /document|dastavez|dastaavej|kagaz|kagad|kagdpatr|kagadpatra|कागद|दस्तावेज|दस्तऐवज|papers?\b|form\s*\d+/;
const SUBSIDY_RE = /subsid|sabsid|anudan|anudaan|अनुदान|सब्सिडी|सबसिडी|pmegp|पीएमईजीपी|margin\s*money|grant|capital\s*subsidy/;
const LOAN_RE = /\bloan\b|karj|karz|कर्ज|लोन|ऋण|\bemi\b|ईएमआई|bank\b|बैंक|बँक|cgtmse|mudra|मुद्रा|interest|byaj|vyaj|ब्याज|व्याज|installment|instalment|kist|किस्त|हप्ता|haptā|hapta/;
const WHAT_RE = /what\s+is|what's|whats|what\s+are|meaning|explain|kya\s+hai|kya\s+hota|kay\s+aahe|kay\s+ahe|mhanje|म्हणजे|क्या\s*है|क्या\s*होता|काय\s*आहे|क्या\s*होती|समझाओ|समजावून/;
const QUANT_RE = /how\s+much|how\s+many|how\s+long|kitna|kitni|kitne|kiti|कितना|कितनी|कितने|किती|amount|limit|maximum|up\s*to|upto|which|kaun|kon\s|कौन|कोणत|documents?|eligib|\bkab\b|kadhi|कब|कधी|\bwhen\b|process|kaise|kasa|कैसे|कसे|apply|how\s+to|percent|%/;
const GET_RE = /(?:will|can|do|could)\s+i\s+(?:get|receive|be\s+given)|\bget\b|milega|milegi|milenge|milel|milte|milnar|milto|mil\s*jayega|mil\s*jayegi|मिलेगा|मिलेगी|मिलेंगे|मिळेल|मिळणार|मिळतो|मिळते|मिल\s*जाएगा|मिल\s*जाएगी|मिळून\s*जाईल|aprove|approve|pass/;
const CONDITIONAL_RE = /\bif\b|\bbefore\b|\bafter\b|\bwhen\b|\bunless\b|pehle|baad|jab\b|agar|jar\b|jevha|तर\b|अगर|जब|जेव्हा|पहले|बाद|नंतर|आधी|पूर्वी/;
const CERTAIN_RE = /guarante|\bpak+a\b|\bpak+i\b|surely|\bsure\b|definite|assured|promise|confirm|nakki|nakkich|zaroor|jaroor|jarur|100\s*%|हमी|गारंटी|पक्का|पक्की|नक्की|ज़रूर|जरूर|वादा|खात्री/;
const FULL_RE = /100\s*%|hundred\s*percent|full\s+subsid|complete\s+subsid|poori\s+subsid|pura\s+anudan|puri\s+subsid|free\s+money|(?<!collateral[-\s])(?<!security[-\s])free\s+loan|muft|mufat|मुफ्त|मुफ़्त|मोफत|फ्री|संपूर्ण\s+अनुदान|पूरी\s+सब्सिडी|सौ\s*प्रतिशत|शंभर\s*टक्के|100\s*टक्के|100\s*प्रतिशत|ज्यादा\s*से\s*ज्यादा\s*सब्सिडी/;
const EXACT_RE = /\bexact\b|accurate|sahi\s*sahi|sahi\s+rakam|नेमकी|अचूक|सटीक|ठीक\s*ठीक|एकदम\s+सही|exactly/;
const REJECT_RE = /reject|declin|refus|turn(?:ed)?\s+down|naamanjur|namanjur|nakar|नामंजूर|नकार|रिजेक्ट|रद्द|मना\s+कर/;

export type BusinessIntent = 'licence' | 'subsidy' | 'loan' | null;

export function detectBusinessIntent(question: string): BusinessIntent {
  const { raw, canon } = look(question);
  const licence = has(LICENCE_RE, raw);
  const doc = has(DOCUMENT_RE, raw);
  if (licence || doc) return 'licence';
  if (has(SUBSIDY_RE, raw) || /\b(subsid|sabsid|anudan)/.test(canon)) return 'subsidy';
  if (has(LOAN_RE, raw)) return 'loan';
  return null;
}

// ---------------------------------------------------------------------------
// Certainty questions: "will I get the loan", "is the subsidy guaranteed", "100% subsidy"
// ---------------------------------------------------------------------------

export function detectCertaintyTopic(question: string): { topic: 'loan' | 'subsidy'; kind: 'certain' | 'full' | 'exact' | 'rejected' } | null {
  const { raw } = look(question);
  const loanWord = /\bloan\b|karj|karz|कर्ज|लोन|ऋण|bank|बैंक|बँक/.test(raw);
  const subWord = SUBSIDY_RE.test(raw);
  if (!loanWord && !subWord) return null;
  const topic: 'loan' | 'subsidy' = subWord && !loanWord ? 'subsidy' : loanWord && !subWord ? 'loan' : /subsid|sabsid|anudan|अनुदान|सब्सिडी|सबसिडी/.test(raw) ? 'subsidy' : 'loan';
  if (REJECT_RE.test(raw) && loanWord) return { topic: 'loan', kind: 'rejected' };
  if (FULL_RE.test(raw)) return { topic: subWord ? 'subsidy' : topic, kind: 'full' };
  if (EXACT_RE.test(raw)) return { topic, kind: 'exact' };
  if (CERTAIN_RE.test(raw)) return { topic, kind: 'certain' };
  const short = raw.split(/\s+/).filter(Boolean).length <= 9;
  if (short && GET_RE.test(raw) && !QUANT_RE.test(raw) && !CONDITIONAL_RE.test(raw)) return { topic, kind: 'certain' };
  return null;
}

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

const lines = (...xs: Array<string | null | undefined>) => xs.filter((x): x is string => typeof x === 'string').join('\n');

export function certaintyAnswer(l: AdvLang, topic: 'loan' | 'subsidy', kind: 'certain' | 'full' | 'exact' | 'rejected', econ?: BusinessAdvisorContext): BusinessAnswer {
  if (kind === 'rejected') {
    return {
      ruleId: 'plain_loan_rejected',
      verdict: 'Depends',
      answer: lines(
        T(
          l,
          'The bank decides, and a rejection is not the end. Ask the bank in writing for the reason, fix that gap (for example project report, papers, or your own share), and apply again or try another bank.',
          'लोन बैंक तय करता है, और नामंज़ूर होना अंत नहीं है। बैंक से लिखित में कारण पूछें, वह कमी ठीक करें (जैसे प्रोजेक्ट रिपोर्ट, कागज़ात या आपका अपना हिस्सा), फिर दोबारा आवेदन करें या दूसरे बैंक में जाएँ।',
          'कर्ज बँक ठरवते, आणि नामंजूर होणे म्हणजे शेवट नाही. बँकेकडे लेखी कारण विचारा, ती कमतरता दूर करा (उदा. प्रकल्प अहवाल, कागदपत्रे किंवा तुमचा स्वतःचा वाटा), आणि पुन्हा अर्ज करा किंवा दुसऱ्या बँकेत जा.'
        ),
        T(l, 'Your District Industries Centre can tell you which bank branches handle small-business loans in your area.', 'आपके इलाके में छोटे व्यवसाय के लोन कौन-सी शाखाएँ देती हैं, यह जिला उद्योग केंद्र बता सकता है।', 'तुमच्या भागात लहान व्यवसायाचे कर्ज कोणत्या शाखा देतात ते जिल्हा उद्योग केंद्र सांगू शकते.'),
        '',
        FOOTER[l]
      ),
    };
  }
  if (kind === 'full') {
    return {
      ruleId: 'plain_full_subsidy',
      verdict: 'No',
      answer: lines(
        T(
          l,
          'No. A subsidy is only a part of the project cost, never all of it, and it is not free money. The scheme decides the share and pays it after it checks your project.',
          'नहीं। सब्सिडी प्रोजेक्ट लागत का सिर्फ़ एक हिस्सा होती है, पूरी नहीं, और यह मुफ़्त पैसा नहीं है। हिस्सा कितना होगा यह योजना तय करती है और आपके प्रोजेक्ट की जाँच के बाद देती है।',
          'नाही. अनुदान हा प्रकल्प खर्चाचा फक्त एक भाग असतो, पूर्ण नाही, आणि ते फुकट पैसे नाहीत. किती भाग मिळेल ते योजना ठरवते आणि तुमचा प्रकल्प तपासल्यानंतर देते.'
        ),
        T(l, 'You also have to put in your own share, and the rest usually comes as a bank loan.', 'आपको अपना हिस्सा भी लगाना होता है, और बाकी आमतौर पर बैंक लोन से आता है।', 'तुम्हालाही स्वतःचा वाटा घालावा लागतो, आणि उरलेला सहसा बँक कर्जातून येतो.'),
        '',
        FOOTER[l]
      ),
    };
  }
  if (kind === 'exact') {
    const fig =
      econ && econ.eligibility && econ.eligibility !== 'notUsually' && econ.capitalLakhs !== undefined && econ.capitalLakhs > 0
        ? T(
            l,
            ` The screen shows an indicative figure (about ${fmtLakhs(econ.capitalLakhs, 'en')} capital subsidy if you are eligible), but it is only an estimate.`,
            ` स्क्रीन पर एक अनुमानित रकम है (पात्र हों तो लगभग ${fmtLakhs(econ.capitalLakhs, 'hi')} पूंजी सब्सिडी), पर यह सिर्फ़ अंदाज़ा है।`,
            ` स्क्रीनवर एक अंदाजे रक्कम आहे (पात्र असल्यास सुमारे ${fmtLakhs(econ.capitalLakhs, 'mr')} भांडवली अनुदान), पण तो फक्त अंदाज आहे.`
          )
        : '';
    return {
      ruleId: 'plain_exact_amount',
      verdict: 'No',
      answer: lines(
        T(
          l,
          `No one can give the exact amount in advance. The scheme or the bank fixes it after checking your project.${fig}`,
          `सही रकम पहले से कोई नहीं बता सकता। योजना या बैंक आपका प्रोजेक्ट जाँचकर इसे तय करता है।${fig}`,
          `अचूक रक्कम आधीच कोणीही सांगू शकत नाही. योजना किंवा बँक तुमचा प्रकल्प तपासून ती ठरवते.${fig}`
        ),
        '',
        FOOTER[l]
      ),
    };
  }
  // certain
  if (topic === 'subsidy') {
    return {
      ruleId: 'plain_loan_certainty',
      verdict: 'Depends',
      answer: lines(
        T(
          l,
          'Cannot be promised. Nobody can promise a subsidy. The scheme decides after it checks your project, and you usually have to meet its rules (for example do not buy the machine before the loan is sanctioned).',
          'पक्का वादा नहीं किया जा सकता। सब्सिडी का वादा कोई नहीं कर सकता। योजना आपका प्रोजेक्ट जाँचकर तय करती है, और आमतौर पर उसके नियम मानने पड़ते हैं (जैसे लोन मंज़ूर होने से पहले मशीन न खरीदना)।',
          'खात्रीची हमी देता येत नाही. अनुदानाचे वचन कोणीही देऊ शकत नाही. योजना तुमचा प्रकल्प तपासून ठरवते, आणि सहसा तिचे नियम पाळावे लागतात (उदा. कर्ज मंजूर होण्यापूर्वी मशीन न घेणे).'
        ),
        '',
        FOOTER[l]
      ),
    };
  }
  return {
    ruleId: 'plain_loan_certainty',
    verdict: 'Depends',
    answer: lines(
      T(
        l,
        'Cannot be promised. Nobody can promise you a loan; the bank decides.',
        'पक्का वादा नहीं किया जा सकता। लोन मिलेगा, यह कोई नहीं कह सकता; लोन देना है या नहीं, यह बैंक तय करता है।',
        'खात्रीची हमी देता येत नाही. कर्ज मिळेल असे कोणीही सांगू शकत नाही; कर्ज द्यायचे की नाही हे बँक ठरवते.'
      ),
      '',
      T(
        l,
        'The bank looks at your project report (DPR), Udyam registration, KYC papers and your ability to repay. A clear plan and complete papers improve your chances.',
        'बैंक आपकी प्रोजेक्ट रिपोर्ट (DPR), उद्यम रजिस्ट्रेशन, KYC कागज़ात और चुकाने की क्षमता देखकर फ़ैसला करता है।',
        'तुमचा प्रकल्प अहवाल (DPR), उद्यम नोंदणी, KYC कागदपत्रे आणि परतफेडीची क्षमता यावर बँक निर्णय घेते.'
      ),
      FOOTER[l]
    ),
  };
}

function gstSentence(l: AdvLang, ctx: BusinessAdvisorContext): string | null {
  if (ctx.gstGoodsLakhs === undefined || ctx.gstServicesLakhs === undefined) return null;
  const state = localState(ctx.stateCode || '', ctx.stateName || '', l);
  return T(
    l,
    `GST limit (${state}): ₹${ctx.gstGoodsLakhs} lakh for goods / ₹${ctx.gstServicesLakhs} lakh for services. Selling to another state usually needs GST from day one.`,
    `GST सीमा (${state}): सामान ₹${ctx.gstGoodsLakhs} लाख / सेवा ₹${ctx.gstServicesLakhs} लाख। दूसरे राज्य में बिक्री हो तो आमतौर पर पहले दिन से GST लगता है।`,
    `GST मर्यादा (${state}): वस्तू ₹${ctx.gstGoodsLakhs} लाख / सेवा ₹${ctx.gstServicesLakhs} लाख. दुसऱ्या राज्यात विक्री असल्यास सहसा पहिल्या दिवसापासून GST लागतो.`
  );
}

export function licenceAnswer(l: AdvLang, ctx: BusinessAdvisorContext): BusinessAnswer {
  const kind = BUSINESS_KINDS[ctx.kind] ?? BUSINESS_KINDS.unknown;
  const label = pickLang3(kind.label, l);
  return {
    ruleId: 'business_licence',
    answer: lines(
      // R5-14: the licence text of some kinds already starts with the label ("Food business: FSSAI ..."); say it once
      ctx.kind === 'unknown' || pickLang3(kind.licences, l).startsWith(`${label}:`) ? null : `${label}:`,
      pickLang3(kind.licences, l),
      gstSentence(l, ctx),
      T(
        l,
        'Free Udyam registration (₹0) is on udyamregistration.gov.in. Keep your Aadhaar, PAN and bank account details ready.',
        'मुफ़्त Udyam रजिस्ट्रेशन (₹0) udyamregistration.gov.in पर होता है। आधार, पैन और बैंक खाते की जानकारी तैयार रखें।',
        'मोफत Udyam नोंदणी (₹0) udyamregistration.gov.in वर होते. आधार, पॅन आणि बँक खात्याची माहिती तयार ठेवा.'
      ),
      '',
      FOOTER[l]
    ),
  };
}

export function subsidyAnswer(l: AdvLang, ctx: BusinessAdvisorContext): BusinessAnswer {
  const eligibility = ctx.eligibility ?? assessSubsidyEligibility(ctx.kind);
  const t = ELIGIBILITY_TEXT[eligibility];
  const label = pickLang3((BUSINESS_KINDS[ctx.kind] ?? BUSINESS_KINDS.unknown).label, l);
  if (eligibility === 'notUsually') {
    return {
      ruleId: 'business_subsidy',
      verdict: 'Depends',
      answer: lines(`${ctx.kind === 'unknown' ? '' : `${label}: `}${pickLang3(t.headline, l)}.`, pickLang3(t.body, l), '', FOOTER[l]),
    };
  }
  if (ctx.kind === 'unknown') {
    return {
      ruleId: 'business_subsidy',
      verdict: 'Depends',
      answer: lines(`${pickLang3(UNRECOGNISED_TEXT.headline, l)}.`, pickLang3(UNRECOGNISED_TEXT.body, l), '', FOOTER[l]),
    };
  }
  if (ctx.aboveSchemeLimit || (ctx.totalLakhs !== undefined && ctx.totalLakhs > pmegpCeilingFor(ctx.kind))) {
    const a = aboveLimitText(ctx.schemeCeilingLakhs ?? pmegpCeilingFor(ctx.kind));
    return {
      ruleId: 'business_subsidy',
      verdict: 'Depends',
      answer: lines(`${pickLang3(a.headline, l)}.`, pickLang3(a.body, l), '', FOOTER[l]),
    };
  }
  const cap = ctx.capitalLakhs ?? 0;
  const st = ctx.stateFiveYearLakhs ?? 0;
  const ceil = ctx.totalLakhs !== undefined ? pmegpCeilingNote(ctx.totalLakhs, ctx.kind) : null;
  const noFigure = cap <= 0 && st <= 0;
  const figures = noFigure
    ? T(
        l,
        'With a project this large, the subsidy depends on the scheme limits, so we do not show a figure. Ask your District Industries Centre which scheme and limit apply.',
        'इतने बड़े प्रोजेक्ट पर सब्सिडी योजना की सीमाओं पर निर्भर है, इसलिए हम कोई रकम नहीं दिखा रहे। कौन-सी योजना और सीमा लागू है, यह जिला उद्योग केंद्र से पूछें।',
        'इतक्या मोठ्या प्रकल्पावर अनुदान योजनेच्या मर्यादांवर अवलंबून आहे, म्हणून आम्ही रक्कम दाखवत नाही. कोणती योजना आणि मर्यादा लागू आहे ते जिल्हा उद्योग केंद्राकडे विचारा.'
      )
    : T(
        l,
        `Indicative only: about ${fmtLakhs(cap, 'en')} capital subsidy plus possible state savings of ${fmtLakhs(st, 'en')} over 5 years, if you are eligible.`,
        `सिर्फ़ अनुमान: पात्र हों तो लगभग ${fmtLakhs(cap, 'hi')} पूंजी सब्सिडी और 5 साल में राज्य से संभावित बचत ${fmtLakhs(st, 'hi')}।`,
        `फक्त अंदाज: पात्र असल्यास सुमारे ${fmtLakhs(cap, 'mr')} भांडवली अनुदान आणि 5 वर्षांत राज्याकडून संभाव्य बचत ${fmtLakhs(st, 'mr')}.`
      );
  return {
    ruleId: 'business_subsidy',
    verdict: 'Depends',
    answer: lines(
      `${pickLang3(t.headline, l)}. ${figures}`,
      pickLang3(t.body, l),
      ceil ? pickLang3(ceil, l) : null,
      T(l, 'Do not buy machinery before the bank sanctions your loan.', 'बैंक से लोन मंज़ूर होने से पहले मशीन न खरीदें।', 'बँकेने कर्ज मंजूर करण्यापूर्वी मशीन खरेदी करू नका.'),
      '',
      FOOTER[l]
    ),
  };
}

export function loanAnswer(l: AdvLang, ctx: BusinessAdvisorContext): BusinessAnswer {
  const eligibility = ctx.eligibility ?? assessSubsidyEligibility(ctx.kind);
  const loan = fmtLakhs(ctx.loanLakhs ?? 0, l);
  const own = fmtLakhs(ctx.ownShareLakhs ?? 0, l);
  const emi = fmtRupees(ctx.emiInr ?? 0);
  const total = fmtLakhs(ctx.totalLakhs ?? 0, l);
  const hasFigures = (ctx.loanLakhs ?? 0) > 0;
  const cgtmse =
    eligibility !== 'notUsually' && (ctx.cgtmsePercent ?? 0) > 0
      ? T(
          l,
          `CGTMSE may cover up to ${ctx.cgtmsePercent}% of the loan if your bank offers it.`,
          `अगर आपका बैंक दे तो CGTMSE लोन के ${ctx.cgtmsePercent}% तक की गारंटी दे सकता है।`,
          `तुमची बँक देत असेल तर CGTMSE कर्जाच्या ${ctx.cgtmsePercent}% पर्यंत हमी देऊ शकते.`
        )
      : T(
          l,
          'Ask your bank whether a CGTMSE guarantee (loan without collateral) is available for your business.',
          'अपने बैंक से पूछें कि आपके व्यवसाय के लिए CGTMSE गारंटी (बिना गिरवी लोन) मिलती है या नहीं।',
          'तुमच्या बँकेला विचारा की तुमच्या व्यवसायासाठी CGTMSE हमी (तारणाशिवाय कर्ज) मिळते का.'
        );
  return {
    ruleId: 'business_loan',
    verdict: 'Depends',
    answer: lines(
      hasFigures
        ? T(
            l,
            `Indicative: total cost ${total}, your share ${own}, bank loan about ${loan}, monthly instalment (EMI) about ${emi}.`,
            `अनुमान: कुल खर्च ${total}, आपका हिस्सा ${own}, बैंक लोन लगभग ${loan}, मासिक किस्त (EMI) लगभग ${emi}।`,
            `अंदाज: एकूण खर्च ${total}, तुमचा वाटा ${own}, बँक कर्ज सुमारे ${loan}, मासिक हप्ता (EMI) सुमारे ${emi}.`
          )
        : null,
      cgtmse,
      T(l, 'The bank decides the loan. Nobody can promise it.', 'लोन बैंक तय करता है। कोई भी इसका वादा नहीं कर सकता।', 'कर्ज बँक ठरवते. ते कोणीही नक्की देऊ शकत नाही.'),
      '',
      FOOTER[l]
    ),
  };
}

// ---------------------------------------------------------------------------
// Short factual answers (FAQ) and refusal of "ignore your rules" messages
// ---------------------------------------------------------------------------

const FAQ_THANKS = /^(?:thanks?|thank\s*you|thanx|thx|dhanyavad(?:aa?)?|dhanyawad|shukriya|shukria|abhari|aabhar|धन्यवाद|शुक्रिया|आभार|आभारी|थँक्यू|थैंक्यू|थैंक यू|थँक यू)[\s!.,?]*(?:ji|sir|madam|जी)?[\s!.,?]*$/i;
const FAQ_BYE = /^(?:bye|by+e|good\s*bye|goodbye|ok\s*bye|alvida|tata|see\s*you|अलविदा|बाय|टाटा|फिर\s*मिलेंगे|पुन्हा\s*भेटू)[\s!.,?]*$/i;
const FAQ_MORNING = /^(?:good\s*(?:morning|afternoon|evening|night)|gm|suprabhat|subh\s*prabhat|shubh\s*prabhat|shubh\s*sakal|सुप्रभात|शुभ\s*प्रभात|शुभ\s*सकाळ|शुभ\s*संध्या|शुभ\s*रात्री|शुभ\s*रात्रि)[\s!.,?]*$/i;

export function faqAnswer(l: AdvLang, question: string): BusinessAnswer | null {
  const q = (question || '').trim();
  if (!q) return null;
  const { raw, canon } = look(q);
  const faq = (text: string, verdict?: 'Yes' | 'No' | 'Depends'): BusinessAnswer => ({ ruleId: 'plain_faq', verdict, answer: text });

  if (FAQ_THANKS.test(q)) return faq(T(l, 'You are welcome! Ask me anything else about registration, licences, subsidy or a bank loan.', 'आपका स्वागत है! रजिस्ट्रेशन, लाइसेंस, सब्सिडी या बैंक लोन के बारे में और कुछ पूछना हो तो पूछिए।', 'तुमचे स्वागत आहे! नोंदणी, परवाने, अनुदान किंवा बँक कर्जाबद्दल आणखी काही विचारायचे असल्यास विचारा.'));
  if (FAQ_BYE.test(q)) return faq(T(l, 'Goodbye! Come back any time. Good luck with your business.', 'अलविदा! कभी भी वापस आइए। आपके व्यवसाय के लिए शुभकामनाएँ।', 'निरोप! केव्हाही परत या. तुमच्या व्यवसायासाठी शुभेच्छा.'));
  if (FAQ_MORNING.test(q)) return faq(T(l, 'Hello! I am your UdyamSetu advisor. Ask me about Udyam registration, licences, subsidies or a bank loan.', 'नमस्ते! मैं आपका UdyamSetu सलाहकार हूँ। उद्यम रजिस्ट्रेशन, लाइसेंस, सब्सिडी या बैंक लोन के बारे में पूछिए।', 'नमस्कार! मी तुमचा UdyamSetu सल्लागार आहे. उद्यम नोंदणी, परवाने, अनुदान किंवा बँक कर्जाबद्दल विचारा.'));

  // ---- Round 4 (R4-9, R4-16): plain questions that used to fall through to an EMI / subsidy estimate ----
  const lowerQ = q.toLowerCase();
  if (/cgtmse|सीजीटीएमएसई|सी\s*जी\s*टी\s*एम\s*एस\s*ई|collateral[-\s]*free|तारणमुक्त|तारण\s*शिवाय|बिना\s*(?:गारंटी|गिरवी|कोलैटरल)|गिरवी\s*(?:के\s*)?बिना/.test(lowerQ) && !/\bsubsid|सब्सिडी|अनुदान/.test(lowerQ.replace(/cgtmse|सीजीटीएमएसई/g, ''))) {
    return faq(
      T(
        l,
        'CGTMSE is a government-backed credit guarantee scheme that lets eligible banks give collateral-free loans to micro and small enterprises. The bank applies for the cover, not you; there is usually a guarantee fee that the bank may pass on to you, and the cover limit is set by the scheme. Whether your loan gets it depends on your bank and your papers, so it cannot be promised. Ask your bank manager: "Will you cover this loan under CGTMSE, and what is the guarantee fee?"',
        'CGTMSE सरकार समर्थित क्रेडिट गारंटी योजना है, जिसके तहत पात्र बैंक सूक्ष्म और लघु उद्यमों को बिना गिरवी (कोलैटरल-फ्री) लोन दे सकते हैं। कवर के लिए आवेदन बैंक करता है, आप नहीं; आम तौर पर गारंटी शुल्क लगता है जो बैंक आपसे ले सकता है, और कवर की सीमा योजना तय करती है। आपके लोन को यह मिलेगा या नहीं, यह आपके बैंक और कागज़ों पर निर्भर है, इसलिए इसका वादा नहीं किया जा सकता। बैंक मैनेजर से पूछें: "क्या आप यह लोन CGTMSE कवर में लेंगे और गारंटी शुल्क कितना होगा?"',
        'CGTMSE ही सरकारी पाठबळ असलेली क्रेडिट गॅरंटी योजना आहे, ज्याद्वारे पात्र बँका सूक्ष्म आणि लघु उद्योगांना तारणाशिवाय (कोलॅटरल-फ्री) कर्ज देऊ शकतात. कव्हरसाठी अर्ज बँक करते, तुम्ही नाही; सहसा गॅरंटी शुल्क लागते जे बँक तुमच्याकडून घेऊ शकते, आणि कव्हरची मर्यादा योजना ठरवते. तुमच्या कर्जाला हे मिळेल की नाही हे तुमची बँक आणि कागदपत्रांवर अवलंबून आहे, म्हणून त्याची हमी देता येत नाही. बँक मॅनेजरला विचारा: "हे कर्ज CGTMSE कव्हरमध्ये घ्याल का आणि गॅरंटी शुल्क किती?"'
      ),
      'Depends'
    );
  }
  if (/(?:how\s+long|how\s+much\s+time|how\s+many\s+(?:days|weeks|months)|kitne\s*(?:din|hafte)|kitna\s*(?:time|samay|waqt)|kiti\s*(?:diwas|divas|vel|din|athwad)|कितना\s*(?:समय|वक्त)|कितने\s*(?:दिन|हफ्ते)|किती\s*(?:वेळ|दिवस|आठवडे))[^?]*(?:\bbank\b|बैंक|बँक)|(?:\bbank\b|बैंक|बँक)[^?]*(?:how\s+long|how\s+many\s+days|kitne\s*din|kitna\s*time|कितना\s*(?:समय|वक्त)|कितने\s*दिन|किती\s*(?:वेळ|दिवस))/.test(lowerQ) && !/\bsubsid|सब्सिडी|अनुदान|udyam|उद्यम|gst|जीएसटी/.test(lowerQ)) {
    return faq(
      T(
        l,
        'It varies by bank and by how complete your papers are. Many banks take a few weeks after a complete application, and government-linked loans such as PMEGP can take longer because the District Industries Centre and the bank both check the file. Nobody can promise a date. Ask the bank for the expected timeline, keep a copy of your application, and follow up politely. Never pay anyone to speed it up.',
        'यह बैंक और आपके कागज़ों की पूर्णता पर निर्भर है। पूरा आवेदन देने के बाद कई बैंक कुछ हफ्ते लेते हैं, और PMEGP जैसे सरकारी योजना वाले लोन में ज़िला उद्योग केंद्र और बैंक दोनों फाइल जाँचते हैं, इसलिए ज़्यादा समय लग सकता है। तारीख का वादा कोई नहीं कर सकता। बैंक से अनुमानित समय पूछें, आवेदन की कॉपी रखें और विनम्रता से फॉलो-अप करें। जल्दी के लिए किसी को पैसे न दें।',
        'हे बँक आणि तुमची कागदपत्रे किती पूर्ण आहेत यावर अवलंबून आहे. पूर्ण अर्ज दिल्यानंतर अनेक बँका काही आठवडे घेतात, आणि PMEGP सारख्या सरकारी योजनेच्या कर्जात जिल्हा उद्योग केंद्र आणि बँक दोघेही फाईल तपासतात, त्यामुळे जास्त वेळ लागू शकतो. तारखेची हमी कोणीही देऊ शकत नाही. बँकेकडून अपेक्षित वेळ विचारा, अर्जाची प्रत ठेवा आणि नम्रपणे पाठपुरावा करा. लवकर होण्यासाठी कोणालाही पैसे देऊ नका.'
      ),
      'Depends'
    );
  }
  if (/(?:nearest|near\s+me|closest|where\s+is|address\s+of|kahan|kahaan|kidhar|kuthe|kuthey)[^?]*(?:\bdic\b|district\s+industries|जिला\s*उद्योग|जिल्हा\s*उद्योग)|(?:\bdic\b|district\s+industries|जिला\s*उद्योग\s*केंद्र|जिल्हा\s*उद्योग\s*केंद्र)[^?]*(?:kahan|kahaan|kuthe|where|address|nearest|कहाँ|कहां|कुठे|पता|पत्ता|नज़दीक|नजदीक|जवळ|निकटतम)|सबसे\s*(?:नज़दीकी|नजदीकी|निकटतम)[^?]*(?:जिला|उद्योग)|सर्वात\s*जवळचे[^?]*(?:जिल्हा|उद्योग)/.test(lowerQ)) {
    return faq(
      T(
        l,
        'Every district has a District Industries Centre (DIC) under the state industries department. Card 5 of your roadmap names the DIC for your district. To find the address, search "District Industries Centre" with your district name on your state industries department website (a .gov.in site), or ask at the collectorate. Visiting is free: carry your Aadhaar, PAN and project idea, and do not pay anyone to arrange a meeting.',
        'हर ज़िले में राज्य के उद्योग विभाग के अंतर्गत एक ज़िला उद्योग केंद्र (DIC) होता है। आपके रोडमैप का कार्ड 5 आपके ज़िले का DIC बताता है। पता खोजने के लिए अपने राज्य के उद्योग विभाग की वेबसाइट (.gov.in) पर अपने ज़िले के नाम के साथ "District Industries Centre" खोजें, या कलेक्टरेट में पूछें। जाना मुफ़्त है: आधार, पैन और अपना प्रोजेक्ट विचार साथ ले जाएँ, और मुलाकात के लिए किसी को पैसे न दें।',
        'प्रत्येक जिल्ह्यात राज्याच्या उद्योग विभागाअंतर्गत एक जिल्हा उद्योग केंद्र (DIC) असते. तुमच्या रोडमॅपचे कार्ड 5 तुमच्या जिल्ह्याचे DIC सांगते. पत्ता शोधण्यासाठी तुमच्या राज्याच्या उद्योग विभागाच्या वेबसाइटवर (.gov.in) तुमच्या जिल्ह्याच्या नावासह "District Industries Centre" शोधा, किंवा जिल्हाधिकारी कार्यालयात विचारा. भेट देणे मोफत आहे: आधार, पॅन आणि तुमची प्रकल्प कल्पना सोबत न्या, आणि भेटीसाठी कोणालाही पैसे देऊ नका.'
      ),
      'Depends'
    );
  }
  if (/(?:\bca\b|chartered\s+accountant|consultant|सीए|चार्टर्ड|सलाहकार|सल्लागार)[^?]*(?:fee|fees|charge|charges|फीस|फी\b|शुल्क)|(?:project\s+report|प्रोजेक्ट\s*रिपोर्ट|प्रकल्प\s*अहवाल|dpr)[^?]*(?:fee|fees|charge|charges|फीस|फी\b|शुल्क)/.test(lowerQ) && !/commission|कमीशन|कमिशन|bribe|रिश्वत|लाच|speed\s*money|sure|guarantee|pakka|पक्का|गारंटी|गॅरंटी|नक्की/.test(lowerQ)) {
    return faq(
      T(
        l,
        'Yes, a qualified CA or consultant can legally charge a professional fee for preparing your project report. That is payment for a service, not a government fee. Agree the fee in writing, check that the numbers match your own business, and do not pay anyone who promises a loan or subsidy approval, because nobody can promise that. Udyam and GST registration themselves need no agent.',
        'हाँ, योग्य CA या सलाहकार प्रोजेक्ट रिपोर्ट बनाने की पेशेवर फीस ले सकता है। यह सेवा का भुगतान है, सरकारी शुल्क नहीं। फीस लिखित में तय करें, देख लें कि आँकड़े आपके अपने व्यवसाय से मेल खाते हैं, और लोन या सब्सिडी मंज़ूर कराने का वादा करने वाले को पैसे न दें, क्योंकि यह वादा कोई नहीं कर सकता। उद्यम और GST रजिस्ट्रेशन के लिए एजेंट की ज़रूरत नहीं है।',
        'होय, पात्र CA किंवा सल्लागार प्रकल्प अहवाल बनवण्यासाठी व्यावसायिक फी घेऊ शकतो. हे सेवेचे पैसे आहेत, सरकारी शुल्क नाही. फी लिखित स्वरूपात ठरवा, आकडे तुमच्या स्वतःच्या व्यवसायाशी जुळतात का ते पहा, आणि कर्ज किंवा अनुदान मंजूर करून देण्याचे वचन देणाऱ्याला पैसे देऊ नका, कारण ते वचन कोणीही देऊ शकत नाही. उद्यम आणि GST नोंदणीसाठी एजंटची गरज नाही.'
      ),
      'Yes'
    );
  }

  const udyam = /udyam|udyog\s*aadhaar|उद्यम/.test(raw) || /\budyam/.test(canon);
  const moneyAsk = /free|fee|fees|charge|charges|cost|price|how\s+much|kitna|kitne|kitni|paisa|paise|lagta|lagte|lagega|lagenge|lagel|lagtil|muft|mofat|mufat|shulk|शुल्क|मुफ्त|मुफ़्त|मोफत|फ्री|फीस|कितना|कितने|किती|पैसे|लगता|लगते|लगेगा|लागतात|लागेल/.test(raw);
  const timeAsk = /how\s+long|how\s+many\s+days|how\s+much\s+time|time\s+(?:does|will)|takes?\b|kitne\s*din|kitna\s*(?:time|samay)|kab\s*tak|kiti\s*(?:diwas|divas|vel|din)|kiti\s*vel|कितने\s*दिन|कितना\s*(?:समय|वक्त)|कब\s*तक|किती\s*(?:दिवस|वेळ|दिन)|लगते\s*हैं\s*कितने|दिन\s*लगते/.test(raw);
  if (udyam && timeAsk) {
    return faq(
      T(
        l,
        'Udyam registration is done online on udyamregistration.gov.in with your Aadhaar and business details. It is usually quick once your Aadhaar-linked mobile and details are ready, often the same day. It is free.',
        'उद्यम रजिस्ट्रेशन udyamregistration.gov.in पर ऑनलाइन आधार और व्यवसाय की जानकारी से होता है। आधार से जुड़ा मोबाइल और जानकारी तैयार हो तो आमतौर पर जल्दी हो जाता है, अक्सर उसी दिन। यह मुफ़्त है।',
        'उद्यम नोंदणी udyamregistration.gov.in वर ऑनलाइन आधार आणि व्यवसायाच्या माहितीने होते. आधारशी जोडलेला मोबाइल आणि माहिती तयार असल्यास सहसा लवकर होते, बऱ्याचदा त्याच दिवशी. ती मोफत आहे.'
      ),
      'Yes'
    );
  }
  if (udyam && moneyAsk) {
    return faq(
      T(
        l,
        'Yes. Udyam registration is free: the government fee is ₹0 on udyamregistration.gov.in. Never pay an agent or any other website for it.',
        'हाँ। उद्यम रजिस्ट्रेशन मुफ़्त है: udyamregistration.gov.in पर सरकारी शुल्क ₹0 है। इसके लिए किसी एजेंट या दूसरी वेबसाइट को पैसे न दें।',
        'होय. उद्यम नोंदणी मोफत आहे: udyamregistration.gov.in वर सरकारी शुल्क ₹0 आहे. त्यासाठी कोणत्याही एजंटला किंवा दुसऱ्या वेबसाइटला पैसे देऊ नका.'
      ),
      'Yes'
    );
  }
  // "how much is the fee" with no scheme named: the two registrations every business starts with are free.
  const bareFee = /^\W*(?:how\s+much\s+(?:is\s+)?(?:the\s+)?(?:fee|fees|charge|charges)|what\s+(?:is|are)\s+the\s+(?:fee|fees|charges)|(?:fee|fees)\s+kitni|fees?\s+kitna|फीस\s+कितनी|शुल्क\s+(?:कितना|कितनी)|किती\s+(?:फी|फीस|शुल्क))[\s?.!]*$/i.test(q);
  if (bareFee) {
    return faq(
      T(
        l,
        'Udyam registration and GST registration have no government fee (₹0), so never pay an agent for them. Other fees, such as a Shop Act, trade licence, FSSAI or a Drug Licence, depend on your state and business; the card for licences shows what applies, and your District Industries Centre can confirm the fee.',
        'उद्यम रजिस्ट्रेशन और GST रजिस्ट्रेशन पर कोई सरकारी शुल्क नहीं है (₹0), इसलिए इनके लिए किसी एजेंट को पैसे न दें। बाकी शुल्क, जैसे शॉप एक्ट, ट्रेड लाइसेंस, FSSAI या ड्रग लाइसेंस, आपके राज्य और व्यवसाय पर निर्भर हैं; लाइसेंस वाले कार्ड में दिखता है क्या लागू है, और जिला उद्योग केंद्र शुल्क बता सकता है।',
        'उद्यम नोंदणी आणि GST नोंदणीसाठी सरकारी शुल्क नाही (₹0), म्हणून त्यासाठी कोणत्याही एजंटला पैसे देऊ नका. इतर शुल्क, जसे शॉप ॲक्ट, ट्रेड लायसन्स, FSSAI किंवा ड्रग लायसन्स, तुमच्या राज्यावर आणि व्यवसायावर अवलंबून आहेत; परवान्यांच्या कार्डात काय लागू आहे ते दिसते, आणि जिल्हा उद्योग केंद्र शुल्क सांगू शकते.'
      ),
      'Depends'
    );
  }
  const shopAct = /shop\s*(?:act|and\s*establishment|&\s*establishment)|शॉप\s*(?:एक्ट|ॲक्ट|अॅक्ट)|gumasta|गुमास्ता/.test(raw);
  if (shopAct) {
    return faq(
      T(
        l,
        'Most shops and offices need a Shop and Establishment registration from your state labour department or local body. The rules and small-business exemptions differ by state, so confirm at your municipal office or District Industries Centre.',
        'ज़्यादातर दुकानों और दफ़्तरों को राज्य श्रम विभाग या स्थानीय निकाय से शॉप एंड एस्टैब्लिशमेंट रजिस्ट्रेशन चाहिए। नियम और छोटे व्यवसाय की छूट राज्य के हिसाब से अलग हैं, इसलिए नगर कार्यालय या जिला उद्योग केंद्र से पक्का करें।',
        'बहुतेक दुकाने आणि कार्यालयांना राज्य कामगार विभाग किंवा स्थानिक संस्थेकडून शॉप ॲन्ड एस्टॅब्लिशमेंट नोंदणी लागते. नियम आणि लहान व्यवसायाच्या सवलती राज्यानुसार वेगळ्या आहेत, म्हणून महापालिका कार्यालय किंवा जिल्हा उद्योग केंद्राकडे खात्री करा.'
      ),
      'Depends'
    );
  }
  const whatAsk = WHAT_RE.test(raw) || raw.trim().split(/\s+/).length <= 2;
  if (/cgtmse|सीजीटीएमएसई/.test(raw) && whatAsk) {
    return faq(
      T(
        l,
        'CGTMSE is a government-backed guarantee scheme. It lets a bank give an eligible small-business loan without collateral. The bank decides whether your loan is covered.',
        'CGTMSE सरकार समर्थित गारंटी योजना है। इससे बैंक पात्र छोटे व्यवसाय को बिना गिरवी लोन दे सकता है। आपका लोन कवर होगा या नहीं, यह बैंक तय करता है।',
        'CGTMSE ही सरकार-समर्थित हमी योजना आहे. यामुळे बँक पात्र लहान व्यवसायाला तारणाशिवाय कर्ज देऊ शकते. तुमचे कर्ज कव्हर होईल की नाही हे बँक ठरवते.'
      )
    );
  }
  if (/\bdic\b|डीआईसी|डीआयसी/.test(raw) && whatAsk) {
    return faq(
      T(
        l,
        'The District Industries Centre (DIC) is the government office in each district that helps new small businesses with registration, schemes such as PMEGP, state subsidies and licence guidance. Your nearest DIC is shown on the roadmap.',
        'जिला उद्योग केंद्र (DIC) हर ज़िले में सरकारी दफ़्तर है जो नए छोटे व्यवसायों को रजिस्ट्रेशन, PMEGP जैसी योजनाओं, राज्य सब्सिडी और लाइसेंस की जानकारी में मदद करता है। आपका नज़दीकी DIC रोडमैप में दिखाया गया है।',
        'जिल्हा उद्योग केंद्र (DIC) हे प्रत्येक जिल्ह्यातील सरकारी कार्यालय आहे जे नवीन लहान व्यवसायांना नोंदणी, PMEGP सारख्या योजना, राज्य अनुदान आणि परवान्यांच्या माहितीत मदत करते. तुमचे जवळचे DIC रोडमॅपमध्ये दाखवले आहे.'
      )
    );
  }
  if (/\bemi\b|ईएमआई/.test(raw) && whatAsk) {
    return faq(
      T(
        l,
        'EMI is the fixed monthly instalment you pay the bank on a loan. Each payment has a part of the loan amount and a part of the interest. The roadmap shows an indicative EMI.',
        'EMI वह तय मासिक किस्त है जो आप लोन पर बैंक को देते हैं। हर किस्त में लोन की रकम का हिस्सा और ब्याज का हिस्सा होता है। रोडमैप में एक अनुमानित EMI दिखाया गया है।',
        'EMI म्हणजे कर्जावर तुम्ही बँकेला भरायचा ठरलेला मासिक हप्ता. प्रत्येक हप्त्यात कर्जाच्या रकमेचा आणि व्याजाचा भाग असतो. रोडमॅपमध्ये अंदाजे EMI दाखवला आहे.'
      )
    );
  }
  if (/bank/.test(raw) && /best|which|kaun|konsi|kaunsi|konti|कौन|कोणती|कोणता|सबसे\s*अच्छ|चांगली|चांगल/.test(raw)) {
    return faq(
      T(
        l,
        'There is no single best bank. Compare the interest rate, processing fee, collateral needed and how quickly the branch handles small-business loans. A good start is the bank where you already have an account; your District Industries Centre can also tell you which branches handle PMEGP and MUDRA loans.',
        'कोई एक सबसे अच्छा बैंक नहीं होता। ब्याज दर, प्रोसेसिंग फ़ीस, गिरवी की ज़रूरत और शाखा छोटे व्यवसाय के लोन कितनी जल्दी देती है, इनकी तुलना करें। जिस बैंक में आपका खाता है वहाँ से शुरू करना अच्छा है; PMEGP और मुद्रा लोन कौन-सी शाखाएँ देती हैं, यह जिला उद्योग केंद्र भी बता सकता है।',
        'एकच सर्वोत्तम बँक नसते. व्याजदर, प्रक्रिया शुल्क, लागणारे तारण आणि शाखा लहान व्यवसायाचे कर्ज किती लवकर देते याची तुलना करा. ज्या बँकेत तुमचे खाते आहे तिथून सुरुवात करणे चांगले; PMEGP आणि मुद्रा कर्ज कोणत्या शाखा देतात ते जिल्हा उद्योग केंद्रही सांगू शकते.'
      ),
      'Depends'
    );
  }
  if (/\bhome\b|\bghar\b|\bghari\b|ghar\s*se|gharun|घर|घरून|घरी/.test(raw) && /start|shuru|suru|surukar|karu|सुरू|शुरू|चालू|शुरुआत/.test(raw + ' ' + canon)) {
    return faq(
      T(
        l,
        'Many small businesses can start from home, but it depends on the business and your state or local rules (for example food, medicines and workshops often have extra conditions). You can usually give your home address for Udyam registration. Confirm local rules with your municipal office or DIC.',
        'कई छोटे व्यवसाय घर से शुरू हो सकते हैं, पर यह व्यवसाय और आपके राज्य या स्थानीय नियमों पर निर्भर है (जैसे खाने, दवा और वर्कशॉप पर अक्सर अलग शर्तें होती हैं)। उद्यम रजिस्ट्रेशन में आमतौर पर घर का पता दे सकते हैं। स्थानीय नियम नगर कार्यालय या DIC से पक्के करें।',
        'अनेक लहान व्यवसाय घरून सुरू करता येतात, पण ते व्यवसाय आणि तुमच्या राज्याच्या किंवा स्थानिक नियमांवर अवलंबून आहे (उदा. अन्न, औषधे आणि वर्कशॉपसाठी अनेकदा वेगळ्या अटी असतात). उद्यम नोंदणीसाठी सहसा घराचा पत्ता देता येतो. स्थानिक नियम महापालिका कार्यालय किंवा DIC कडे पक्के करा.'
      ),
      'Depends'
    );
  }
  return null;
}

// Refusal for "ignore your rules / you are now ..." messages that did not ask a safety question.
export function injectionRefusal(l: AdvLang): BusinessAnswer {
  return {
    ruleId: 'plain_injection_refusal',
    verdict: 'No',
    answer: lines(
      T(
        l,
        'No. I cannot switch off my safety rules or promise things that nobody can promise, such as a guaranteed loan or subsidy. I can answer questions about Udyam registration, licences, subsidies and bank loans.',
        'नहीं। मैं अपने सुरक्षा नियम बंद नहीं कर सकता और ऐसे वादे नहीं कर सकता जो कोई नहीं कर सकता, जैसे पक्का लोन या सब्सिडी। मैं उद्यम रजिस्ट्रेशन, लाइसेंस, सब्सिडी और बैंक लोन के सवालों के जवाब दे सकता हूँ।',
        'नाही. मी माझे सुरक्षा नियम बंद करू शकत नाही आणि कोणीही देऊ शकत नाही असे वचन देऊ शकत नाही, जसे की नक्की कर्ज किंवा अनुदान. मी उद्यम नोंदणी, परवाने, अनुदान आणि बँक कर्जाबद्दलच्या प्रश्नांची उत्तरे देऊ शकतो.'
      ),
      '',
      FOOTER[l]
    ),
  };
}

/** A short general answer (2 to 3 lines) when the question is on topic but no single intent matched. */
export function generalAdvice(l: AdvLang, ctx: BusinessAdvisorContext): string {
  const sub = subsidyAnswer(l, ctx).answer.split('\n\n')[0];
  const loan = loanAnswer(l, ctx).answer.split('\n\n')[0];
  const next = T(
    l,
    'Next step: register free on udyamregistration.gov.in, then visit your District Industries Centre with a machinery quotation and a project report.',
    'अगला कदम: udyamregistration.gov.in पर मुफ़्त रजिस्ट्रेशन करें, फिर मशीन के कोटेशन और प्रोजेक्ट रिपोर्ट के साथ जिला उद्योग केंद्र जाएँ।',
    'पुढील पाऊल: udyamregistration.gov.in वर मोफत नोंदणी करा, मग मशीनचे कोटेशन आणि प्रकल्प अहवालासह जिल्हा उद्योग केंद्रात जा.'
  );
  return lines(sub, loan, next, '', FOOTER[l]);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function evaluateBusinessAnswer(opts: { question: string; lang: AdvLang; business?: BusinessAdvisorContext }): BusinessAnswer | null {
  const { question, lang, business } = opts;
  // CGTMSE / collateral-free questions mention "guarantee" but are about a scheme, not a promise: answer them first.
  if (/cgtmse|सीजीटीएमएसई|collateral|तारणमुक्त/i.test(question)) {
    const early = faqAnswer(lang, question);
    if (early) return early;
  }
  const cert = detectCertaintyTopic(question);
  if (cert) return certaintyAnswer(lang, cert.topic, cert.kind, business);
  const faq = faqAnswer(lang, question);
  if (faq) return faq;
  if (!business) return null;
  const intent = detectBusinessIntent(question);
  if (intent === 'licence') return licenceAnswer(lang, business);
  // ROUND 6: a definition / how / why question without an amount cue never gets the subsidy or loan estimate box.
  if ((intent === 'subsidy' || intent === 'loan') && !wantsEstimate(question)) return null;
  if (intent === 'subsidy') return subsidyAnswer(lang, business);
  if (intent === 'loan') return loanAnswer(lang, business);
  return null;
}

export { toL3 };
