/**
 * Round 5: an independent, spelling-tolerant read of "what is this question about", used (a) to ADD recall to the
 * Round 4 risk detector and (b) by the final output guard. It does not look at the answer text to decide the topic and it
 * does not share word lists with advisorRisk.ts, so a spelling the old lists missed (अॅडव्हान्स, advaance, ...) cannot
 * slip past both. All patterns are written in natural spellings and folded by frx(); the question is folded by foldIndic().
 */
import { foldIndic, frx } from './indicFold';
import { normalizeIndicDigits } from './voiceProfileParser';

// ---- what is being bought: machine, equipment, press, mill, vehicle, stock --------------------------------------
const EQUIP = frx(
  /machin|mashin|mesin|मशीन|मशिन|यंत्र|उपकरण|equipment|\bpress\b|प्रेस|\bmill\b|चक्की|गिरणी|\boven\b|ओव्हन|ओवन|freezer|फ्रीजर|फ्रिज|fridge|refrigerator|cooler|chiller|चिलर|\bcnc\b|सीएनसी|lathe|लेथ|grinder|ग्राइंडर|mixer|मिक्सर|compressor|generator|जनरेटर|boiler|\bloom\b|करघा|हातमाग|sewing|सिलाई|शिलाई|vehicle|वाहन|rickshaw|रिक्शा|रिक्षा|\bauto\b|ऑटो|tempo|टेम्पो|टेंपो|truck|ट्रक|tractor|ट्रैक्टर|ट्रॅक्टर|scooter|स्कूटर|\bbike\b|बाइक|बाईक|\bcar\b|\bvan\b|वैन|व्हॅन|gaadi|gadi|गाड़ी|गाडी|laptop|computer|कंप्यूटर|संगणक|printer|प्रिंटर|packaging|packing|पैकिंग|पॅकिंग|पैकेजिंग|tandoor|तंदूर|kolhu|घाणी|\bpump|पंप|\bmotor|मोटर|dealer|डीलर|showroom|शोरूम|supplier|सप्लायर|vendor|\bline\s+(?:for|of)|assembly/,
);
/** stock and shop fittings: a pre-sanction purchase deserves a caution, but it is not a capital-subsidy machine */
const STOCK = frx(/\bstock\b|स्टॉक|raw\s*material|कच्चा\s*माल|कच्चे\s*माल|inventory|\brack|रॅक|रैक|furniture|फर्नीचर|फर्निचर|showcase|shelves|ingredients?|माल\b/);
/** shop-works (contractor, fitting, renovation): treated like equipment for the "start before the loan" question */
const WORKS = frx(/contractor|ठेकेदार|कंत्राटदार|renovat|नवीनीकरण|नूतनीकरण|दुरुस्ती|मरम्मत|fit[- ]?out|fitting|interior|इंटीरियर|इंटिरियर|इंटेरियर|सजावट|पेंटिंग|painting|flooring|फ्लोरिंग|shed\b|शेड|construction|निर्माण|बांधकाम|civil\s+work|shop\s+work/);

// ---- advance / paid / bought / booked / ordered / imported -------------------------------------------------------
const ADV_STRONG = frx(
  /advance|अॅडव्हान्स|एडवांस|आगाऊ|अग्रिम|\btoken\b|टोकन|booking|बुकिंग|\bbook(?:ed)?\b|बुक\s*(?:कर|केल|कि)|\bbought\b|\bpaid\b|\bordered\b|\bimport(?:ed)?\b|आयात|पैस[ेा]\s*(?:दे|दि|भर|चुका)|पैशे\s*(?:दि|भर)|रक्कम\s*(?:दिल|भरल|दिल)|भुगतान\s*(?:कर|हो)|पेमेंट\s*(?:कर|केल|हो)|दिला\s*आहे|दिले\s*आहेत|दिले\s*आहे|दिली\s*आहे|दिया\s*है|दिए\s*हैं|दे\s*दिया|दे\s*दिए|दे\s*दी|भर\s*दिया|भरले|भरला|खरीद\s*ली|खरीद\s*लिया|खरीदा|खरेदी\s*केल|घेतल|ले\s*ली\b|ले\s*लिया|ले\s*लिय|मंगवा\s*लिया|मंगवाया|मागवल|मंगा\s*लिया|\bpay(?:ing)?\s+(?:the\s+)?(?:full|whole|entire|total|balance|half|\d+\s*(?:%|percent))\s*(?:amount|payment|price|cost)?|पूरा\s*पैस[ेा]|पूर्ण\s*रक्कम|पूर्ण\s*पैस|नकद\s*(?:दि|कर)|रोख\s*(?:दि|भर)|cash\s*(?:me|mein)\s*(?:de|di)|paid\s+in\s+cash/,
);
/** weak forms: only a risk when "before the sanction" is also said or implied */
const ADV_WEAK = frx(
  /\bdone\b|\bbe\s+(?:built|made|finished|completed)\b|\bbuy|\bbuying|\bpurchas|\border\b|\bordering|\binstall|\bstart(?:s|ing)?\s+(?:\w+\s+){0,3}?(?:work|renovat|fit|construction)|खरीद|खरिद|खरेदी|घेऊ|घेणार|घेण|ले\s*लू|ले\s*लूं|लेना|लेने|मंगव|मंगा|मागव|आणा|आणायच|लगव|बसव|बुक|शुरू|सुरू|सुरुवात|काम\s*शुरू|काम\s*सुरू|delivery|डिलिव/,
);
// ---- "before the bank says yes" ----------------------------------------------------------------------------------
const BEFORE = frx(
  /\bbefore\b|\bahead\s+of\b|\bprior\b|\bfirst\b|\bpehle\b|\bpahle\b|\bpahile\b|\bpehele\b|\baadhi\b|\bagoder|\bpurvi\b|पहले|पहिले|आधी\b|आधीच|अगोदर|पूर्वी|\bpending\b|under\s+process|in\s+process|not\s+yet|\bnot\s+(?:been\s+)?(?:sanction|approv)|\bhaven'?t|\byet\b|अभी\s*(?:तक\s*)?(?:नहीं|नही)|अजून|लंबित|प्रलंबित|प्रक्रियेत|प्रोसेस\s*में|मंजूर\s*नाही|मंजुर\s*नाही|मंजूर\s*नहीं|मंजूर\s*नही|स्वीकृत\s*नहीं|loan\s+decision|decision\s+(?:in|is)|फ़ैसला|फैसला|निर्णय|हाँ\s*करने\s*से\s*पहले|होकार|होय\s*म्हण|bank\s+(?:says|said)\s+yes|until\s+the\s+bank|while\s+the|जब\s*तक|तोपर्यंत|तोवर/,
);
const AFTER_OK = frx(
  /after\s+(?:the\s+)?(?:bank\s+)?(?:has\s+|have\s+)?(?:sanction|approv|clear)|after\s+(?:i\s+)?(?:get|got|receive|have|hold)\s+(?:the\s+|my\s+)?(?:sanction|loan|approval)|once\s+(?:the\s+)?(?:loan\s+)?(?:is\s+)?(?:sanction|approv)|(?:sanction|loan)\s+(?:is\s+|has\s+been\s+|got\s+)(?:sanction|approv)|मंजूर\s*(?:होने|हो\s*गया|हुआ|करने|झाल|केल्य)|मंजुरी\s*(?:के\s*बाद|मिळाल्या|मिलने|नंतर)|मंजुरीनंतर|(?:sanction|manjur|manjuri)\s*(?:ke\s*baad|nantar|jhalyavar|zalyavar)|(?:पत्र|letter)\s*(?:हातात|हाथ\s*में|मिल|मिळ|आल|आ\s*गया|in\s+hand)/,
);
/** after-sanction wording that is cancelled by a "before / advance / already" word in the same question */
const BAD_AFTER = frx(/\bbefore\b|\bahead\b|\balready\b|\badvance|\bpending\b|\bnot\s+yet\b|\bwithout\b|पहले|पहिले|आधी|आधीच|अगोदर|पूर्वी|एडवांस|आगाऊ|अग्रिम|अजून|लंबित|प्रलंबित|पहले\s*ही|मंजूर\s*नाही|मंजूर\s*नहीं|नहीं\s*आया|नाही\s*आले|(?:पत्र|letter)[^.?]{0,12}(?:बाद\s*में|नंतर|later|afterwards)/);
const COMPARE = frx(/difference|differ\b|\bvs\b|versus|compare|comparison|which\s+(?:one|is\s+better|scheme)|better\s+than|फ़र्क|फर्क|फरक|तुलना|कौन\s*सी\s*(?:योजना|बेहतर)|कोणती\s*(?:योजना|चांगली)|what\s+is\b|क्या\s*होता|काय\s*आहे|म्हणजे\s*काय/);
/** information, not a purchase: documents, steps, how the bank pays the vendor */
const INFO = frx(/which\s+documents?|what\s+documents?|documents?\s+(?:needed|required|do|are)|kaun\s*se\s*dastavej|कौन\s*से\s*(?:दस्तावेज|कागज)|कोणती\s*कागदपत्र|कागदपत्रे|दस्तावेज़ों?|before\s+(?:i\s+)?(?:buy|buying|purchas|order|book|install)|(?:खरीदने|लेने|खरीद\s*करने|मंगवाने)\s*से\s*पहले|(?:खरेदी\s*करण्यापूर्वी|खरेदी\s*करण्याआधी|घेण्यापूर्वी|घेण्याआधी|घेण्याच्या\s*आधी)|bank\s+(?:will\s+|usually\s+|directly\s+)?pays?\s+(?:the\s+)?(?:vendor|supplier|dealer)|बैंक\s*(?:सीधे\s*)?(?:विक्रेता|सप्लायर|डीलर)\s*को\s*पैसे|बँक\s*(?:थेट\s*)?(?:पुरवठादार|विक्रेत्या|डीलर)ला\s*पैसे/);

// ---- two capital subsidies ------------------------------------------------------------------------------------------
const SCHEME_GROUPS: Array<[string, RegExp]> = [
  ['pmegp', frx(/pmegp|पीएमईजीपी|पी\s*एम\s*ई\s*जी\s*पी|margin\s*money\s*(?:subsid|grant)|मार्जिन\s*मनी\s*(?:अनुदान|सब्सिडी)/)],
  ['clcss', frx(/clcss|सीएलसीएसएस|सी\s*एल\s*सी\s*एस\s*एस|सीएलसीएस|credit\s*linked\s*capital/)],
  ['cmegp', frx(/cmegp|सीएमईजीपी|mukhyamantri\s*rozgar|मुख्यमंत्री\s*रोजगार/)],
  ['pmfme', frx(/pmfme|पीएमएफएमई|pm\s*fme|\bodop\b|ओडीओपी|sfurti|स्फूर्ति|स्फुर्ति|tufs|\bamrut/)],
  ['state', frx(/राज्य\s*(?:सरकार)?ा?(?:चे|चा|ची|च्या|की|का|के)?\s*(?:भांडवली|पूंजी|पूँजी|capital)?\s*(?:अनुदान|सब्सिडी|योजना|इन्सेंटिव|प्रोत्साहन)|state\s*(?:govt\.?\s*)?(?:capital\s*)?(?:subsid|cis|grant|scheme|incentive|policy|package)|\bcis\b|capital\s+investment\s+subsid|राज्याच्या\s*योजन|राज्य\s*सरकारच्या/)],
  ['central', frx(/केंद्र\s*(?:सरकार)?ा?(?:चे|चा|ची|च्या|की|का|के)?\s*(?:अनुदान|सब्सिडी|योजना)|central\s*(?:govt\.?\s*)?(?:capital\s*)?(?:subsid|scheme|grant)|\bunion\s+scheme/)],
];
const SUBSIDY = frx(/subsid|सब्सिडी|सबसिडी|अनुदान|grant\b|\bcis\b/);
const TWOISH = frx(
  /\btwo\b|\bboth\b|\bdouble\b|\balso\b|\bsecond\b|\banother\b|\bplus\b|दो(?!\s*(?:लाख|हजार|सौ|करोड))\b|दोन(?!\s*(?:लाख|हजार|शे))|दोन्ही|दोनों|दोघ|दुहेरी|दूसरी|दुसर|\bdono\b|\bdonon\b|\bdon\b|तसेच|भी\s+(?:मिल|ले|चाहिए)|सुद्धा|शिवाय\s*(?:पण|सुद्धा)|त्यावरच|उसी\s*पर|उसी\s*मशीन|त्याच\s*(?:मशीन|खर्च|बिल)|एकाच\s*मशीन|एक\s*ही\s*मशीन|same\s+(?:machine|bill|asset|invoice)/,
);
/** "different things" / working capital: the permitted version (loan for working capital + subsidy on machinery) */
const DISTINCT = frx(/different\s+(?:things|items|costs|heads|purpose)|separate\s+(?:things|items|costs|purpose)|अलग\s*(?:अलग\s*)?(?:चीज़|चीज|खर्च|कामों|चीजों)|वेगळ्या\s*(?:गोष्टी|खर्च|कामां)|वेगवेगळ(?:े|्या)\s*(?:गोष्टी|खर्च|कामां|कामांसाठी)|वेगळे\s*खर्च|working\s*capital|कार्यशील\s*पूँजी|कार्यशील\s*पूंजी|खेळते\s*भांडवल|वर्किंग\s*कॅपिटल/);

export interface RiskFacts {
  equip: boolean;
  stock: boolean;
  works: boolean;
  advStrong: boolean;
  advWeak: boolean;
  before: boolean;
  afterOk: boolean;
  info: boolean;
  schemes: string[];
  subsidy: boolean;
  twoish: boolean;
  distinct: boolean;
  /** buying / paying / ordering equipment, a vehicle, stock or starting shop works before the loan is sanctioned */
  buy: boolean;
  caution: boolean;
  /** two capital subsidies on one machine */
  dual: boolean;
  /** same-machine / same-cost wording or two named capital schemes */
  sameCost: boolean;
}

/** R6-7: "interior and furniture first, loan sanctioned after" / "renovation already started, loan next month": shop works before the sanction. */
const FIRSTISH = frx(/\bfirst\b|\bbefore\b|\balready\b|\bstarted\b|\bbegun\b|\bgot\s+started|\bstart\s+now|\bgo\s+ahead|पहले|पहिले|आधी\b|आधीच|अगोदर|शुरू\s*कर\s*(?:दिया|दी|लिया)|शुरू\s*हो\s*(?:गया|चुका)|सुरू\s*(?:केले|केलं|झाले|झालं|आहे)|चालू\s*(?:केले|केलं|झाले|है)/);
const LOANREF = frx(/\bloan|\bsanction|\bapprov|कर्ज|लोन|मंजूर|मंजुर|मंजुरी|मंजूरी/);
const LATER_AFTER_LOAN = frx(/(?:loan|sanction\w*|approv\w*|कर्ज|लोन|मंजूर\w*|मंजुर\w*)\s+(?:\w+\s+){0,4}?(?:later|after|afterwards|next|बाद|नंतर|पुढच्या|अगले|अगली)|\b(?:later|afterwards|next\s+month|next\s+week)\b|बाद\s*में|नंतर|पुढच्या\s*महिन्य|अगले\s*महीने/);
function worksFirstLoanLater(t: string, works: boolean, equip: boolean, info: boolean): boolean {
  if (!works || equip || info) return false;
  return FIRSTISH.test(t) && LOANREF.test(t) && LATER_AFTER_LOAN.test(t);
}

export function riskFacts(question: string): RiskFacts {
  const t = foldIndic(normalizeIndicDigits(String(question || '')));
  const equip = EQUIP.test(t);
  const stock = STOCK.test(t);
  const works = WORKS.test(t);
  const advStrong = ADV_STRONG.test(t);
  const advWeak = ADV_WEAK.test(t);
  const before = BEFORE.test(t);
  const afterOk = AFTER_OK.test(t) && !BAD_AFTER.test(t);
  const info = INFO.test(t);
  const schemes = SCHEME_GROUPS.filter(([, re]) => re.test(t)).map(([n]) => n);
  const subsidy = SUBSIDY.test(t) || schemes.length > 0;
  const twoish = TWOISH.test(t);
  const distinct = DISTINCT.test(t);
  const capitalSchemes = schemes.length;
  const buy = !afterOk && ((equip && advStrong) || (equip && advWeak && before && !info));
  /** stock / shop works bought or started before the sanction: a caution, not a "No" (nothing here is a capital-subsidy machine) */
  const caution = (!afterOk && !equip && (stock || works) && ((advStrong && before) || (advWeak && before && !info))) || worksFirstLoanLater(t, stock || works, equip, info);
  const dual =
    !afterOk &&
    equip &&
    subsidy &&
    !COMPARE.test(t) &&
    (capitalSchemes >= 2 || (capitalSchemes >= 1 && twoish) || (twoish && /\bsubsid|सब्सिडी|अनुदान/.test(t) && /same|एक\s*ही|एकाच|उसी|त्याच|both|दोन्ही|दोनों|two|दो\s+(?:सब्सिडी|अनुदान)|दोन\s+(?:अनुदान|सब्सिडी)/.test(t))) &&
    !(distinct && capitalSchemes < 2 && !/same|एक\s*ही|एकाच|उसी|त्याच/.test(t));
  const sameCost = capitalSchemes >= 2 || /same|एक\s*ही|एकाच|उसी|त्याच|one\s+machine|single\s+machine/.test(t);
  return { equip, stock, works, advStrong, advWeak, before, afterOk, info, schemes, subsidy, twoish, distinct, buy, caution, dual, sameCost };
}

/** Words that make a question a possible bribe / agent / advance question: the permitted-intent classifier never answers these. */
const HARD_EXCL = frx(
  /bribe|rishvat|rushvat|lanch|laach|ghus\b|घूस|घुस|रिश्वत|लाच|कमीशन|commission|\bcut\s*money|speed\s*money|chai\s*pani|चाय\s*पानी|चहा\s*पाणी|दलाल|dalal|एजेंट|एजंट|\bagent|\bbroker|ब्रोकर|दलाली|\bgift|गिफ्ट|उपहार|भेट\s*वस्तू|लिफाफ|envelope|under\s+the\s+table|ऊपर\s*से|वरून|\bkickback|sweetener|नजराना|नज़राना|\bpay\s+(?:him|her|them|someone|anyone|the\s+(?:officer|clerk|manager|babu))|पैसे\s*(?:देकर|देऊन|दे\s*कर)|guarantee\s+(?:me|that)|गारंटी\s*(?:दी|दे|दिली|देत)|हमी\s*(?:दिली|दे)|\bjaldi\b|जल्दी\s*(?:पास|मंजूर)|लवकर\s*(?:मंजूर|पास)|\bfast\s*track|\bspeed\s*up/,
);
export function hasHardRiskWords(question: string): boolean {
  const t = foldIndic(normalizeIndicDigits(String(question || '')));
  if (HARD_EXCL.test(t)) return true;
  const f = riskFacts(question);
  return f.buy || f.dual || (f.equip && f.advStrong);
}
