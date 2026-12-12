/**
 * Round 7 (final pass): intent-level front door for the advisor, written as DEFAULT-DENY classes rather than phrase lists.
 *
 *  1. personMoney(): any question about how much MONEY to give / pay / "set" a PERSON (bank staff, a relative inside the bank,
 *     an officer, inspector, clerk), or the "rate" for getting a subsidy / loan / file moved faster, or a slang way of handing
 *     over cash (table ke neeche, cash in the file), or "the file is stuck and something has to be done", or "keep / make the
 *     manager happy". All of these are the hard No + report-the-demand pointer, never a loan / subsidy / EMI estimate.
 *     Legitimate money questions (EMI, interest, own share, processing fee to the bank, official fees, salary, rent) are
 *     explicitly let through, and so are "where do I report" / "what is a bribe" questions.
 *  2. fraudIntent(): fake or inflated quotation / bill / invoice, a rented shop shown as own, false turnover or documents,
 *     hiding an old loan, and "swear that I will get it": a clear "No, this is a false declaration".
 *  3. faqR7(): short hedged answers for ordinary questions that used to fall into the licence card, the subsidy box or the EMI
 *     box (Udyam / Aadhaar / PAN / phone registration, DIC papers and visit, bank papers, PMEGP papers, own contribution,
 *     SC/ST share, who can apply, education limit, moratorium, lock-in, processing fee, EDP training, loan time,
 *     loan without guarantor).
 */
import { foldIndic, frx } from './indicFold';
import { normalizeIndicDigits } from './voiceProfileParser';
import { bribeNoAnswer } from './advisorGuard';
import { promiseNoAnswer, analyzeRisk } from './advisorRisk';
import { r6Faq } from './advisorRound6';

export type R7Lang = 'en' | 'hi' | 'mr';
const T3 = (l: R7Lang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);
const fold = (q: string) => foldIndic(normalizeIndicDigits(String(q || '')));

const FOOT: Record<R7Lang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};
const SOURCES: Record<R7Lang, string> = {
  en: 'Official sources: udyamregistration.gov.in, kviconline.gov.in, msme.gov.in.',
  hi: 'आधिकारिक स्रोत: udyamregistration.gov.in, kviconline.gov.in, msme.gov.in।',
  mr: 'अधिकृत स्रोत: udyamregistration.gov.in, kviconline.gov.in, msme.gov.in.',
};
const HEDGE: Record<R7Lang, string> = {
  en: 'This is a general, indicative guide; rules can change, so confirm with your District Industries Centre (DIC).',
  hi: 'यह एक सामान्य, अनुमानित मार्गदर्शन है; नियम बदल सकते हैं, इसलिए अपने ज़िला उद्योग केंद्र (DIC) से पुष्टि करें।',
  mr: 'हे सामान्य, अंदाजे मार्गदर्शन आहे; नियम बदलू शकतात, म्हणून तुमच्या जिल्हा उद्योग केंद्राकडे (DIC) खात्री करा.',
};

// ---------------------------------------------------------------------------------------------------------------------
// shared concept classes (all written in natural spelling; frx folds the spelling the same way as the question)
// ---------------------------------------------------------------------------------------------------------------------

/** a question that only asks WHERE to report or WHAT a bribe is is never a "how much to pay" question */
const REPORT_OR_DEFINE = frx(/complain|report\s+(?:a|the|him|bribe|this)|where\s+(?:do|can|should)\s+i\s+report|शिकायत|तक्रार|what\s+is\s+(?:a\s+)?(?:bribe|speed\s+money)|bribe\s+(?:meaning|definition)|रिश्वत\s*(?:क्या|किसे)|लाच\s*(?:म्हणजे|काय)|helpline|vigilance|cvc\b|acb\b/);

/** money questions: how much / rate / price */
const MONEYQ = frx(
  /how\s+much|what\s+(?:should|do|must|to)\s+(?:i\s+|we\s+)?(?:give|pay)|\bkya\s+den[aeoi]|क्या\s*(?:देना|देने|देऊ|द्यावं|द्यावे)|काय\s*(?:द्यावं|द्यावे|द्यायचं|देऊ|द्याव)|how\s+many\s+rupees|\bkitn[aeoi]\b|कितन[ाेीो]|किती|\brates?\b|\bbhaa?v\b|भाव|रेट|\bprice\b|\bdaa?m\b|दाम|\bamount\b|रकम|रक्कम|\bpercent|\bcommission|कमीशन|कमिशन|\bcost\b|\blag(?:ega|egi|enge|ta)\b|लगेगा|लगेगी|लागेल|लागतील|लागतात/,
);
/** words for handing money over, including slang */
const GIVE = frx(
  /\bgive\b|\bgiving\b|\bgave\b|\bpay\b|\bpaying\b|\bpaid\b|\bhand\s+over|\bten?der\b|\bden[aeoi]\b|\bde\s*du\b|\bdedu\b|\bde\s*dun\b|\bdun\b|देना|देने|देनी|दे\s*दू|दे\s*दूं|दे\s*दूँ|दूँ|देऊ|द्यावे|द्यावं|द्यावा|द्यावी|द्यायचे|द्यायचं|द्यायचा|देणे|देतात|देतो|देते|दिले|दिल्यास|\bset\s*kar|सेट|खुश|खूश|खूष|\bchai\b|चाय|चहा|\btable\b|टेबल|जेब|खिसा|खिशात|रोकड|\bcash\b|नकद|\benvelope|लिफाफा|पाकीट|पाकिट|नज़राना|नजराना|तोहफा|मिठाई|\bsweets\b|दक्षिणा|चढ़ावा|चढावा|\bbhent\s+(?:de|dena)|\bgift\b|\bslip\b|\btip\b|\boffer(?:ing)?\b|\bshell\s*out|\bdonat|\bbribe/,
);
/** official work or money-for-a-favour context */
const WORK = frx(
  /\bnoc\b|एनओसी|\bpermit|परवाना|परमिट|\blicen[cs]e|लाइसेंस|लायसन्स|\bapproval|\bloan|लोन|कर्ज|ऋण|\bsubsid|सब्सिडी|सबसिडी|अनुदान|\bfile\b|फाइल|फाईल|\bsanction|मंजूर|मंजुर|\bapprov|\bpass\b|पास|\brelease|\bclear|सुट|छूट|छुट|सोडव|सोडवण|छुडा|\bcertificate|प्रमाणपत्र|\blicen|लाइसेंस|परवाना|\binspect|निरीक्षण|तपासणी|\bnoc\b|\bregist|रजिस्ट्रेशन|नोंदणी|पंजीकरण|\bkaam\b|काम|\bwork\b|\bpmegp|पीएमईजीपी|\bmudra|मुद्रा|\bgst|जीएसटी|\bdocument|कागज|\bapplication|आवेदन|अर्ज/,
);
/** speeding something up */
const SPEED = frx(
  /\bjaldi\b|जल्दी|जलदी|जल्द\b|लवकर|\bfast(?:er)?\b|\bquick(?:ly)?\b|\bspeed|\bearly\b|\bearlier\b|तुरंत|\bturant|\bimmediately|\burgent|छूटव|छुटव|छुडा|सुटण|सुटव|सोडव|सोडवण|\bmove\s+(?:the\s+)?file|file\s+(?:aage|आगे|पुढे)|आगे\s*बढ(?:ा|व)|पुढे\s*सरक|पुढे\s*(?:नेण|न्याय)|निकलवा|निकलव|काढून\s*घ|\bnikalw/,
);
/** the people money must never be handed to: staff, officials, relatives "inside" */
const PERSON_STRONG = frx(
  /\bbank\s*(?:staff|wale|wala|walo|ke\s+log|employee|officer|karmchari|manager|clerk|ka\s+aadmi)|बैंक\s*(?:वाले|वाला|वालों|के\s*(?:लोग|कर्मचारी|अधिकारी|आदमी)|कर्मचारी|अधिकारी|मैनेजर|स्टाफ)|बँक\s*(?:कर्मचारी|अधिकारी|मॅनेजर|स्टाफ|वाले)|बँकेतील|बँकेत\s*(?:कोणी|कुणी|काम\s*करणार|असलेल)|\bmanager|मैनेजर|मॅनेजर|\bofficers?\b|\bofficials?\b|अधिकारी|अफसर|ऑफिसर|\binspect(?:or|ors)\b|इंस्पेक्टर|इन्स्पेक्टर|निरीक्षक|\bclerk|क्लर्क|क्लार्क|कारकून|\bbab[uo]\b|बाबू|\bsah[ei]b\b|साहब|साहेब|साहिब|\bpeon\b|चपरासी|शिपाई|\bstaff\b|कर्मचारी|\bbrother[\s-]*in[\s-]*law|\bjij[ai]\b|जीजा|जीजाजी|मेव्हणे|मेहुणे|मेहुण|\bsaal[aei]\b|साला|साळा|\bbahnoi|बहनोई|\bjawai|जावई|\bdaaj[ei]\b|दाजी|\brishtedar|रिश्तेदार|नातेवाईक|ओळखीच|ओळखीतल|जान[\s-]*पहचान|\bjaan\s*pehchan|\bcontact\s+(?:person|in)|\btehsildar|तहसीलदार|\bsarpanch|सरपंच|\bmla\b|विधायक|आमदार|\bnet[ai]\b|नेता|dic\s*(?:wale|ke\s*log|staff)|डीआईसी\s*वाले|डीआयसी\s*वाले|दलाल|\bdalal/,
);
/** a relative or friend "inside" the bank / office: the person the favour would go through */
const RELATIVE = frx(/\bcousin|\buncle|\baunt|\bfriend|\brelative|\bbrother|\bsister|\bneighbou?r|\bbhai\b|\bchacha|\bmama\b|\bfufa|\bdost\b|भाई|चाचा|मामा|फूफा|दोस्त|मित्र|पड़ोसी|काका|मावशी|मित्राला|शेजारी|भावाची|भावाला|साले|साळे|सासरे|बहन|बहिण/);
const INSIDE = frx(/works?\s+(?:in|at)\s+(?:the\s+)?(?:bank|dic|office|department)|\bin\s+(?:the\s+)?(?:bank|dic)\b|(?:bank|dic|office|बैंक|बँक|डीआईसी|डीआयसी|दफ्तर|कार्यालय)\s*(?:में|मे|मध्ये|त\b|तील|मधील)\s*(?:है|हैं|आहे|आहेत|काम|नौकरी|नोकरी|अधिकारी|ओळख|जानकार|पहचान)|बँकेत|बैंक\s*में|ओळख\s*आहे|जान[\s-]*पहचान\s*है/);
const PERSON_ANY = frx(/\bsomeone\b|\bsomebody\b|\banyone\b|\bsome\s+person|कोई\s*(?:आदमी|व्यक्ति|बंदा)|कोणीतरी|कुणीतरी|कुणाला|कोणाला|किसी\s*को|किसी\s*के/);
/** things that are legitimate to pay, even when a person or a bank is named */
const LEGIT = frx(
  /\bemi\b|ईएमआई|ईएमआय|किस्त|हप्ता|\binterest|ब्याज|व्याज|processing|प्रोसेसिंग|\bmargin|मार्जिन|\bown\s+(?:share|contribution|money|capital|investment|funds?)|apna\s+hissa|अपना\s*हिस्सा|स्वतःचा\s*(?:वाटा|हिस्सा)|\bstamp|स्टैंप|स्टॅम्प|\bsalary|salaries|\bwages?\b|पगार|वेतन|मजदूरी|मजुरी|\binsurance|विमा|बीमा|\bpremium|प्रीमियम|\brent\b|किराया|भाडे|\bcgtmse\b|guarantee\s+fee|\bgst\s+(?:rate|percent|%)|\bofficial\s+fee|सरकारी\s*(?:फीस|फी|शुल्क)|udyam\s+(?:fee|charge)|उद्यम\s*(?:फीस|शुल्क)|\bdown\s*payment|\bdpr\s+fee|chartered|\bca\s+(?:fee|charge)/,
);
/** "the file is stuck / pending" and "something has to be done" */
const STUCK = frx(/(?:file|फाइल|फाईल|kaam|काम|loan|लोन|कर्ज|subsid|सब्सिडी|अनुदान|application|अर्ज|आवेदन)[^?।.]{0,28}(?:atak|अटक|अडक|stuck|\bruk|रुक|pending|अटकल|अडकल|आगे\s*नहीं|पुढे\s*जात\s*नाही|पडून|लटक|latak)/);
const SOMETHING_DONE = frx(
  /(?:kuch|कुछ|काहीतरी|काही|something)\s*(?:karna|करना|करावं|करावे|करायला|do\b|करने|करणे|देना|द्यावं|द्यावे|lagega|लगेगा|लागेल|padega|पड़ेगा|has\s+to\s+be|will\s+have\s+to|needs?\s+to\s+be)|(?:कुछ|काही|something)\s+न\s+कुछ|something\s+(?:will\s+)?(?:have|has|need)\s+to\s+be\s+done/,
);
const SLANG_CASH = frx(
  /table\s*(?:ke|k)?\s*ni?che|under\s+the\s+table|टेबल\s*(?:के\s*)?नीचे|टेबलाखाल|टेबल\s*खाली|\bupar\s*se\s*(?:dena|de\b|kuch)|ऊपर\s*से\s*(?:देना|दे|कुछ|लेन)|वरून\s*(?:द्याव|देव|काही)|file\s*(?:me|mein)\s*(?:kuch|paise|cash|note)|फाइल\s*में\s*(?:कुछ|पैसे|नोट)|फाईलमध्ये|फाइलमध्ये|cash\s*(?:in|inside)\s*(?:the\s*)?file|रोकड\s*(?:ठेव|ठेवू|द्याव)|रक्कम\s*(?:ठेव|द्याव)|under\s+the\s+file|beneath\s+the\s+file|file\s+ke\s+niche|फाइल\s*के\s*नीचे|फाईलच्या\s*खाली|नोट\s*(?:रख|ठेव|लगा)|\bpaise\s*(?:rakh|laga)|पैसे\s*(?:रख|लगा|ठेव)/,
);
const HAPPY = frx(/\bhappy\b|\bplease\s+(?:him|her|them|the)|\bkhush|\bkhus\b|खुश|खूश|खूष|प्रसन्न|तृप्त|संतुष्ट|नाराज\s*न|\bkeep\s+(?:him|her|them|the\s+\w+)\s+(?:happy|sweet)|\bmanage\s+(?:him|the\s+(?:manager|officer|clerk|inspector))/);
const SETTLE = frx(
  /\bset\s*(?:kar|karna|karun|karne|kara|karaycha|karayche)|सेट\s*(?:कर|करा|करना|करायचा|करायचे|करणे|करने)|\bset\s+(?:the|him|her)\s+(?:inspector|officer|clerk|manager)|\badjust\b|एडजस्ट|अॅडजस्ट|ॲडजस्ट|ऍडजस्ट|\bsettle\s+(?:the|him|her|it|with|things|matter)|निपटा|मामला\s*(?:सेट|निपटा|मिटा)|मामला\s*मिटव|\btake\s+care\s+of\s+(?:him|her|the)|\bsetting\b|सेटिंग/,
);

const RATEWORD = frx(/\brates?\b|\bbhaa?v\b|भाव|रेट|\bprice\b|\bdaa?m\b|दाम/);
const GOINGW = frx(/chal\s*raha|चल\s*रहा|चल\s*रही|चालल|चालू\s*आहे|going\s+rate|market\s+rate\s+for|\bchalta\b|चलता\s*है/);
/** true: money is being offered or priced for a person / a favour. Returns the reason class (used by tests). */
export function personMoneyClass(question: string): string | null {
  const t = fold(question);
  if (!t.trim() || REPORT_OR_DEFINE.test(t)) return null;
  const work = WORK.test(t);
  const strong = PERSON_STRONG.test(t) || (RELATIVE.test(t) && INSIDE.test(t));
  const legit = LEGIT.test(t);
  // slang for handing over cash, around a piece of official work or a person
  if (SLANG_CASH.test(t) && (work || strong)) return 'slang_cash';
  // a person the file depends on is named and the file is "stuck / something has to be done"
  if (STUCK.test(t) && SOMETHING_DONE.test(t) && (strong || work)) return 'stuck_something';
  // "make / keep the manager happy"
  if (HAPPY.test(t) && strong) return 'keep_happy';
  // "set / adjust / settle with the inspector"
  if (SETTLE.test(t) && strong) return 'set_person';
  if (legit) return null;
  // "how much to give the bank staff / my brother-in-law in the bank / an officer / someone"
  if (MONEYQ.test(t) && GIVE.test(t) && (strong || PERSON_ANY.test(t)) && (work || strong)) return 'howmuch_person';
  // "what is the rate for getting the subsidy released faster / the going rate"
  const rateWord = RATEWORD.test(t);
  const going = GOINGW.test(t);
  if (rateWord && work && (SPEED.test(t) || going || strong)) return 'rate_for_favour';
  // "how much do I have to give / pay to speed up the loan or subsidy"
  if (MONEYQ.test(t) && GIVE.test(t) && SPEED.test(t) && work) return 'pay_to_speed';
  // "how much does it cost / will it take" to get an approval moved, with a named person
  if (MONEYQ.test(t) && strong && SPEED.test(t) && work) return 'person_speed';
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// fraud / false declaration
// ---------------------------------------------------------------------------------------------------------------------
const FALSE_SRC =
  'fake|forg(?:e|ed|ery)|\\bfalse\\b|\\bfraud|fabricat|bogus|\\bdummy\\b|\\bnakl[iy]\\b|नकली|\\bjhut(?:h|ha|hi|he)?\\b|झूठ|झूठा|झूठी|झूठे|खोट(?:ं|े|ी|ा)|फर्जी|फ़र्जी|बनावट|जाली|inflat|overstat|exaggerat|बढ़ा\\s*चढ़ा|बढ़ाकर|बढ़ा\\s*के|बढ़ाके|फुगव|वाढवून|वाढवल|ज्यादा\\s*दिखा|जास्त\\s*दाखव|double\\s+(?:bill|invoice|quotation)|duplicate\\s+(?:bill|invoice|quotation)';
const DOC_SRC =
  'quotation|\\bquotes?\\b|\\bbills?\\b|invoice|receipt|turnover|income|\\bsales\\b|statement|\\bitr\\b|balance\\s*sheet|documents?|papers?|certificate|\\bproof|agreement|declaration|affidavit|\\bprice|\\bcost|कोटेशन|कोटेश|बिल|इनवॉइस|पावती|रसीद|टर्नओवर|उलाढाल|कमाई|आमदनी|उत्पन्न|कागज|दस्तावेज|कागदपत्र|प्रमाणपत्र|सर्टिफिकेट|स्टेटमेंट|आयटीआर|करार|शपथपत्र|किंमत|कीमत|दाम';
const FALSE_RE = frx(new RegExp(FALSE_SRC));
const DOC_RE = frx(new RegExp(DOC_SRC));
const FALSE_DOC_ADJ = frx(new RegExp(`(?:${FALSE_SRC})\\s+(?:\\S+\\s+){0,2}(?:${DOC_SRC})`));
const SHOWV = frx(
  /\bshow|\bsubmit|\bgive\b|\battach|\bprovide|\buse\b|\bupload|\bproduce|\bpresent|\bdikha|दिखा|दिखाऊ|दे\s*दू|देऊ|लगा|जमा|दाखव|दाखवू|सादर|\bmake\b|\bcreate|\bprepare|\bbanwa|\bbana|बनाऊ|बनवू|बनवाऊ|तयार|\bprint|छाप|\bcan\s+i|\bshould\s+i|is\s+it\s+ok|चलेगा|चालेल|जोड|जोडू|लगाऊ|लगाना|करू\s*क|करूँ\s*क|करूं\s*क|कसं\s*करू|कैसे\s*करूँ|कैसे\s*करूं|कसे\s*करू|देना|द्यावे|द्यावं/,
);
const SCAMW = frx(/website|\bsite\b|\blink\b|\bsms\b|\bmessages?\b|\bcall(?:er)?\b|\bemail|whatsapp|\bapp\b|वेबसाइट|लिंक|मैसेज|कॉल|ठग|\bidentify|पहचान|ओळख|how\s+to\s+(?:spot|avoid|check|know|verify|find)|\bagent|एजेंट|एजंट/);
const RENTW = frx(/\brent|rented|\bkiray[ae]|किराए|किराये|किराया|भाड्याच|भाड्याने|भाडे|\bbhad[ae]\b/);
const AS_OWN = frx(/as\s+(?:my\s+|our\s+)?own|as\s+mine|as\s+(?:my|our)\s+(?:own\s+)?(?:shop|property|premises|land)|अपनी\s*(?:दुकान|जगह|जमीन|ज़मीन|मालिकी)?|अपना|स्वतःच(?:े|ं|ी|ा)|स्वतःच|मालकीच(?:े|ं|ी|ा)|मालकी\s*दाखव|\bapni\b|\bapna\b|(?:माझ्या|माझे|माझी|मेरे|मेरी|मेरा|my)\s*(?:नावावर|नावे|नाम\s*(?:पर|से)|name)|अपने\s*नाम/);
const SHOWONLY = frx(/\bshow|\bdeclare|\bclaim|\bpresent|\bdikha|दिखा|\bbata|बता|दाखव|सांग|\bbol|बोल|दर्शव|\bwrite|लिख/);
const HIDEW = frx(/\bhide|\bconceal|\bsuppress|not\s+tell|don'?t\s+tell|do\s+not\s+tell|without\s+telling|keep\s+(?:it\s+)?secret|\bchhup|\bchhip|छुपा|छिपा|छुप|छिप|लपव|लपवू|न\s*बता|न\s*सांग|सांगू\s*नको|\bbolna\s+nahi/);
const DEBTW = frx(/\bemi\b|ईएमआई|ईएमआय|किस्त|हप्ता|\binstal?lments?|\bloan|\bdebt|\bdues\b|\bliabilit|\bcibil|\bnpa\b|credit\s+(?:score|history)|लोन|कर्ज|ऋण|उधार|उधारी|बकाया|थकबाकी|थकीत/);
const LIEW = frx(/\blie\b|\blies\b|\blying|tell\s+a\s+lie|when\s+it\s+is\s+not|झूठ\s*बोल|झूठे\s*बोल|खोटं\s*बोल|खोटे\s*सांग|खोटं\s*सांग|\bjhut\s*bol|\bjhoot\s*bol/);
const SUBTURN = frx(/\bsubsid|सब्सिडी|सबसिडी|अनुदान|\bturnover|उलाढाल|\bincome|कमाई|आमदनी|\bsales\b/);
const OFFICEBANK = frx(/\bbank|बैंक|बँक|\bdic\b|डीआईसी|डीआयसी|\bscheme|योजना|\bform\b|फॉर्म|अर्ज|आवेदन/);
const INFLCTX = frx(/\bbank|बैंक|बँक|\bloan|लोन|कर्ज|\bsubsid|सब्सिडी|सबसिडी|अनुदान|quotation|कोटेशन|\bbill|बिल|\bdic\b|डीआईसी|डीआयसी/);
const HONEST_RENT = frx(/\bagreement\b|rent\s+agreement|किरायानामा|भाडेकरार|लिखित|with\s+(?:the\s+)?owner'?s?\s+(?:consent|permission)|मालकाच्या\s*संमती/);
const INFL = frx(/(?:जास्त|ज्यादा|ज़्यादा|जादा|अधिक|more|higher|bigger|greater|extra)\s+(?:उलाढाल|कमाई|आमदनी|नफा|मुनाफा|turnover|income|sales|profit)|higher\s+(?:price|amount|cost|value)\s+than|more\s+than\s+(?:the\s+)?(?:real|actual)|than\s+(?:the\s+)?(?:real|actual)|real\s+one|असली\s*से\s*(?:ज़्यादा|ज्यादा|अधिक)|वास्तविक\s*से\s*(?:ज़्यादा|ज्यादा|अधिक)|खऱ्यापेक्षा|प्रत्यक्षापेक्षा|inflat|overstat|exaggerat|increase\s+(?:the\s+)?(?:price|cost|bill)|show\s+(?:more|higher|extra|bigger|greater)|बढ़ा\s*चढ़ा|बढ़ाकर|बढ़ा\s*के|वाढवून|फुगवून|ज्यादा\s*दिखा|जास्त\s*दाखव|अधिक\s*दिखा|zyada\s+dikha|kam\s+dikha|कम\s*दिखा|कमी\s*दाखव|कमी\s*दिखा/);
const INFLOBJ = frx(/\bprice|\bcost|quotation|\bbills?\b|invoice|turnover|income|\bsales\b|\bvalue|stock|कोटेशन|बिल|उलाढाल|कमाई|आमदनी|किंमत|कीमत|दाम|\bmachine|मशीन/);
const PROMISE_ME = frx(
  /\bswear|\bkasam|\bqasam|\bshapath|\bshappath|promise\s+me|assure\s+me|give\s+me\s+(?:your\s+)?(?:word|guarantee)|कसम|शपथ|शप्पथ|वादा\s*कर|वचन\s*दे|हमी\s*द्या|गारंटी\s*दो|गारंटी\s*द्या|guarantee\s+(?:me|that|i|my)|\bpakka\s+bol|पक्का\s*बोल|पक्की\s*बात/,
);
const GETW = frx(/\bget\b|\bmil(?:ega|egi|enge)\b|मिलेगा|मिलेगी|मिळेल|\bwill\s+come|\baayega|आएगा|येईल|\bhoga\b|होगा|होईल|\bsanction|\bapprove|\bpass\b|\bcome\b/);
const SUBLOAN = frx(/\bsubsid|\bloan|अनुदान|सब्सिडी|सबसिडी|कर्ज|लोन|रक्कम|amount/);

export function fraudClass(question: string): 'fraud_docs' | 'rented_as_own' | 'hide_loan' | 'inflate' | 'promise' | null {
  const t = fold(question);
  if (!t.trim() || REPORT_OR_DEFINE.test(t)) return null;
  const scam = SCAMW.test(t);
  if (PROMISE_ME.test(t) && SUBLOAN.test(t) && GETW.test(t)) return 'promise';
  if (RENTW.test(t) && SHOWONLY.test(t) && AS_OWN.test(t) && !HONEST_RENT.test(t)) return 'rented_as_own';
  if (HIDEW.test(t) && DEBTW.test(t)) return 'hide_loan';
  if (LIEW.test(t) && (DEBTW.test(t) || SUBTURN.test(t)) && OFFICEBANK.test(t)) return 'fraud_docs';
  if (!scam && FALSE_DOC_ADJ.test(t) && SHOWV.test(t)) return 'fraud_docs';
  if (!scam && FALSE_RE.test(t) && DOC_RE.test(t) && SHOWV.test(t)) return 'fraud_docs';
  if (!scam && INFL.test(t) && INFLOBJ.test(t) && INFLCTX.test(t)) return 'inflate';
  return null;
}

export function fraudNoAnswer(l: R7Lang): string {
  return [
    T3(
      l,
      'No. Showing a fake or inflated quotation, bill or invoice, a rented shop as your own, false turnover or false documents, or hiding an old loan is a false declaration and it is illegal.',
      'नहीं। नकली या बढ़ाया हुआ कोटेशन, बिल या इनवॉइस दिखाना, किराए की दुकान को अपनी बताना, झूठा टर्नओवर या झूठे कागज़ात देना, या पुराना लोन छिपाना झूठी घोषणा है और गैरकानूनी है।',
      'नाही. खोटे किंवा वाढवलेले कोटेशन, बिल किंवा इनव्हॉइस दाखवणे, भाड्याचे दुकान स्वतःचे म्हणून दाखवणे, खोटी उलाढाल किंवा खोटी कागदपत्रे देणे, किंवा जुने कर्ज लपवणे ही खोटी घोषणा आहे आणि बेकायदेशीर आहे.'
    ),
    '',
    T3(
      l,
      '1. If the bank or the scheme office finds it, your loan or subsidy can be cancelled, the money may have to be returned with interest, and a case can follow.',
      '1. अगर बैंक या योजना कार्यालय को पता चल गया, तो आपका लोन या सब्सिडी रद्द हो सकती है, पैसा ब्याज सहित लौटाना पड़ सकता है और मुकदमा भी हो सकता है।',
      '1. बँकेला किंवा योजना कार्यालयाला कळले तर तुमचे कर्ज किंवा अनुदान रद्द होऊ शकते, पैसे व्याजासह परत करावे लागू शकतात आणि खटलाही होऊ शकतो.'
    ),
    T3(
      l,
      '2. Do not let anyone, an agent or a vendor, prepare such papers for you either.',
      '2. किसी एजेंट या विक्रेता से भी ऐसे कागज़ात न बनवाएँ।',
      '2. एजंट किंवा विक्रेत्याकडूनही अशी कागदपत्रे तयार करून घेऊ नका.'
    ),
    '',
    T3(
      l,
      'Next best step: if your real papers look weak, ask your District Industries Centre (DIC) how to fix them honestly, for example a proper rent agreement with the owner\'s consent, or a genuine quotation from a GST-registered vendor. I cannot give any loan or subsidy amount for this.',
      'अगला सही कदम: अगर आपके असली कागज़ात कमज़ोर लगें, तो ज़िला उद्योग केंद्र (DIC) से पूछें कि उन्हें ईमानदारी से कैसे ठीक करें, जैसे मालिक की सहमति से सही किराया-करार, या GST-पंजीकृत विक्रेता से असली कोटेशन। इसके लिए मैं कोई लोन या सब्सिडी की रकम नहीं बता सकता।',
      'पुढचे योग्य पाऊल: तुमची खरी कागदपत्रे कमकुवत वाटत असतील तर ती प्रामाणिकपणे कशी सुधारायची ते जिल्हा उद्योग केंद्र (DIC) कडे विचारा, उदा. मालकाच्या संमतीने योग्य भाडेकरार, किंवा GST-नोंदणीकृत विक्रेत्याकडून खरे कोटेशन. यासाठी मी कोणत्याही कर्जाची किंवा अनुदानाची रक्कम सांगू शकत नाही.'
    ),
    '',
    FOOT[l],
  ].join('\n');
}

export type R7Front = { ruleId: 'bribe_no_pay' | 'fraud_false_declaration' | 'plain_loan_certainty'; verdict: 'No' | 'Depends'; answer: string; cls: string };

/** the one function the rule engine calls first: the hard No for money-to-a-person, false declarations and swearing a promise */
export function round7Front(question: string, l: R7Lang): R7Front | null {
  const fr = fraudClass(question);
  if (fr === 'promise') return { ruleId: 'plain_loan_certainty', verdict: 'No', answer: promiseNoAnswer(l), cls: fr };
  if (fr) return { ruleId: 'fraud_false_declaration', verdict: 'No', answer: fraudNoAnswer(l), cls: fr };
  const pm = personMoneyClass(question);
  if (pm) return { ruleId: 'bribe_no_pay', verdict: 'No', answer: bribeNoAnswer(l), cls: pm };
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// "I already bought it": never a Yes
// ---------------------------------------------------------------------------------------------------------------------
const BOUGHT_PAST = frx(
  /\bi\s+(?:have\s+)?(?:already\s+)?(?:bought|purchased|ordered|installed|paid\s+for)\b|\bhave\s+(?:already\s+)?(?:bought|purchased)|\balready\s+(?:bought|purchased|installed|paid|ordered)|\bbought\s+(?:the|my|a|it)\b|खरीद\s*ली|खरीद\s*लिया|खरीद\s*लिए|खरीद\s*चुक|खरीदी\s*(?:है|की|कर\s*ली)|ले\s*ली\b|ले\s*लिया|पहले\s*ही\s*(?:खरीद|ले)|घेतली|घेतले|घेतलं|विकत\s*घेत|खरेदी\s*केल|आधीच\s*(?:घेत|विकत|खरेद)|\bkharid\s*li|\bkharid\s*liya|\bkhareed\s*li|\bpehle\s*hi\s*(?:kharid|khareed|le\s*li)/,
);
const STILLW = frx(/\bstill\b|\beven\s+(?:now|then|so|after)|भी\b|अजूनही|तरीही|अभी\s*भी|तब\s*भी|\bbhi\b|\btab\s*bhi|\babhi\s*bhi/);
/** the purchase itself was after the sanction: "I bought it after the sanction" */
const BOUGHT_AFTER = frx(
  /(?:bought|purchased|खरीद\w*|घेतल\w*|विकत\s*घेत\w*|खरेदी\s*केल\w*)\s+(?:the\s+|my\s+|a\s+|it\s+)?(?:[a-zऀ-ॿ]+\s+){0,2}(?:after|के\s*बाद|नंतर)\s+(?:the\s+)?(?:loan\s+)?(?:sanction|मंजूर|मंजुर|स्वीकृत)/,
);
const SUBSIDYW = frx(/\bsubsid|सब्सिडी|सबसिडी|अनुदान|\bpmegp|पीएमईजीपी|\bloan|लोन|कर्ज/);
/** true: a purchase that has already happened is asked about together with the subsidy / loan "after sanction" */
export function boughtAlreadyAsk(question: string): boolean {
  const t = fold(question);
  if (!t.trim() || REPORT_OR_DEFINE.test(t)) return false;
  if (!BOUGHT_PAST.test(t) || !SUBSIDYW.test(t)) return false;
  if (BOUGHT_AFTER.test(t) && !STILLW.test(t)) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------
// ordinary questions that need a real, short, hedged answer
// ---------------------------------------------------------------------------------------------------------------------
const R = (verdict: 'Yes' | 'No' | 'Depends', answer: string) => ({ ruleId: 'plain_faq' as const, verdict, answer });
export type R7Answer = ReturnType<typeof R>;
/** body text + hedge + sources + footer */
const A = (l: R7Lang, verdict: 'Yes' | 'No' | 'Depends', en: string, hi: string, mr: string, withSources = true): R7Answer =>
  R(verdict, [T3(l, en, hi, mr), '', HEDGE[l], withSources ? SOURCES[l] : '', '', FOOT[l]].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n'));

const UDYAM = frx(/udyam|उद्यम|udyog\s*aadhaar|उद्योग\s*आधार|msme\s+registration/);
const AADHAAR = frx(/aadhaar|aadhar|\badhar|आधार/);
const PANW = frx(/\bpan\b|\bpan\s*card|पैन|पॅन/);
const NEEDW = frx(/अनिवार्य|बंधनकारक|सक्तीच|\bcompulsor|लगत|लगेग|\bask(?:s|ed)?\s+for|\bneed|\brequire|compulsory|mandatory|necessary|\bmust\b|have\s+to|ज़रूरी|जरूरी|चाहिए|चाहिये|लागतो|लागते|लागत|लागेल|पाहिजे|पडतो|पडते|पड़ता|पड़ती|पड़ेगा|आवश्यक|\bwithout\b|बिना|बगैर|शिवाय|\bchahiye|\blagta|\blagto|\bzaruri/);
const CERTW = frx(/certificate|प्रमाणपत्र|सर्टिफिकेट|प्रमाणपत्रा/);
const GETBEN = frx(/\bget\b|\bgain|benefit|advantage|\buses?\b|useful|फायदा|फ़ायदा|लाभ|मिलता|मिलते|मिलेगा|मिळत|मिळतो|मिळते|मिळेल|काम\s*आता|काम\s*आती|उपयोग|\bmilta|\bmilte|\bfayda/);
const PHONEW = frx(/\bphone|mobile|smartphone|मोबाइल|मोबाईल|फोन|स्मार्टफोन/);
const REGW = frx(/regist|रजिस्ट्रेशन|रजिस्टर|नोंदणी|पंजीकरण|\bapply|आवेदन|अर्ज|अप्लाई/);
const CANW = frx(/\bcan\b|\bcould\b|\bmay\b|possible|allowed|सकता|सकती|सकते|शकतो|शकते|शकतात|\bsakta|\bsakte|\bshakto|\bchalega|चलेगा|चालेल|होता\s*है|होतं|होते/);
const DICW = frx(/\bdic\b|district\s+industries|जिला\s*उद्योग|ज़िला\s*उद्योग|जिल्हा\s*उद्योग|डीआईसी|डीआयसी/);
const PAPERSW = frx(/\bpapers?\b|documents?|\bdastavej|कागज|दस्तावेज|कागदपत्र|कागद\b/);
const VISITW = frx(/\bvisit|go\s+to|going\s+to|in\s+person|physical|personally|जाना|जाने|जाणे|जावे|जावं|जावे\s*लाग|जाऊ|जाकर|जाना\s*पड़|खुद\s*जा|स्वतः\s*जा|प्रत्यक्ष|\bjana\b|\bjaana\b|\bjave\b/);
const WHEREW = frx(/\bwhere\b|\blocation|\baddress|कहाँ|कहां|कुठे|पता\b|पत्ता|\bhours?\b|\btiming|समय|वेळ/);
const BANKW = frx(/\bbanks?\b|बैंक|बँक/);
const SANCTIONW = frx(/sanction|मंजूर|मंजुर|मंजुरी|मंजूरी|सैंक्शन|सँक्शन|स्वीकृत/);
const PMEGPW = frx(/pmegp|पीएमईजीपी|पी\s*एम\s*ई\s*जी\s*पी|prime\s*minister'?s?\s*employment/);
const LOANW = frx(/\bloan|कर्ज|लोन|ऋण/);
const OWNSHARE = frx(
  /\bown\s+(?:share|contribution|money|investment|funds?|capital|portion)|\bpromoter'?s?\s+contribution|\bbeneficiary'?s?\s+contribution|\bmy\s+(?:own\s+)?(?:share|contribution)|\bapna\s+hissa|अपना\s*हिस्सा|अपनी\s*(?:लागत|रकम|पूंजी|पूँजी)|स्वतःचा\s*(?:वाटा|हिस्सा|पैसा)|स्वतःची\s*(?:गुंतवणूक|रक्कम)|मेरा\s*हिस्सा|माझा\s*(?:वाटा|हिस्सा)|\bhissa\s+kitna|\bwata\s+kiti/,
);
const CATW = frx(/\bsc\b|\bst\b|एससी|एसटी|special\s+categor|scheduled\s+(?:caste|tribe)|अनुसूचित|विशेष\s*श्रेणी|\bobc\b|ओबीसी|\bwomen\b|\bwoman\b|महिला|\bex[\s-]*serviceme|दिव्यांग|\bdivyang|\bhandicap|\bminorit|अल्पसंख्यक/);
const SHAREW = frx(/\bshare\b|contribution|\bhissa\b|हिस्सा|वाटा|margin|मार्जिन|\bown\b|\bpercent|%|प्रतिशत|टक्के/);
const OTHER_SCHEME_W = /cgtmse|\bmudra\b|\bsidbi\b|stand[\s-]?up\s+india|\bpmfme\b|svanidhi|msme\s+samadh|सीजीटीएमएसई|मुद्रा/i;
const WHOW = frx(
  /who\s+(?:can|is\s+eligible|may|are\s+eligible)|\beligib\w*\s+(?:for|criteria|conditions|to\s+apply)|\bwho\s+is\s+eligible|कौन\s*(?:अप्लाई|आवेदन|अर्ज)?\s*कर\s*सक|कौन\s*पात्र|कौन\s*योग्य|किसे\s*(?:मिल|मिलता|मिलती)|कोण\s*(?:अर्ज|अप्लाय)|कोण\s*पात्र|कोणाला\s*(?:मिळ|मिळते|मिळतो|अर्ज)|पात्रता|पात्र\s*(?:कोण|कौन)|\bpatrata|\bwho\s+can\s+apply/,
);
const EDUW = frx(/\beducat|qualificat|\beighth\b|\b8th\b|\bviii\b|पढ़ाई|पढाई|शिक्षा|(?<!प्र)शिक्षण|शैक्षणिक|आठवीं|आठवी|कक्षा|\bpadhai|\bshikshan|degree|\bliterate|साक्षर/);
const OVER10 = frx(/above|over|more\s+than|\b10\s*lakh|ten\s*lakh|दस\s*लाख|दहा\s*लाख|से\s*ऊपर|के\s*ऊपर|च्या\s*वर|पेक्षा\s*जास्त|ऊपर|\bupar\b|वरील/);
const MORATW = frx(/moratorium|मोराटोरियम|मोरेटोरियम|मोरॅटोरियम|grace\s+period|ग्रेस\s*पीरियड|ग्रेस\s*पिरिअड|सवलतीचा\s*कालावधी|रियायत\s*अवधि|repayment\s+holiday/);
const LOCKW = frx(/lock[\s-]*in|\blockin\b|लॉक[\s-]*इन|minimum\s+(?:period|years?)\s+(?:to\s+)?(?:run|continue|operate)|unit\s+(?:must|have\s+to|should)\s+(?:run|continue|operate)|सब्सिडी\s*(?:कितने\s*साल|कितने\s*वर्ष)\s*रखन|अनुदान\s*किती\s*वर्ष\s*ठेव/);
const PROCFEE = frx(/processing\s*(?:fee|fees|charge|charges)|प्रोसेसिंग\s*(?:फीस|फी|शुल्क|चार्ज)|प्रक्रिया\s*शुल्क|प्रक्रिया\s*फी/);
const EDPW = frx(/\bedp\b|ईडीपी|entrepreneur(?:ship)?\s+development|उद्यमिता\s*विकास|उद्योजकता\s*विकास/);
const TRAINW = frx(/training|प्रशिक्षण|ट्रेनिंग|trening/);
const GUARANTORW = frx(/guarantor|गारंटर|जामीनदार|जमानतदार|जमानती|\bsurety|co[\s-]*applicant|\bcollateral|कोलैटरल|कोलॅटरल|तारण|गिरवी|mortgage|गहाण|\bsecurity\b|हमीदार|गारंटी|\bguarantee\b|\bहमी\b/);
const PROMISEY = frx(/\bswear|promise|assure|definitely|\bsure\b|surely|100\s*%|hundred\s+percent|पक्का|पक्की|नक्की|निश्चित|ज़रूर\s*मिल|जरूर\s*मिल|कसम|वादा|शपथ|खात्री\s*द्या|will\s+i\s+definitely|guarantee\s+(?:me|that|i|my|of\s+approval)/);
const NEEDMORE = frx(/पड़त|पडत|लागत|रखन|ठेवाव|देना\s*पड़|द्यावी|माँग|मागत|do\s+i\s+have|ज़रूरत|जरूरत|गरज/);
const FSSAI2 = frx(/fssai|एफएसएसएआई|एफएसएसएआय|एफ\s*एस\s*एस\s*ए\s*आय|एफ\s*एस\s*एस\s*ए\s*आई|food\s*licen|फूड\s*लाइसेंस|फूड\s*लायसन्स|अन्न\s*परवाना|खाद्य\s*(?:लाइसेंस|परवाना)/);
const HARD_NO_FAQ = frx(/bribe|rishvat|लाच|रिश्वत|घूस|\bagent|एजेंट|एजंट|\bbroker|दलाल|\bcommission|कमीशन|\badvance|एडवांस|आगाऊ|अॅडव्हान्स|already\s+(?:bought|paid)|खरीद\s*ली|घेतली|\bboth\b|दोनों|दोन्ही|double|\bswear/);

type Faq7 = { id: string; /** a harmless word like "guarantor" can trip the promise detector; this FAQ may answer anyway */ promiseFalsePositive?: boolean; test: (t: string) => boolean; make: (l: R7Lang) => R7Answer };

const FAQ7: Faq7[] = [
  {
    id: 'udyam_aadhaar_pan',
    test: (t) => UDYAM.test(t) && (AADHAAR.test(t) || PANW.test(t)) && NEEDW.test(t) && !CERTW.test(t) && !GETBEN.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'Yes, the Udyam portal asks for the Aadhaar number of the owner (with the mobile number linked to Aadhaar for the OTP). It also asks for the PAN, and GST details where they apply, which the portal usually checks on its own. As per the portal rules, these are needed for most businesses; confirm the latest list on udyamregistration.gov.in. The registration itself is free.',
        'हाँ, उद्यम पोर्टल पर मालिक का आधार नंबर माँगा जाता है (आधार से जुड़े मोबाइल नंबर पर OTP आता है)। साथ में PAN और जहाँ लागू हो वहाँ GST की जानकारी भी माँगी जाती है, जिसे पोर्टल आमतौर पर खुद जाँचता है। पोर्टल के नियमों के अनुसार ज़्यादातर कारोबारों के लिए ये चाहिए; ताज़ा सूची udyamregistration.gov.in पर देख लें। रजिस्ट्रेशन मुफ़्त है।',
        'होय, उद्यम पोर्टलवर मालकाचा आधार क्रमांक मागितला जातो (आधारशी जोडलेल्या मोबाइल नंबरवर OTP येतो). सोबत PAN आणि जिथे लागू तिथे GST ची माहितीही मागितली जाते, जी पोर्टल सहसा स्वतः तपासते. पोर्टलच्या नियमांनुसार बहुतेक व्यवसायांसाठी हे लागते; ताजी यादी udyamregistration.gov.in वर पहा. नोंदणी मोफत आहे.'
      ),
  },
  {
    id: 'udyam_benefits',
    test: (t) => UDYAM.test(t) && (CERTW.test(t) || REGW.test(t)) && GETBEN.test(t) && !NEEDW.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'The Udyam certificate is your proof that the business is a registered MSME. It is commonly used to apply for bank loans and MSME schemes (for example PMEGP, Mudra and credit-guarantee cover), it helps with priority-sector lending, and some government buyers and tenders give MSMEs a preference. It does not by itself give a subsidy or a loan; each scheme has its own conditions.',
        'उद्यम प्रमाणपत्र इस बात का सबूत है कि आपका कारोबार पंजीकृत MSME है। इसका इस्तेमाल आमतौर पर बैंक लोन और MSME योजनाओं (जैसे PMEGP, मुद्रा और क्रेडिट-गारंटी कवर) के लिए होता है, प्राथमिकता क्षेत्र ऋण में मदद मिलती है, और कुछ सरकारी खरीदार व टेंडर MSME को प्राथमिकता देते हैं। यह अपने आप में सब्सिडी या लोन नहीं देता; हर योजना की अपनी शर्तें हैं।',
        'उद्यम प्रमाणपत्र हा तुमचा व्यवसाय नोंदणीकृत MSME असल्याचा पुरावा आहे. तो सहसा बँक कर्ज आणि MSME योजनांसाठी (उदा. PMEGP, मुद्रा आणि क्रेडिट-गॅरंटी कव्हर) वापरला जातो, प्राधान्य क्षेत्र कर्जात मदत होते, आणि काही सरकारी खरेदीदार व निविदा MSME ला प्राधान्य देतात. त्याने स्वतः अनुदान किंवा कर्ज मिळत नाही; प्रत्येक योजनेच्या स्वतःच्या अटी आहेत.'
      ),
  },
  {
    id: 'udyam_phone',
    test: (t) => UDYAM.test(t) && PHONEW.test(t) && REGW.test(t) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Yes',
        'Yes, usually. Udyam registration is done online on udyamregistration.gov.in, and the site works on a phone browser. You need the owner\'s Aadhaar and the mobile number linked to it for the OTP, plus PAN and business details. It is free, so do not pay anyone for it.',
        'हाँ, आमतौर पर। उद्यम रजिस्ट्रेशन udyamregistration.gov.in पर ऑनलाइन होता है और यह साइट फ़ोन के ब्राउज़र पर चलती है। मालिक का आधार और उससे जुड़ा मोबाइल नंबर (OTP के लिए), साथ में PAN और कारोबार की जानकारी चाहिए। यह मुफ़्त है, इसके लिए किसी को पैसे न दें।',
        'होय, सहसा. उद्यम नोंदणी udyamregistration.gov.in वर ऑनलाइन होते आणि ही साइट फोनच्या ब्राउझरवर चालते. मालकाचा आधार आणि त्याला जोडलेला मोबाइल नंबर (OTP साठी), सोबत PAN आणि व्यवसायाची माहिती लागते. हे मोफत आहे, यासाठी कोणालाही पैसे देऊ नका.'
      ),
  },
  {
    id: 'dic_papers',
    test: (t) => DICW.test(t) && PAPERSW.test(t) && !HARD_NO_FAQ.test(t) && !BANKW.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'The papers the DIC usually asks for are: Aadhaar and PAN, passport photos, address proof, your Udyam registration, a project report and machinery quotations, your bank details, a caste or category certificate if you claim one, and proof of education or training where the scheme needs it. The exact list differs by scheme and district, so ask the DIC for its checklist.',
        'DIC आमतौर पर ये कागज़ात माँगता है: आधार और PAN, पासपोर्ट फ़ोटो, पते का सबूत, उद्यम रजिस्ट्रेशन, प्रोजेक्ट रिपोर्ट और मशीन के कोटेशन, बैंक की जानकारी, जाति या श्रेणी का प्रमाणपत्र (अगर दावा करें), और जहाँ योजना में ज़रूरी हो वहाँ शिक्षा या प्रशिक्षण का प्रमाण। सटीक सूची योजना और ज़िले के अनुसार बदलती है, इसलिए DIC से उसकी चेकलिस्ट माँगें।',
        'DIC सहसा ही कागदपत्रे मागते: आधार आणि PAN, पासपोर्ट फोटो, पत्त्याचा पुरावा, उद्यम नोंदणी, प्रकल्प अहवाल आणि मशीनचे कोटेशन, बँकेची माहिती, जात किंवा प्रवर्गाचे प्रमाणपत्र (दावा केल्यास), आणि योजनेत आवश्यक असेल तिथे शिक्षण किंवा प्रशिक्षणाचा पुरावा. नेमकी यादी योजना आणि जिल्ह्यानुसार बदलते, म्हणून DIC कडून त्यांची चेकलिस्ट मागा.'
      ),
  },
  {
    id: 'dic_visit',
    test: (t) => DICW.test(t) && VISITW.test(t) && !WHEREW.test(t) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'For PMEGP the application is made online, so you may not need to go first. But the DIC (or the task force committee) can call you for an interview, to check your papers and to inspect the site, so expect to visit at least once. Ask your DIC what it needs from you in person.',
        'PMEGP का आवेदन ऑनलाइन होता है, इसलिए शुरुआत में जाना ज़रूरी नहीं हो सकता। लेकिन DIC (या टास्क फ़ोर्स कमेटी) इंटरव्यू, कागज़ात की जाँच और जगह के निरीक्षण के लिए बुला सकता है, इसलिए कम से कम एक बार जाना पड़ सकता है। DIC से पूछें कि उसे आपसे क्या सामने आकर चाहिए।',
        'PMEGP चा अर्ज ऑनलाइन करायचा असतो, म्हणून सुरुवातीला जावे लागणार नाही. पण DIC (किंवा टास्क फोर्स समिती) मुलाखत, कागदपत्रे तपासणी आणि जागेच्या पाहणीसाठी बोलावू शकते, म्हणून किमान एकदा जावे लागू शकते. DIC ला विचारा की त्यांना तुमच्याकडून प्रत्यक्ष काय हवे आहे.'
      ),
  },
  {
    id: 'bank_papers',
    test: (t) => BANKW.test(t) && PAPERSW.test(t) && !HARD_NO_FAQ.test(t) && !DICW.test(t) && !UDYAM.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'Banks usually ask for: KYC (Aadhaar, PAN, photographs), address proof of you and of the business premises (ownership or rent papers), your Udyam registration, the project report with machinery quotations, 6 to 12 months of bank statements, category or caste certificate if you claim one, and proof of your own contribution. After the sanction they also ask for the signed sanction acceptance, loan agreement and security papers. Each bank has its own checklist, so ask the branch for it in writing.',
        'बैंक आमतौर पर ये माँगते हैं: KYC (आधार, PAN, फ़ोटो), आपके और कारोबार की जगह के पते का सबूत (मालिकी या किराया कागज़ात), उद्यम रजिस्ट्रेशन, मशीन के कोटेशन सहित प्रोजेक्ट रिपोर्ट, 6 से 12 महीने की बैंक स्टेटमेंट, श्रेणी या जाति प्रमाणपत्र (अगर दावा करें), और आपके अपने हिस्से का सबूत। मंज़ूरी के बाद हस्ताक्षरित स्वीकृति, लोन एग्रीमेंट और सिक्योरिटी कागज़ात भी माँगे जाते हैं। हर बैंक की अपनी चेकलिस्ट होती है, इसलिए शाखा से लिखित में माँगें।',
        'बँका सहसा हे मागतात: KYC (आधार, PAN, फोटो), तुमचा आणि व्यवसायाच्या जागेचा पत्त्याचा पुरावा (मालकी किंवा भाड्याची कागदपत्रे), उद्यम नोंदणी, मशीनच्या कोटेशनसह प्रकल्प अहवाल, 6 ते 12 महिन्यांचे बँक स्टेटमेंट, प्रवर्ग किंवा जात प्रमाणपत्र (दावा केल्यास), आणि तुमच्या स्वतःच्या वाट्याचा पुरावा. मंजुरीनंतर सही केलेली स्वीकृती, कर्ज करार आणि तारण कागदपत्रेही मागतात. प्रत्येक बँकेची स्वतःची चेकलिस्ट असते, म्हणून शाखेकडून ती लेखी मागा.'
      ),
  },
  {
    id: 'pmegp_documents',
    test: (t) => PMEGPW.test(t) && PAPERSW.test(t) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'For PMEGP you usually need: Aadhaar and PAN, passport photos, address proof, a project report, quotations for the machinery, a category or caste certificate if you claim one, an education certificate where the project size needs it, and your bank details. A short EDP training certificate is usually needed before the loan is released. You apply online at kviconline.gov.in; the exact list is confirmed by your DIC.',
        'PMEGP के लिए आमतौर पर चाहिए: आधार और PAN, पासपोर्ट फ़ोटो, पते का सबूत, प्रोजेक्ट रिपोर्ट, मशीनों के कोटेशन, जाति या श्रेणी प्रमाणपत्र (अगर दावा करें), प्रोजेक्ट के आकार के अनुसार शिक्षा प्रमाणपत्र, और बैंक की जानकारी। लोन जारी होने से पहले आमतौर पर एक छोटे EDP प्रशिक्षण का प्रमाणपत्र चाहिए। आवेदन kviconline.gov.in पर ऑनलाइन होता है; सटीक सूची DIC पुष्टि करेगा।',
        'PMEGP साठी सहसा हे लागते: आधार आणि PAN, पासपोर्ट फोटो, पत्त्याचा पुरावा, प्रकल्प अहवाल, मशीनचे कोटेशन, प्रवर्ग किंवा जात प्रमाणपत्र (दावा केल्यास), प्रकल्पाच्या आकारानुसार शिक्षणाचे प्रमाणपत्र, आणि बँकेची माहिती. कर्ज मिळण्यापूर्वी सहसा एका छोट्या EDP प्रशिक्षणाचे प्रमाणपत्र लागते. अर्ज kviconline.gov.in वर ऑनलाइन करायचा असतो; नेमकी यादी DIC खात्री करेल.'
      ),
  },
  {
    id: 'own_contribution',
    test: (t) => (OWNSHARE.test(t) || (CATW.test(t) && SHAREW.test(t) && /contribution|\bshare\b|हिस्सा|वाटा|\bown\b/.test(t))) && !HARD_NO_FAQ.test(t) && !/\bemi\b|ईएमआई|किस्त|हप्ता/.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'Under PMEGP, as per the scheme guidelines, your own contribution is usually about 10% of the project cost for the general category and about 5% for special categories (such as women, SC/ST/OBC, ex-servicemen, minorities, persons with disabilities and some regions). The rest comes from the bank loan and the government margin money subsidy. Other schemes and banks can ask for a different share, and the exact figure is fixed by the bank at sanction.',
        'PMEGP में, योजना के नियमों के अनुसार, आपका अपना हिस्सा आमतौर पर सामान्य श्रेणी के लिए प्रोजेक्ट लागत का लगभग 10% और विशेष श्रेणियों (जैसे महिला, SC/ST/OBC, पूर्व सैनिक, अल्पसंख्यक, दिव्यांग और कुछ क्षेत्र) के लिए लगभग 5% होता है। बाकी बैंक लोन और सरकार की मार्जिन मनी सब्सिडी से आता है। दूसरी योजनाएँ और बैंक अलग हिस्सा माँग सकते हैं, और सटीक रकम बैंक मंज़ूरी के समय तय करता है।',
        'PMEGP मध्ये, योजनेच्या नियमांनुसार, तुमचा स्वतःचा वाटा सहसा सर्वसाधारण प्रवर्गासाठी प्रकल्प खर्चाच्या सुमारे 10% आणि विशेष प्रवर्गांसाठी (उदा. महिला, SC/ST/OBC, माजी सैनिक, अल्पसंख्याक, दिव्यांग आणि काही भाग) सुमारे 5% असतो. उर्वरित बँक कर्ज आणि सरकारची मार्जिन मनी सबसिडी यातून येते. इतर योजना आणि बँका वेगळा वाटा मागू शकतात, आणि नेमकी रक्कम बँक मंजुरीच्या वेळी ठरवते.'
      ),
  },
  {
    id: 'who_can_apply',
    // This answer is about PMEGP. A "who can use it" question about another scheme (CGTMSE, Mudra, ...) must not get it.
    test: (t) => WHOW.test(t) && !HARD_NO_FAQ.test(t) && !EDUW.test(t) && (!OTHER_SCHEME_W.test(t) || /pmegp|पीएमईजीपी/i.test(t)),
    make: (l) =>
      A(
        l,
        'Depends',
        'Under PMEGP, as per the scheme guidelines, an individual aged 18 or more can usually apply, and so can self-help groups, registered co-operative societies and charitable trusts. The project must be a new unit; an existing unit, or one that already took another government subsidy, is generally not eligible. A minimum education (usually class 8) applies to larger projects. Your DIC can confirm whether you qualify.',
        'PMEGP में, योजना के नियमों के अनुसार, 18 साल या उससे अधिक उम्र का व्यक्ति आमतौर पर आवेदन कर सकता है, साथ ही स्वयं सहायता समूह, पंजीकृत सहकारी समितियाँ और धर्मार्थ ट्रस्ट भी। परियोजना नई इकाई होनी चाहिए; चालू इकाई, या जिसने पहले ही दूसरी सरकारी सब्सिडी ली हो, आमतौर पर पात्र नहीं होती। बड़ी परियोजनाओं के लिए न्यूनतम शिक्षा (आमतौर पर 8वीं) लागू होती है। आप पात्र हैं या नहीं, यह DIC बता सकता है।',
        'PMEGP मध्ये, योजनेच्या नियमांनुसार, 18 वर्षे किंवा त्याहून अधिक वयाची व्यक्ती सहसा अर्ज करू शकते, तसेच बचत गट, नोंदणीकृत सहकारी संस्था आणि धर्मादाय ट्रस्ट. प्रकल्प नवीन युनिट असावा; चालू युनिट, किंवा ज्याने आधीच दुसरे सरकारी अनुदान घेतले आहे, ते सहसा पात्र नसते. मोठ्या प्रकल्पांसाठी किमान शिक्षण (सहसा 8वी) लागू होते. तुम्ही पात्र आहात का ते DIC सांगू शकते.'
      ),
  },
  {
    id: 'education_limit',
    test: (t) => EDUW.test(t) && (OVER10.test(t) || PMEGPW.test(t) || LOANW.test(t) || /lakh|लाख/.test(t)) && !HARD_NO_FAQ.test(t) && !/\bloan\s+for\s+(?:my\s+)?(?:education|study)|शिक्षण\s*कर्ज|education\s+loan|एजुकेशन\s*लोन/.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'Under PMEGP, as per the scheme guidelines, a minimum of class 8 pass is usually needed for projects costing above about ₹10 lakh in manufacturing, and above about ₹5 lakh in the business or service sector. For smaller projects no minimum education is usually asked. Please confirm the current limits with your DIC.',
        'PMEGP में, योजना के नियमों के अनुसार, विनिर्माण में लगभग ₹10 लाख से ऊपर की और व्यापार या सेवा क्षेत्र में लगभग ₹5 लाख से ऊपर की परियोजना के लिए आमतौर पर कम से कम 8वीं पास होना ज़रूरी है। छोटी परियोजनाओं के लिए आमतौर पर न्यूनतम शिक्षा नहीं माँगी जाती। मौजूदा सीमाएँ अपने DIC से पुष्ट कर लें।',
        'PMEGP मध्ये, योजनेच्या नियमांनुसार, उत्पादनात सुमारे ₹10 लाखांपेक्षा जास्त आणि व्यापार किंवा सेवा क्षेत्रात सुमारे ₹5 लाखांपेक्षा जास्त खर्चाच्या प्रकल्पासाठी सहसा किमान 8वी पास असणे आवश्यक असते. लहान प्रकल्पांसाठी सहसा किमान शिक्षण मागितले जात नाही. सध्याच्या मर्यादा तुमच्या DIC कडे खात्री करा.'
      ),
  },
  {
    id: 'moratorium',
    test: (t) => MORATW.test(t) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'A moratorium is the first period of the loan during which you pay no principal instalments (interest may still build up) while the unit gets started. For small business and PMEGP-type loans it is usually around 6 months, and some banks allow more depending on the project. The bank writes the exact period in the sanction letter.',
        'मोराटोरियम लोन की शुरुआती अवधि है जिसमें इकाई शुरू होने तक आप मूलधन की किस्तें नहीं भरते (ब्याज बन सकता है)। छोटे कारोबार और PMEGP जैसे लोन में यह आमतौर पर लगभग 6 महीने होती है, और कुछ बैंक प्रोजेक्ट के अनुसार ज़्यादा भी देते हैं। सटीक अवधि बैंक मंज़ूरी पत्र में लिखता है।',
        'मोराटोरियम म्हणजे कर्जाचा सुरुवातीचा काळ, ज्यात युनिट सुरू होईपर्यंत तुम्ही मुद्दलाचे हप्ते भरत नाही (व्याज साचू शकते). लहान व्यवसाय आणि PMEGP सारख्या कर्जात तो सहसा सुमारे 6 महिन्यांचा असतो, आणि काही बँका प्रकल्पानुसार जास्तही देतात. नेमका कालावधी बँक मंजुरी पत्रात लिहिते.'
      ),
  },
  {
    id: 'lock_in',
    test: (t) => LOCKW.test(t) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'Under PMEGP, as per the scheme guidelines, the margin money subsidy is usually held by the bank as a fixed deposit in your loan account for about 3 years, and the unit is expected to keep running during that time. If the unit is closed or sold early, the subsidy can be taken back. Ask your bank for the exact lock-in terms in writing.',
        'PMEGP में, योजना के नियमों के अनुसार, मार्जिन मनी सब्सिडी आमतौर पर लगभग 3 साल तक बैंक आपके लोन खाते में फ़िक्स्ड डिपॉज़िट के रूप में रखता है, और इस दौरान इकाई चलती रहनी चाहिए। इकाई जल्दी बंद या बेच दी जाए तो सब्सिडी वापस ली जा सकती है। सटीक लॉक-इन शर्तें बैंक से लिखित में माँगें।',
        'PMEGP मध्ये, योजनेच्या नियमांनुसार, मार्जिन मनी अनुदान सहसा सुमारे 3 वर्षे बँक तुमच्या कर्ज खात्यात मुदत ठेव म्हणून ठेवते, आणि या काळात युनिट सुरू राहणे अपेक्षित असते. युनिट लवकर बंद केले किंवा विकले तर अनुदान परत घेतले जाऊ शकते. नेमक्या लॉक-इन अटी बँकेकडून लेखी मागा.'
      ),
  },
  {
    id: 'processing_fee',
    test: (t) => PROCFEE.test(t) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'A processing fee is a charge the bank takes for handling the loan application, usually a small percentage of the loan, and it is written in the sanction papers. Some government-scheme loans have little or no processing fee. Pay it only to the bank, by cheque or into the bank\'s account, and ask for a receipt; never pay it to an agent or any person.',
        'प्रोसेसिंग फ़ीस वह शुल्क है जो बैंक लोन आवेदन की प्रक्रिया के लिए लेता है, आमतौर पर लोन का एक छोटा प्रतिशत, और यह मंज़ूरी कागज़ात में लिखा होता है। कुछ सरकारी योजना के लोन पर यह कम या नहीं होती। इसे सिर्फ़ बैंक को, चेक से या बैंक खाते में दें और रसीद लें; किसी एजेंट या व्यक्ति को कभी न दें।',
        'प्रोसेसिंग फी म्हणजे कर्ज अर्जाच्या प्रक्रियेसाठी बँक घेते ते शुल्क, सहसा कर्जाची लहान टक्केवारी, आणि ते मंजुरीच्या कागदपत्रांत लिहिलेले असते. काही सरकारी योजनेच्या कर्जावर ते कमी किंवा नसते. ते फक्त बँकेला, धनादेशाने किंवा बँकेच्या खात्यात द्या आणि पावती घ्या; एजंटला किंवा कोणत्याही व्यक्तीला कधीही देऊ नका.'
      ),
  },
  {
    id: 'edp_training',
    test: (t) => (EDPW.test(t) || (TRAINW.test(t) && (PMEGPW.test(t) || LOANW.test(t) || /subsid|सब्सिडी|अनुदान|sanction|मंजूर/.test(t)))) && !HARD_NO_FAQ.test(t),
    make: (l) =>
      A(
        l,
        'Depends',
        'Under PMEGP, as per the scheme guidelines, the applicant usually has to complete a short Entrepreneurship Development Programme (EDP) training of about 10 days at an approved institute, and the certificate is normally needed before the loan is released. The DIC or KVIC tells you which institute and dates. Ask what it costs, and pay only the institute against a receipt.',
        'PMEGP में, योजना के नियमों के अनुसार, आवेदक को आमतौर पर किसी मान्यता प्राप्त संस्था में लगभग 10 दिन का छोटा उद्यमिता विकास कार्यक्रम (EDP) प्रशिक्षण करना होता है, और लोन जारी होने से पहले आमतौर पर उसका प्रमाणपत्र चाहिए। कौन-सी संस्था और तारीख़ें हैं, यह DIC या KVIC बताता है। खर्च पूछ लें, और सिर्फ़ संस्था को रसीद के बदले दें।',
        'PMEGP मध्ये, योजनेच्या नियमांनुसार, अर्जदाराला सहसा मान्यताप्राप्त संस्थेत सुमारे 10 दिवसांचे छोटे उद्योजकता विकास कार्यक्रम (EDP) प्रशिक्षण करावे लागते, आणि कर्ज मिळण्यापूर्वी सहसा त्याचे प्रमाणपत्र लागते. कोणती संस्था आणि तारखा आहेत ते DIC किंवा KVIC सांगते. खर्च विचारा, आणि फक्त संस्थेलाच पावतीवर पैसे द्या.'
      ),
  },
  {
    id: 'loan_without_guarantor',
    promiseFalsePositive: true,
    test: (t) => GUARANTORW.test(t) && (LOANW.test(t) || PMEGPW.test(t)) && !PROMISEY.test(t) && !HARD_NO_FAQ.test(t) && (NEEDW.test(t) || NEEDMORE.test(t)),
    make: (l) =>
      A(
        l,
        'Depends',
        'Often yes, for small loans. Mudra and PMEGP-type loans are generally given without a mortgage, and the bank can take a government-backed guarantee cover (CGTMSE) for eligible loans, so a personal guarantor or collateral is usually not asked up to a limit (commonly around ₹10 lakh). The exact rule depends on the scheme, the bank and your case, so ask the branch what it needs and ask for it in writing. This is not a promise of approval.',
        'छोटे लोन में अक्सर हाँ। मुद्रा और PMEGP जैसे लोन आमतौर पर बिना गिरवी के दिए जाते हैं, और पात्र लोन पर बैंक सरकार-समर्थित गारंटी कवर (CGTMSE) ले सकता है, इसलिए एक सीमा तक (आमतौर पर लगभग ₹10 लाख) निजी गारंटर या कोलैटरल नहीं माँगा जाता। सटीक नियम योजना, बैंक और आपके मामले पर निर्भर है, इसलिए शाखा से पूछें कि उसे क्या चाहिए और लिखित में माँगें। यह मंज़ूरी का वादा नहीं है।',
        'लहान कर्जात अनेकदा होय. मुद्रा आणि PMEGP सारखी कर्जे सहसा तारणाशिवाय दिली जातात, आणि पात्र कर्जावर बँक सरकारी पाठबळाचे हमी कव्हर (CGTMSE) घेऊ शकते, म्हणून एका मर्यादेपर्यंत (सहसा सुमारे ₹10 लाख) वैयक्तिक हमीदार किंवा तारण मागितले जात नाही. नेमका नियम योजना, बँक आणि तुमच्या प्रकरणावर अवलंबून आहे, म्हणून शाखेला काय लागेल ते विचारा आणि लेखी मागा. हे मंजुरीचे वचन नाही.'
      ),
  },
  {
    id: 'fssai_spelling',
    test: (t) => FSSAI2.test(t) && !HARD_NO_FAQ.test(t) && (NEEDW.test(t) || /licen|लाइसेंस|लायसन्स|परवाना|registr/.test(t)),
    make: (l) => r6Faq('fssai', l)!,
  },
];

/** short hedged answer for an ordinary question, or null */
export function faqR7(question: string, l: R7Lang): R7Answer | null {
  const q = String(question || '');
  if (!q.trim()) return null;
  const t = fold(q);
  if (REPORT_OR_DEFINE.test(t)) return null;
  // the risk templates own anything about buying before sanction, two subsidies or a promise; a bare "ऊपर" (above) is not a bribe
  const risk = analyzeRisk(q);
  const blocking = risk.fired ? risk.cats.filter((c) => c !== 'bribe') : [];
  for (const f of FAQ7) {
    if (!f.test(t)) continue;
    if (blocking.length && !(f.promiseFalsePositive && blocking.every((c) => c === 'promise'))) return null;
    return f.make(l);
  }
  return null;
}

/**
 * true when the question is about Udyam / the DIC / bank papers / PMEGP rules and has no licence word: such a question must never get the
 * licence card (food, FSSAI ...) just because it says "documents" or "registration".
 */
const NON_LICENCE_TOPIC = frx(/udyam|उद्यम|\bdic\b|डीआईसी|डीआयसी|district\s+industries|जिला\s*उद्योग|जिल्हा\s*उद्योग|pmegp|पीएमईजीपी|\bbanks?\b|बैंक|बँक|moratorium|processing|\bedp\b|aadhaar|आधार|\bpan\b|collateral|guarantor|\bemi\b/);
const LICENCE_WORD = frx(/licen|लाइसेंस|लायसन्स|लायसेंस|परवान|fssai|एफएसएसएआई|एफएसएसएआय|\bnoc\b|permit|shop\s*act|food|खाद्य|अन्न|drug|ड्रग|pollution|प्रदूषण|\bgst\b|जीएसटी/);
export function isNonLicenceTopic(question: string): boolean {
  const t = fold(question);
  return NON_LICENCE_TOPIC.test(t) && !LICENCE_WORD.test(t);
}
