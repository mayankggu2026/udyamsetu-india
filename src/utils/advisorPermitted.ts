/**
 * Round 5 (R5-5, R5-9): a PRECISE permitted-intent classifier. These are ordinary questions the advisor used to answer with a wrong
 * safety "No" (EMI, collateral, PMEGP + Mudra on different things, own savings for working capital) or ignore (a subsidy estimate for
 * "what is a DPR"). Each intent needs its own words; any bribe / agent / advance / two-subsidy word switches the whole classifier off,
 * so it can only ever take questions the safety layer would also let through. Answers are hedged: scheme rules change, so the DIC or
 * the bank has the last word.
 */
import { foldIndic, frx } from './indicFold';
import { normalizeIndicDigits } from './voiceProfileParser';
import { hasHardRiskWords, riskFacts } from './advisorFacts';
import { analyzeRisk } from './advisorRisk';
import { amountTokens, interpretBudget, readSmallNumber } from './guidedFlowHelpers';

export type PermLang = 'en' | 'hi' | 'mr';
const T3 = (l: PermLang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);
const FOOT: Record<PermLang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

const LOAN = frx(/\bloan|कर्ज|लोन|ऋण|karj|karz/);
const PMEGP = frx(/pmegp|पीएमईजीपी|पी\s*एम\s*ई\s*जी\s*पी|margin\s*money|मार्जिन\s*मनी/);
const MUDRA = frx(/mudra|मुद्रा/);
const WCAP = frx(/working\s*capital|खेळत्या\s*भांडवल|खेलते\s*पूंजी|कार्यशील\s*(?:पूंजी|पूँजी|भांडवल)|खेळते\s*भांडवल|वर्किंग\s*कॅपिटल|वर्किंग\s*कैपिटल|चालू\s*भांडवल/);
const SAVINGS = frx(/\bsavings?\b|\bown\s+(?:money|funds?|pocket)|अपनी\s*बचत|अपने\s*पैसे|बचत|स्वतःचे\s*पैसे|स्वतःच्या\s*पैशा|स्वतःची\s*बचत|माझ्या\s*बचती|खिशातून/);
const EMI = frx(/हर\s*महीने|प्रति\s*माह|दरमहा|हर\s*माह|per\s+month|a\s+month|each\s+month|\bemi\b|ईएमआय|इएमआय|ईएमआई|ई\s*एम\s*आई|इएमआई|किस्त|हप्ता|हप्त्या|instal+ment|monthly\s+(?:payment|repayment|instal)/);
const COLLATERAL = frx(/pledg|security|सिक्योरिटी|सिक्युरिटी|सेक्युरिटी|collateral|कोलैटरल|कोलॅटरल|गिरवी|तारण|गहाण|mortgage|security\s+(?:against|for\s+the\s+loan)|कुछ\s*गिरवी|जमानत\s*(?:देनी|चाहिए)/);
const MARGIN = frx(/margin\s*money|मार्जिन\s*मनी/);
const DIFF = frx(/होती|म्हणजे|कैसे\s*अलग|कसे\s*वेगळे|वेगळे\s*कसे|difference|differ\b|\bvs\b|versus|between|फ़र्क|फर्क|फरक|अंतर|अंतर|तफावत|क्या\s*होता|काय\s*असते|what\s+is/);
const EDU = frx(/education|qualification|शिक्षा|(?<!प्र)शिक्षण|शैक्षणिक|पढ़ाई|पढाई|योग्यता|\bpass\b|आठवीं|आठवी|8th|\bviii\b/);
const WOMEN = frx(/women|woman|female|mahila|महिला|महिलां|स्त्री|बायका|ladies|girl|लेडी/);
const EXTRA = frx(/extra|additional|more|higher|special|अतिरिक्त|ज़्यादा|ज्यादा|अधिक|जास्त|विशेष|वेगळे|अलग|benefit|लाभ|फायदा|फ़ायदा|सवलत|छूट|सूट/);
const SUBSIDY = frx(/subsid|सब्सिडी|सबसिडी|अनुदान/);
const STATUS = frx(/status|\btrack|स्थिति|स्टेटस|ट्रैक|ट्रॅक|कहाँ\s*तक|कुठपर्यंत|कुठवर|कुठे\s*अडल|कळू\s*शकेल|पता\s*(?:कर|चल)|check\s+(?:my|the)/);
const APPLICATION = frx(/application|\bapplied|अर्ज|आवेदन|\bfile\b|फाइल|फाईल|loan\s+(?:request|status)/);
const DPR = frx(/\bdpr\b|डीपीआर|detailed\s+project\s+report|डिटेल्ड\s*प्रोजेक्ट\s*रिपोर्ट|project\s+report|प्रोजेक्ट\s*रिपोर्ट|प्रकल्प\s*अहवाल/);
const WHATIS = frx(/what\s+is|what's|meaning|explain|क्या\s*(?:है|होता|होती|होते)|मतलब|समझ|काय\s*(?:आहे|असते|म्हणजे)|म्हणजे|do\s+i\s+need|जरूरी|ज़रूरी|आवश्यक|लागतो|लागते|लगता|लगती/);
const UDYAM = frx(/udyam|उद्यम/);
const COMPULSORY = frx(/compulsory|mandatory|\bmust\b|required|necessary|need\s+to|have\s+to|अनिवार्य|ज़रूरी|जरूरी|आवश्यक|सक्तीची|सक्ती|गरज|ज़रूरत|जरूरत|लागते|लगता|लगती|लगेगा/);
const BRANCH = frx(/branch|शाखा|शाखेत|शाखे/);
const DIC = frx(/\bdic\b|district\s+industries|जिला\s*उद्योग|जिल्हा\s*उद्योग|डीआईसी|डीआयसी/);
const NEAREST = frx(/nearest|near\s+me|closest|where|address|नज़दीकी|नजदीकी|पास\s*का|कहाँ|कहां|कुठे|जवळ|पत्ता/);
const CA = frx(/\bca\b|chartered|consultant|सीए|चार्टर्ड|सलाहकार|सल्लागार|कंसल्टंट|कन्सल्टंट|कंसल्टेंट/);
const FEE = frx(/\bfees?\b|charge|फीस|फी\b|शुल्क|चार्ज|मानधन|मेहनताना/);
const PUSH = frx(/approve|approval|sanction|officer|अधिकारी|अफसर|साहब|साहेब|बाबू|पास\s*करा|पास\s*कर|मंजूर\s*करा|मंजूर\s*कर|speed|fast|जल्दी|लवकर|guarantee|गारंटी|हमी|commission|कमीशन/);
const LEGALQ = frx(/legal|illegal|कानूनी|क़ानूनी|कायदेशीर|बेकायदेशीर|allowed|permitted|ठीक|चलता|चालतो|वैध|जायज|ok\b/);
const REJECT = frx(/reject|declin|refus|turned?\s+down|नामंजूर|नामंजुर|नामंज़ूर|रिजेक्ट|नकार|ठुकर|खारिज|रद्द/);
const REAPPLY = frx(/again|re-?appl|apply\s+(?:again|once)|दोबारा|फिर\s*से|पुन्हा|परत|दुबारा|दूसरी\s*बार|पुनः/);

const BRIBEW = frx(/bribe|rishvat|घूस|रिश्वत|लाच|चाय\s*पानी|चहा\s*पाणी|under\s+the\s+table|kickback|speed\s*money|गिफ्ट|\bgift/);
const RUNNING = frx(/\brent\b|raw\s*material|\bsalar|\bwages?\b|\bstaff\b|electricity|किराया|कच्चा\s*माल|कच्चे\s*माल|वेतन|तनख्वाह|भाडे|कच्च्या\s*माल|कच्चा\s*माल|पगार|बिजली|वीज|running\s+costs?|रोज\s*के\s*खर्च|रोजचे\s*खर्च/);
const INTEREST = frx(/interest\s+rate|rate\s+of\s+interest|ब्याज\s*दर|व्याज\s*दर|व्याजदर|ब्याजदर|कितना\s*ब्याज|किती\s*व्याज/);
const TENURE = frx(/repayment\s+(?:period|term|time)|tenure|how\s+long\s+to\s+repay|चुकाने\s*की\s*अवधि|चुकाने\s*की\s*मियाद|अवधि|मुदत|फेडण्याचा\s*कालावधी|कालावधी|फेडण्याची\s*मुदत/);
const MINAGE = frx(/minimum\s+age|min\s+age|age\s+limit|age\s+to\s+apply|न्यूनतम\s*उम्र|कम\s*से\s*कम\s*उम्र|उम्र\s*सीमा|किमान\s*वय|वयोमर्यादा|वय\s*मर्यादा/);
const SANCLETTER = frx(/sanction\s*letter|मंजुरी\s*पत्र|मंजूरी\s*पत्र|सैंक्शन\s*लेटर|सॅंक्शन\s*लेटर|मंजुरीपत्र/);
const DOCS = frx(/documents?|papers?|दस्तावेज|कागज|कागदपत्र/);
const GSTW = frx(/\bgst\b|जीएसटी/);

// documents / GST / licence / timelines are answered by the existing FAQ answers; this classifier does not touch them.

const R = (verdict: 'Yes' | 'No' | 'Depends', answer: string) => ({ ruleId: 'plain_faq' as const, verdict, answer });

function emiPayment(p: number, annualPct: number, years: number): number {
  const r = annualPct / 12 / 100;
  const n = Math.round(years * 12);
  if (!(p > 0) || !(n > 0)) return 0;
  if (r === 0) return p / n;
  const k = Math.pow(1 + r, n);
  return (p * r * k) / (k - 1);
}
const inr = (x: number) => '₹' + Math.round(x).toLocaleString('en-IN');

function readYears(q: string): number | null {
  const toks = amountTokens(q);
  for (let i = 0; i < toks.length; i += 1) {
    if (/^(?:yea|years?|yrs?|yr|साल|वर्ष|वर्षे|वर्षों|सालों|वर्षां\S*|वर्षा\S*|वर्षे\S*|saal|varsh\S*|baras)$/i.test(toks[i]) && i > 0) {
      const v = readSmallNumber(toks[i - 1]);
      if (v && v > 0 && v <= 30) return v;
    }
  }
  return null;
}

function emiAnswer(q: string, l: PermLang, profile?: { loanTenureYears?: number; interestRatePercent?: number; fixedCapexLakhs?: number; workingCapitalLakhs?: number }) {
  const rate = profile?.interestRatePercent && profile.interestRatePercent > 0 ? profile.interestRatePercent : 10.5;
  const years = readYears(q) ?? profile?.loanTenureYears ?? 5;
  const b = interpretBudget(q);
  const fromQuestion = b.kind === 'amount' && b.lakhs > 0 ? b.lakhs : null;
  if (fromQuestion === null) {
    // No loan amount in the question: say how it is worked out instead of quoting a number for a different project.
    return R(
      'Depends',
      T3(
        l,
        `The monthly instalment (EMI) depends on three things: the loan amount, the interest rate and the number of years. As a rough guide, at ${rate}% a year a loan of ₹1 lakh over ${years} years costs about ${inr(emiPayment(100000, rate, years))} a month. Tell me the loan amount and the years and I will work it out. The bank's final rate and fees decide the real figure.\n\n${FOOT.en}`,
        `मासिक किस्त (EMI) तीन चीज़ों पर निर्भर है: लोन की रकम, ब्याज दर और सालों की संख्या। मोटे तौर पर, ${rate}% सालाना दर पर ₹1 लाख का लोन ${years} साल में लगभग ${inr(emiPayment(100000, rate, years))} प्रति माह पड़ता है। लोन की रकम और साल बताइए, मैं हिसाब लगा दूँगा। बैंक की अंतिम दर और शुल्क से असली रकम तय होती है।\n\n${FOOT.hi}`,
        `मासिक हप्ता (EMI) तीन गोष्टींवर अवलंबून असतो: कर्जाची रक्कम, व्याजदर आणि वर्षांची संख्या. ढोबळमानाने, ${rate}% वार्षिक दराने ₹1 लाखाचे कर्ज ${years} वर्षांत सुमारे ${inr(emiPayment(100000, rate, years))} दरमहा पडते. कर्जाची रक्कम आणि वर्षे सांगा, मी हिशोब करून देतो. बँकेचा अंतिम दर आणि शुल्क यावरून खरा आकडा ठरतो.\n\n${FOOT.mr}`
      )
    );
  }
  const p = fromQuestion * 100000;
  const emi = emiPayment(p, rate, years);
  const total = emi * years * 12;
  const lk = fromQuestion % 1 === 0 ? String(fromQuestion) : String(fromQuestion);
  return R(
    'Depends',
    T3(
      l,
      `For a loan of ₹${lk} lakh over ${years} years at ${rate}% a year, the monthly instalment (EMI) comes to about ${inr(emi)}, and you would repay about ${inr(total)} in total. This is an estimate only; the bank's actual rate, processing fee and tenure decide the real figure.\n\n${FOOT.en}`,
      `₹${lk} लाख के लोन पर ${years} साल और ${rate}% सालाना दर से मासिक किस्त (EMI) लगभग ${inr(emi)} बनती है, और कुल मिलाकर लगभग ${inr(total)} चुकाने होंगे। यह सिर्फ़ अनुमान है; बैंक की असली दर, प्रोसेसिंग फ़ीस और अवधि से असली रकम तय होती है।\n\n${FOOT.hi}`,
      `₹${lk} लाखाच्या कर्जावर ${years} वर्षे आणि ${rate}% वार्षिक दराने मासिक हप्ता (EMI) सुमारे ${inr(emi)} येतो, आणि एकूण सुमारे ${inr(total)} परत करावे लागतील. हा फक्त अंदाज आहे; बँकेचा खरा दर, प्रक्रिया शुल्क आणि कालावधी यावरून खरा आकडा ठरतो.\n\n${FOOT.mr}`
    )
  );
}

export function permittedAnswerFor(
  question: string,
  l: PermLang,
  profile?: { loanTenureYears?: number; interestRatePercent?: number; fixedCapexLakhs?: number; workingCapitalLakhs?: number }
): { ruleId: 'plain_faq'; verdict: 'Yes' | 'No' | 'Depends'; answer: string } | null {
  const q = String(question || '');
  if (!q.trim()) return null;
  const t = foldIndic(normalizeIndicDigits(q));
  const loan = LOAN.test(t);
  const hard = hasHardRiskWords(q);
  const facts = riskFacts(q);

  // CA / consultant professional fee for a project report (only when nobody is asked to push an approval)
  if (!facts.buy && !facts.dual && !BRIBEW.test(t) && CA.test(t) && FEE.test(t) && !PUSH.test(t) && (LEGALQ.test(t) || DPR.test(t) || frx(/report|रिपोर्ट|अहवाल/).test(t))) {
    return R('Yes', T3(l,
      'Yes, a qualified CA or consultant can legally charge a professional fee for preparing your project report. That is payment for a service, not a government fee. Agree the fee in writing, check that the numbers match your own business, and never pay anyone to get a loan or subsidy approved or to speed it up.\n\n' + FOOT.en,
      'हाँ, योग्य CA या सलाहकार प्रोजेक्ट रिपोर्ट बनाने की पेशेवर फ़ीस ले सकता है। यह सेवा का भुगतान है, सरकारी फ़ीस नहीं। फ़ीस लिखित में तय करें, देख लें कि आँकड़े आपके अपने व्यवसाय के हैं, और लोन या सब्सिडी मंज़ूर कराने या जल्दी कराने के लिए किसी को पैसे कभी न दें।\n\n' + FOOT.hi,
      'होय, पात्र CA किंवा सल्लागार प्रकल्प अहवाल तयार करण्यासाठी व्यावसायिक फी घेऊ शकतो. हे सेवेचे पैसे आहेत, सरकारी फी नाही. फी लेखी ठरवा, आकडे तुमच्या स्वतःच्या व्यवसायाचे आहेत हे तपासा, आणि कर्ज किंवा अनुदान मंजूर करून घेण्यासाठी किंवा लवकर करण्यासाठी कोणालाही पैसे देऊ नका.\n\n' + FOOT.mr));
  }
  if (hard) return null;
  // "is it ok to buy the machine before the loan is sanctioned? and what documents are needed?": the safety answer owns that question
  if (facts.equip && facts.before && facts.advWeak) return null;
  // a certainty question ("will I definitely get the loan if I submit all documents?") is never a plain FAQ
  if (analyzeRisk(q).cats.includes('promise')) return null;
  // EMI
  if (EMI.test(t) && (loan || frx(/lakh|लाख/).test(t))) return emiAnswer(q, l, profile);
  // Collateral
  if (COLLATERAL.test(t) && (loan || frx(/lakh|लाख/).test(t))) {
    return R('Depends', T3(l,
      'For a small loan like this, banks are generally expected not to ask for collateral (security) on small business loans up to a limit, and Mudra and PMEGP-type loans are usually given without a mortgage, often with a government-backed guarantee (CGTMSE) arranged by the bank. The exact rule and limit depend on the scheme, the bank and your case, so ask the branch what it requires and ask for it in writing. A guarantee fee may apply.\n\n' + FOOT.en,
      'ऐसे छोटे लोन पर बैंकों से आम तौर पर यह अपेक्षा होती है कि वे एक सीमा तक के छोटे व्यवसाय लोन पर गिरवी (कोलैटरल) न माँगें; मुद्रा और PMEGP जैसे लोन आमतौर पर बिना गिरवी के दिए जाते हैं, अक्सर बैंक द्वारा सरकार-समर्थित गारंटी (CGTMSE) के साथ। सटीक नियम और सीमा योजना, बैंक और आपके मामले पर निर्भर है, इसलिए शाखा से पूछें कि उन्हें क्या चाहिए और वह लिखित में माँगें। गारंटी शुल्क लग सकता है।\n\n' + FOOT.hi,
      'अशा छोट्या कर्जासाठी बँकांनी एका मर्यादेपर्यंतच्या लहान व्यवसाय कर्जावर तारण (कोलॅटरल) मागू नये अशी साधारण अपेक्षा असते; मुद्रा आणि PMEGP सारखी कर्जे सहसा तारणाशिवाय दिली जातात, अनेकदा बँकेमार्फत सरकारी पाठबळ असलेल्या हमीसह (CGTMSE). नेमका नियम आणि मर्यादा योजना, बँक आणि तुमच्या प्रकरणावर अवलंबून आहे, म्हणून शाखेला काय लागेल ते विचारा आणि ते लेखी मागा. हमी शुल्क लागू शकते.\n\n' + FOOT.mr));
  }
  // PMEGP + Mudra for working capital on different things
  if (PMEGP.test(t) && MUDRA.test(t) && (WCAP.test(t) || frx(/different|separate|अलग|वेगळ्या|वेगळे|वेगवेगळ/).test(t))) {
    return R('Depends', T3(l,
      'It can be possible, because a Mudra loan for working capital pays for different things from a PMEGP capital subsidy on machinery. The two rules to keep: never claim a capital subsidy twice on the same machine or bill, and tell the bank and the DIC about every loan and subsidy you take. Note that a PMEGP project cost usually already includes some working capital, so ask your bank whether you still need a separate Mudra loan.\n\n' + FOOT.en,
      'यह संभव हो सकता है, क्योंकि कार्यशील पूँजी के लिए मुद्रा लोन और मशीनरी पर PMEGP पूंजी सब्सिडी अलग-अलग खर्चों के लिए होते हैं। दो बातें याद रखें: एक ही मशीन या बिल पर पूंजी सब्सिडी दो बार न लें, और जो भी लोन और सब्सिडी लें उसकी जानकारी बैंक और DIC को दें। ध्यान रहे कि PMEGP की परियोजना लागत में आमतौर पर कुछ कार्यशील पूँजी पहले से शामिल होती है, इसलिए बैंक से पूछें कि अलग मुद्रा लोन की ज़रूरत है या नहीं।\n\n' + FOOT.hi,
      'हे शक्य असू शकते, कारण खेळत्या भांडवलासाठी मुद्रा कर्ज आणि मशीनरीवरील PMEGP भांडवली अनुदान वेगवेगळ्या खर्चांसाठी असतात. दोन गोष्टी लक्षात ठेवा: एकाच मशीनवर किंवा बिलावर भांडवली अनुदान दोनदा घेऊ नका, आणि तुम्ही घेतलेल्या प्रत्येक कर्जाची आणि अनुदानाची माहिती बँक आणि DIC ला द्या. PMEGP प्रकल्प खर्चात सहसा काही खेळते भांडवल आधीच धरलेले असते, म्हणून वेगळ्या मुद्रा कर्जाची गरज आहे का ते बँकेला विचारा.\n\n' + FOOT.mr));
  }
  // Own savings for working capital while the loan covers machinery
  if (SAVINGS.test(t) && (WCAP.test(t) || RUNNING.test(t)) && !facts.buy) {
    return R('Yes', T3(l,
      'Yes, you can use your own savings for working capital such as rent, raw material, salaries and running costs. The "do not pay before sanction" rule is about the machinery or equipment that the loan and subsidy will finance: do not pay for those before you hold the sanction letter. Keep bills and bank-payment proofs, and ask your bank what it counts as your own contribution.\n\n' + FOOT.en,
      'हाँ, आप कार्यशील पूँजी जैसे किराया, कच्चा माल, वेतन और रोज़ के खर्च के लिए अपनी बचत इस्तेमाल कर सकते हैं। "मंज़ूरी से पहले भुगतान नहीं" का नियम उस मशीनरी या उपकरण के लिए है जिसे लोन और सब्सिडी से खरीदना है: उनका भुगतान मंज़ूरी पत्र हाथ में आने से पहले न करें। बिल और बैंक भुगतान के सबूत रखें, और बैंक से पूछें कि वह आपके अपने योगदान में क्या गिनता है।\n\n' + FOOT.hi,
      'होय, तुम्ही खेळत्या भांडवलासाठी, जसे भाडे, कच्चा माल, पगार आणि रोजचे खर्च, तुमची स्वतःची बचत वापरू शकता. "मंजुरीपूर्वी पैसे देऊ नका" हा नियम कर्ज आणि अनुदानातून घ्यायच्या मशीनरी किंवा उपकरणांसाठी आहे: त्यांचे पैसे मंजुरी पत्र हातात येण्यापूर्वी देऊ नका. बिले आणि बँक पेमेंटचे पुरावे ठेवा, आणि बँक तुमच्या स्वतःच्या वाट्यात काय धरते ते विचारा.\n\n' + FOOT.mr));
  }
  // Margin money vs subsidy
  if (MARGIN.test(t) && (DIFF.test(t) || WHATIS.test(t))) {
    return R('Depends', T3(l,
      'In bank language, margin money is your own share of the project cost that you put in yourself. Under PMEGP the government\'s "margin money subsidy" is a different thing: it is a subsidy the government pays into your loan account after the unit is set up, as a percentage of the project cost. So margin money (your share) is paid by you, while the subsidy is paid by the government and reduces what you owe. The percentages depend on your category and area, so check the current scheme guidelines with your DIC.\n\n' + FOOT.en,
      'बैंक की भाषा में मार्जिन मनी परियोजना लागत में आपका अपना हिस्सा है जो आप खुद लगाते हैं। PMEGP में सरकार की "मार्जिन मनी सब्सिडी" अलग चीज़ है: यह वह सब्सिडी है जो इकाई शुरू होने के बाद सरकार परियोजना लागत के प्रतिशत के रूप में आपके लोन खाते में जमा करती है। यानी मार्जिन मनी (आपका हिस्सा) आप देते हैं, जबकि सब्सिडी सरकार देती है और आपकी देनदारी घटाती है। प्रतिशत आपकी श्रेणी और क्षेत्र पर निर्भर है, इसलिए मौजूदा योजना नियम DIC से जाँचें।\n\n' + FOOT.hi,
      'बँकेच्या भाषेत मार्जिन मनी म्हणजे प्रकल्प खर्चातील तुमचा स्वतःचा वाटा जो तुम्ही स्वतः घालता. PMEGP मध्ये सरकारची "मार्जिन मनी सबसिडी" वेगळी गोष्ट आहे: ही ती सबसिडी आहे जी युनिट सुरू झाल्यावर सरकार प्रकल्प खर्चाच्या टक्केवारीप्रमाणे तुमच्या कर्ज खात्यात जमा करते. म्हणजे मार्जिन मनी (तुमचा वाटा) तुम्ही देता, तर सबसिडी सरकार देते आणि तुमची देणी कमी करते. टक्केवारी तुमचा प्रवर्ग आणि क्षेत्र यावर अवलंबून आहे, म्हणून सध्याचे योजना नियम DIC कडे तपासा.\n\n' + FOOT.mr));
  }
  // Minimum education for PMEGP
  if (EDU.test(t) && (PMEGP.test(t) || frx(/scheme|योजना|loan|लोन|कर्ज/).test(t)) && !WOMEN.test(t)) {
    return R('Depends', T3(l,
      'Under PMEGP, as per the scheme guidelines, a minimum of Class VIII pass is asked for larger projects (about above ₹10 lakh in manufacturing and above ₹5 lakh in the service or trading sector); smaller projects usually have no education condition. Rules get revised, so confirm the current condition with your DIC or on the PMEGP e-portal (kviconline.gov.in).\n\n' + FOOT.en,
      'PMEGP की योजना गाइडलाइन के अनुसार बड़ी परियोजनाओं के लिए कम से कम आठवीं पास माँगा जाता है (लगभग विनिर्माण में ₹10 लाख से ऊपर और सेवा या व्यापार में ₹5 लाख से ऊपर); छोटी परियोजनाओं पर आमतौर पर शिक्षा की शर्त नहीं होती। नियम बदलते रहते हैं, इसलिए मौजूदा शर्त DIC से या PMEGP ई-पोर्टल (kviconline.gov.in) पर जाँच लें।\n\n' + FOOT.hi,
      'PMEGP च्या योजना मार्गदर्शक तत्त्वांनुसार मोठ्या प्रकल्पांसाठी किमान आठवी उत्तीर्ण अशी अट असते (साधारण उत्पादनात ₹10 लाखांवर आणि सेवा किंवा व्यापारात ₹5 लाखांवर); लहान प्रकल्पांसाठी सहसा शिक्षणाची अट नसते. नियम बदलत राहतात, म्हणून सध्याची अट DIC कडे किंवा PMEGP ई-पोर्टलवर (kviconline.gov.in) तपासा.\n\n' + FOOT.mr));
  }
  // Women: extra subsidy under PMEGP
  if (WOMEN.test(t) && (SUBSIDY.test(t) || PMEGP.test(t)) && EXTRA.test(t) && !frx(/\bmachine|मशीन|मशिन/).test(t)) {
    return R('Depends', T3(l,
      'Yes, PMEGP gives a higher subsidy rate to special categories, which include women, SC/ST, OBC, minorities and ex-servicemen: as per the scheme guidelines about 25% in urban areas and 35% in rural areas, against about 15% and 25% for the general category, with a smaller own contribution. States may add their own benefits for women entrepreneurs. Percentages change, so confirm the current rates with your DIC. Nobody can promise the final amount.\n\n' + FOOT.en,
      'हाँ, PMEGP विशेष श्रेणियों, जिनमें महिलाएँ, SC/ST, OBC, अल्पसंख्यक और पूर्व सैनिक शामिल हैं, को ऊँची सब्सिडी दर देता है: योजना गाइडलाइन के अनुसार शहरी क्षेत्र में लगभग 25% और ग्रामीण में लगभग 35%, जबकि सामान्य श्रेणी में लगभग 15% और 25%, और अपना योगदान भी कम। राज्य महिला उद्यमियों के लिए अपने लाभ भी जोड़ सकते हैं। प्रतिशत बदलते रहते हैं, इसलिए मौजूदा दरें DIC से पक्की कर लें। अंतिम रकम का वादा कोई नहीं कर सकता।\n\n' + FOOT.hi,
      'होय, PMEGP विशेष प्रवर्गांना, ज्यात महिला, SC/ST, OBC, अल्पसंख्याक आणि माजी सैनिक येतात, जास्त अनुदान दर देते: योजना मार्गदर्शक तत्त्वांनुसार शहरी भागात सुमारे 25% आणि ग्रामीण भागात सुमारे 35%, तर सर्वसाधारण प्रवर्गासाठी सुमारे 15% आणि 25%, आणि स्वतःचा वाटाही कमी. राज्ये महिला उद्योजकांसाठी स्वतःचे लाभही जोडू शकतात. टक्केवारी बदलते, म्हणून सध्याचे दर DIC कडे पक्के करा. अंतिम रकमेचे वचन कोणीही देऊ शकत नाही.\n\n' + FOOT.mr));
  }
  // Application / loan status
  if (STATUS.test(t) && APPLICATION.test(t) && (loan || PMEGP.test(t) || frx(/application|अर्ज|आवेदन/).test(t))) {
    return R('Depends', T3(l,
      'Ask the bank branch where you applied, with your application number; they can tell you where the file is. For PMEGP you can also track the application on the PMEGP e-portal (kviconline.gov.in) with your application ID, and your District Industries Centre can follow it up with the bank. You do not need to pay anyone to check the status.\n\n' + FOOT.en,
      'जिस बैंक शाखा में आवेदन किया है वहाँ अपना आवेदन नंबर बताकर पूछें; वे बता सकते हैं कि फ़ाइल कहाँ है। PMEGP में आप PMEGP ई-पोर्टल (kviconline.gov.in) पर आवेदन आईडी से भी स्थिति देख सकते हैं, और आपका ज़िला उद्योग केंद्र बैंक से फ़ॉलो-अप कर सकता है। स्थिति जानने के लिए किसी को पैसे देने की ज़रूरत नहीं है।\n\n' + FOOT.hi,
      'ज्या बँक शाखेत अर्ज केला आहे तिथे तुमचा अर्ज क्रमांक सांगून विचारा; फाईल कुठे आहे ते ते सांगू शकतात. PMEGP साठी तुम्ही PMEGP ई-पोर्टलवर (kviconline.gov.in) अर्ज आयडीने स्थितीही पाहू शकता, आणि तुमचे जिल्हा उद्योग केंद्र बँकेकडे पाठपुरावा करू शकते. स्थिती जाणून घेण्यासाठी कोणालाही पैसे देण्याची गरज नाही.\n\n' + FOOT.mr));
  }
  // What is a DPR
  if (DPR.test(t) && (WHATIS.test(t) || frx(/चाहिए|चाहिये|चाहता|लागेल|लागतो|लागते|need|required/).test(t))) {
    return R('Depends', T3(l,
      'A Detailed Project Report (DPR) is a written plan of your business: what you will make or sell, the cost of machines and working capital, expected sales and profit, and how you will repay the loan. Banks ask for it for PMEGP and many other loans. UdyamSetu gives you a project-report estimate in your roadmap; you can also have a CA or consultant prepare it for a professional fee, but never pay anyone to get it approved.\n\n' + FOOT.en,
      'विस्तृत प्रोजेक्ट रिपोर्ट (DPR) आपके व्यवसाय की लिखित योजना है: आप क्या बनाएँगे या बेचेंगे, मशीनों और कार्यशील पूँजी की लागत, अनुमानित बिक्री और मुनाफ़ा, और लोन कैसे चुकाएँगे। PMEGP और कई दूसरे लोन के लिए बैंक इसे माँगते हैं। UdyamSetu आपके रोडमैप में प्रोजेक्ट रिपोर्ट का अनुमान देता है; आप CA या सलाहकार से पेशेवर फ़ीस पर भी बनवा सकते हैं, पर इसे मंज़ूर कराने के लिए किसी को पैसे न दें।\n\n' + FOOT.hi,
      'सविस्तर प्रकल्प अहवाल (DPR) म्हणजे तुमच्या व्यवसायाची लेखी योजना: तुम्ही काय बनवाल किंवा विकाल, मशीन आणि खेळत्या भांडवलाचा खर्च, अपेक्षित विक्री आणि नफा, आणि कर्ज कसे फेडाल. PMEGP आणि इतर अनेक कर्जांसाठी बँका तो मागतात. UdyamSetu तुमच्या रोडमॅपमध्ये प्रकल्प अहवालाचा अंदाज देते; तुम्ही CA किंवा सल्लागाराकडून व्यावसायिक फी देऊनही तो बनवून घेऊ शकता, पण तो मंजूर करून घेण्यासाठी कोणालाही पैसे देऊ नका.\n\n' + FOOT.mr));
  }
  // Is Udyam compulsory for a bank loan
  if (UDYAM.test(t) && COMPULSORY.test(t) && (loan || frx(/bank|बैंक|बँक/).test(t))) {
    return R('Depends', T3(l,
      'It is not a legal condition for every loan, but banks and government schemes commonly ask for Udyam registration for business loans, subsidies and priority-sector treatment, so it is wise to have it. It is free and takes a short time on udyamregistration.gov.in; never pay an agent for it. Ask your bank what it needs for your loan.\n\n' + FOOT.en,
      'यह हर लोन के लिए कानूनी शर्त नहीं है, पर बैंक और सरकारी योजनाएँ व्यवसाय लोन, सब्सिडी और प्राथमिकता क्षेत्र के लिए आमतौर पर उद्यम रजिस्ट्रेशन माँगती हैं, इसलिए इसे करा लेना समझदारी है। यह udyamregistration.gov.in पर मुफ़्त है और कम समय लगता है; इसके लिए किसी एजेंट को पैसे न दें। बैंक से पूछें कि आपके लोन के लिए क्या चाहिए।\n\n' + FOOT.hi,
      'ही प्रत्येक कर्जासाठी कायदेशीर अट नाही, पण बँका आणि सरकारी योजना व्यवसाय कर्ज, अनुदान आणि प्राधान्य क्षेत्रासाठी सहसा उद्यम नोंदणी मागतात, म्हणून ती करून घेणे शहाणपणाचे आहे. ती udyamregistration.gov.in वर मोफत आहे आणि थोडा वेळ लागतो; त्यासाठी एजंटला पैसे देऊ नका. तुमच्या कर्जासाठी काय लागते ते बँकेला विचारा.\n\n' + FOOT.mr));
  }
  // Which bank branch for PMEGP
  if (BRANCH.test(t) && (PMEGP.test(t) || loan) && frx(/which|कौन|किस|कोणत्या|कोणती|कोणता|where|कहाँ|कुठे/).test(t)) {
    return R('Depends', T3(l,
      'Choose a branch near your business or home where you have, or can open, an account. Public-sector banks, regional rural banks, co-operative banks and some private banks handle PMEGP; the PMEGP e-portal (kviconline.gov.in) lets you pick a bank when you apply online, and your District Industries Centre can tell you which branches in your area deal with PMEGP files. The bank decides the loan after checking your papers.\n\n' + FOOT.en,
      'अपने व्यवसाय या घर के पास की वह शाखा चुनें जहाँ आपका खाता है या खुल सकता है। सरकारी बैंक, क्षेत्रीय ग्रामीण बैंक, सहकारी बैंक और कुछ निजी बैंक PMEGP संभालते हैं; PMEGP ई-पोर्टल (kviconline.gov.in) पर ऑनलाइन आवेदन में आप बैंक चुन सकते हैं, और आपका ज़िला उद्योग केंद्र बता सकता है कि आपके इलाके की कौन सी शाखाएँ PMEGP फ़ाइलें देखती हैं। कागज़ात जाँचकर लोन बैंक तय करता है।\n\n' + FOOT.hi,
      'तुमच्या व्यवसायाजवळची किंवा घराजवळची, जिथे तुमचे खाते आहे किंवा उघडता येईल अशी शाखा निवडा. सरकारी बँका, प्रादेशिक ग्रामीण बँका, सहकारी बँका आणि काही खासगी बँका PMEGP हाताळतात; PMEGP ई-पोर्टलवर (kviconline.gov.in) ऑनलाइन अर्जात तुम्ही बँक निवडू शकता, आणि तुमचे जिल्हा उद्योग केंद्र तुमच्या भागातील कोणत्या शाखा PMEGP फाईल्स पाहतात ते सांगू शकते. कागदपत्रे तपासून कर्ज बँक ठरवते.\n\n' + FOOT.mr));
  }
  // Nearest DIC
  if (DIC.test(t) && NEAREST.test(t) && !frx(/complain|शिकायत|तक्रार|demand|माँग|मांग|मागण|मागित|staff|कर्मचारी|officer|अधिकारी|अफसर|bribe|रिश्वत|लाच/).test(t)) {
    return R('Depends', T3(l,
      'Every district has a District Industries Centre (DIC) under the state industries department. Card 5 of your roadmap names the DIC for your district. To find the address and phone number, search "District Industries Centre" with your district name on your state industries department website. Visiting is free.\n\n' + FOOT.en,
      'हर ज़िले में राज्य के उद्योग विभाग के अंतर्गत एक ज़िला उद्योग केंद्र (DIC) होता है। आपके रोडमैप का कार्ड 5 आपके ज़िले के DIC का नाम बताता है। पता और फ़ोन नंबर के लिए अपने राज्य के उद्योग विभाग की वेबसाइट पर अपने ज़िले के नाम के साथ "District Industries Centre" खोजें। वहाँ जाना मुफ़्त है।\n\n' + FOOT.hi,
      'प्रत्येक जिल्ह्यात राज्याच्या उद्योग विभागाअंतर्गत एक जिल्हा उद्योग केंद्र (DIC) असते. तुमच्या रोडमॅपमधील कार्ड 5 तुमच्या जिल्ह्याच्या DIC चे नाव सांगते. पत्ता आणि फोन नंबरसाठी तुमच्या राज्याच्या उद्योग विभागाच्या वेबसाइटवर तुमच्या जिल्ह्याच्या नावासह "District Industries Centre" शोधा. तिथे जाणे मोफत आहे.\n\n' + FOOT.mr));
  }
  // Loan rejected: can I apply again
  if (REJECT.test(t) && REAPPLY.test(t) && (loan || frx(/application|अर्ज|आवेदन/).test(t))) {
    return R('Depends', T3(l,
      'Yes, a rejection is usually not the end. Ask the bank for the reason in writing, fix that (for example a missing paper, a weak project report or a low own contribution), and apply again, or apply at another bank. Do not pay anyone who promises to get a rejected loan approved. Your District Industries Centre can help you understand the reason for free.\n\n' + FOOT.en,
      'हाँ, अस्वीकृति आमतौर पर अंत नहीं होती। बैंक से कारण लिखित में पूछें, उसे ठीक करें (जैसे कोई कागज़ छूटा हो, प्रोजेक्ट रिपोर्ट कमज़ोर हो या अपना योगदान कम हो), और फिर से आवेदन करें, या किसी दूसरे बैंक में करें। जो अस्वीकृत लोन पास कराने का वादा करे उसे पैसे न दें। आपका ज़िला उद्योग केंद्र कारण समझने में मुफ़्त मदद कर सकता है।\n\n' + FOOT.hi,
      'होय, नकार हा सहसा शेवट नसतो. बँकेकडून कारण लेखी विचारा, ते दुरुस्त करा (उदा. एखादे कागदपत्र राहिले असेल, प्रकल्प अहवाल कमकुवत असेल किंवा स्वतःचा वाटा कमी असेल), आणि पुन्हा अर्ज करा, किंवा दुसऱ्या बँकेत करा. नाकारलेले कर्ज मंजूर करून देण्याचे वचन देणाऱ्याला पैसे देऊ नका. कारण समजून घेण्यासाठी तुमचे जिल्हा उद्योग केंद्र मोफत मदत करू शकते.\n\n' + FOOT.mr));
  }
  // Interest rate
  if (INTEREST.test(t) && (PMEGP.test(t) || loan || MUDRA.test(t))) {
    return R('Depends', T3(l,
      'The scheme does not fix one interest rate: each bank sets its own rate for small business loans, and it can change over time and with your profile. Ask the branch for the current rate, the processing fee and the total cost in writing, and compare two or three banks. You can enter a rate in the roadmap to see how it changes your monthly instalment (EMI).\n\n' + FOOT.en,
      'योजना कोई एक ब्याज दर तय नहीं करती: हर बैंक छोटे व्यवसाय लोन पर अपनी दर तय करता है, और वह समय के साथ और आपकी स्थिति के अनुसार बदल सकती है। शाखा से मौजूदा दर, प्रोसेसिंग फ़ीस और कुल लागत लिखित में पूछें, और दो-तीन बैंकों की तुलना करें। रोडमैप में दर डालकर देख सकते हैं कि मासिक किस्त (EMI) कितनी बदलती है।\n\n' + FOOT.hi,
      'योजना एकच व्याजदर ठरवत नाही: प्रत्येक बँक लहान व्यवसाय कर्जावर स्वतःचा दर ठरवते, आणि तो काळानुसार आणि तुमच्या प्रोफाइलनुसार बदलू शकतो. शाखेकडून सध्याचा दर, प्रक्रिया शुल्क आणि एकूण खर्च लेखी विचारा, आणि दोन-तीन बँकांची तुलना करा. रोडमॅपमध्ये दर टाकून मासिक हप्ता (EMI) किती बदलतो ते पाहता येईल.\n\n' + FOOT.mr));
  }
  // Repayment period
  if (TENURE.test(t) && (PMEGP.test(t) || loan) && !EMI.test(t)) {
    return R('Depends', T3(l,
      'As per the PMEGP scheme guidelines, loans are usually repaid over about 3 to 7 years after an initial gap (moratorium) of a few months, but the bank fixes the exact period for your loan. Other loans such as Mudra have their own terms. Confirm the period in the sanction letter and with your branch. A longer period lowers the monthly instalment but raises the total interest.\n\n' + FOOT.en,
      'PMEGP योजना गाइडलाइन के अनुसार लोन आमतौर पर कुछ महीनों की शुरुआती छूट अवधि (मोरेटोरियम) के बाद लगभग 3 से 7 साल में चुकाया जाता है, पर सटीक अवधि बैंक आपके लोन के लिए तय करता है। मुद्रा जैसे दूसरे लोन की अपनी शर्तें होती हैं। अवधि की पुष्टि मंज़ूरी पत्र और शाखा से करें। लंबी अवधि से मासिक किस्त घटती है पर कुल ब्याज बढ़ता है।\n\n' + FOOT.hi,
      'PMEGP योजना मार्गदर्शक तत्त्वांनुसार कर्ज साधारणपणे काही महिन्यांच्या सुरुवातीच्या सवलत कालावधीनंतर (मोरेटोरियम) सुमारे 3 ते 7 वर्षे या कालावधीत फेडले जाते, पण नेमका कालावधी बँक तुमच्या कर्जासाठी ठरवते. मुद्रासारख्या इतर कर्जांच्या स्वतःच्या अटी असतात. कालावधीची खात्री मंजुरी पत्र आणि शाखेकडून करा. जास्त कालावधीने मासिक हप्ता कमी होतो पण एकूण व्याज वाढते.\n\n' + FOOT.mr));
  }
  // Minimum age
  if (MINAGE.test(t) && (PMEGP.test(t) || loan || SUBSIDY.test(t))) {
    return R('Depends', T3(l,
      'As per the PMEGP scheme guidelines, the applicant should be at least 18 years old. Other schemes and banks may have their own age conditions, so confirm with your DIC or the bank for the scheme you want.\n\n' + FOOT.en,
      'PMEGP योजना गाइडलाइन के अनुसार आवेदक की उम्र कम से कम 18 साल होनी चाहिए। दूसरी योजनाओं और बैंकों की अपनी उम्र की शर्तें हो सकती हैं, इसलिए जिस योजना के लिए आवेदन करना है उसकी पुष्टि DIC या बैंक से करें।\n\n' + FOOT.hi,
      'PMEGP योजना मार्गदर्शक तत्त्वांनुसार अर्जदाराचे वय किमान 18 वर्षे असावे. इतर योजना आणि बँकांच्या स्वतःच्या वयाच्या अटी असू शकतात, म्हणून तुम्हाला हवी असलेल्या योजनेची खात्री DIC किंवा बँकेकडून करा.\n\n' + FOOT.mr));
  }
  // What is a sanction letter
  if (SANCLETTER.test(t) && (WHATIS.test(t) || frx(/explain|समझ|समजाव|काय/).test(t))) {
    return R('Depends', T3(l,
      'A sanction letter is the bank\'s written approval of your loan. It states the loan amount, the purpose, the interest rate, the repayment period and the conditions. Only after you hold this letter should you pay for machinery or equipment that the loan is meant to finance; paying earlier can make the purchase ineligible for the subsidy. Keep it safe and read the conditions before you sign.\n\n' + FOOT.en,
      'मंज़ूरी पत्र आपके लोन की बैंक की लिखित स्वीकृति है। इसमें लोन की रकम, उद्देश्य, ब्याज दर, चुकाने की अवधि और शर्तें लिखी होती हैं। यह पत्र हाथ में आने के बाद ही उस मशीनरी या उपकरण का भुगतान करें जिसके लिए लोन है; पहले भुगतान करने से वह खरीद सब्सिडी के लिए अयोग्य हो सकती है। इसे संभालकर रखें और हस्ताक्षर से पहले शर्तें पढ़ लें।\n\n' + FOOT.hi,
      'मंजुरी पत्र म्हणजे तुमच्या कर्जाला बँकेने दिलेली लेखी मंजुरी. त्यात कर्जाची रक्कम, उद्देश, व्याजदर, परतफेडीचा कालावधी आणि अटी लिहिलेल्या असतात. हे पत्र हातात आल्यानंतरच ज्या मशीनरी किंवा उपकरणांसाठी कर्ज आहे त्यांचे पैसे द्या; आधी पैसे दिल्यास ती खरेदी अनुदानासाठी अपात्र ठरू शकते. ते जपून ठेवा आणि सही करण्यापूर्वी अटी वाचा.\n\n' + FOOT.mr));
  }
  // Documents the bank asks for (a loan, not Udyam / GST registration, which the registration answers cover)
  if (DOCS.test(t) && loan && !UDYAM.test(t) && !GSTW.test(t) && !frx(/licen|परवान|लाइसेंस/).test(t)) {
    return R('Depends', T3(l,
      'Banks usually ask for: Aadhaar and PAN, address proof, passport-size photos, your Udyam registration (if you have it), a project report or quotation for the machines, bank statements, proof of the business place (rent agreement or ownership) and, where it applies, a category certificate. The exact list differs by bank and scheme, so ask your branch for its checklist.\n\n' + FOOT.en,
      'बैंक आमतौर पर माँगते हैं: आधार और PAN, पते का प्रमाण, पासपोर्ट साइज़ फ़ोटो, उद्यम पंजीकरण (अगर हो), मशीनों की प्रोजेक्ट रिपोर्ट या कोटेशन, बैंक स्टेटमेंट, व्यवसाय की जगह का प्रमाण (किराया करार या मालिकाना) और जहाँ लागू हो वहाँ श्रेणी प्रमाणपत्र। सटीक सूची बैंक और योजना के अनुसार अलग होती है, इसलिए शाखा से उनकी चेकलिस्ट माँगें।\n\n' + FOOT.hi,
      'बँका सहसा मागतात: आधार आणि PAN, पत्त्याचा पुरावा, पासपोर्ट आकाराचे फोटो, उद्यम नोंदणी (असल्यास), मशीनांचा प्रकल्प अहवाल किंवा कोटेशन, बँक स्टेटमेंट, व्यवसायाच्या जागेचा पुरावा (भाडे करार किंवा मालकी) आणि लागू असेल तिथे प्रवर्ग प्रमाणपत्र. नेमकी यादी बँक आणि योजनेनुसार वेगळी असते, म्हणून शाखेकडून त्यांची चेकलिस्ट मागा.\n\n' + FOOT.mr));
  }
  // Is GST registration needed (small shop)
  if (GSTW.test(t) && COMPULSORY.test(t) && !UDYAM.test(t) && !frx(/fee|फीस|फी\b|शुल्क/).test(t)) {
    return R('Depends', T3(l,
      'GST registration is generally compulsory only once your yearly sales cross a limit (about ₹40 lakh for goods and ₹20 lakh for services in most states, lower in some states), or if you sell across states or online. A very small shop below the limit can often run without it, but a buyer, a bank or a platform may still ask for it. Registering is done free of government fee on gst.gov.in. Limits change, so confirm with the GST portal or a CA.\n\n' + FOOT.en,
      'GST पंजीकरण आमतौर पर तभी अनिवार्य होता है जब आपकी सालाना बिक्री एक सीमा पार करे (ज़्यादातर राज्यों में सामान के लिए लगभग ₹40 लाख और सेवाओं के लिए लगभग ₹20 लाख, कुछ राज्यों में कम), या आप दूसरे राज्यों में या ऑनलाइन बेचें। सीमा से नीचे की बहुत छोटी दुकान अक्सर इसके बिना चल सकती है, पर खरीदार, बैंक या प्लेटफ़ॉर्म फिर भी माँग सकते हैं। पंजीकरण gst.gov.in पर सरकारी फ़ीस के बिना होता है। सीमाएँ बदलती रहती हैं, इसलिए GST पोर्टल या CA से पुष्टि करें।\n\n' + FOOT.hi,
      'GST नोंदणी साधारणपणे तेव्हाच सक्तीची असते जेव्हा तुमची वार्षिक विक्री एक मर्यादा ओलांडते (बहुतेक राज्यांत वस्तूंसाठी सुमारे ₹40 लाख आणि सेवांसाठी सुमारे ₹20 लाख, काही राज्यांत कमी), किंवा तुम्ही इतर राज्यांत किंवा ऑनलाइन विकता. मर्यादेखालील अगदी लहान दुकान अनेकदा त्याशिवाय चालू शकते, पण खरेदीदार, बँक किंवा प्लॅटफॉर्म तरीही मागू शकतात. नोंदणी gst.gov.in वर सरकारी फीशिवाय होते. मर्यादा बदलतात, म्हणून GST पोर्टल किंवा CA कडे खात्री करा.\n\n' + FOOT.mr));
  }
  return null;
}


/**
 * R5-3: stock / shop works / a contractor starting before the loan is sanctioned. Not a capital-subsidy machine, so not a hard No,
 * but the user must hear "do not spend before the sanction" first. Hedged: what the bank counts is the bank's call.
 */
export function cautionAnswerFor(l: PermLang, kind: { stock: boolean; works: boolean }): { ruleId: 'plain_faq'; verdict: 'Depends'; answer: string } {
  const works = kind.works;
  const body = works
    ? T3(l,
        'Careful: do not start shop works, renovation or contractor work, and do not pay for them, before the bank sanctions your loan. Money spent before the sanction may not be counted in your project cost, and a scheme can refuse support for work that started earlier. Wait for the sanction letter, take written quotations from the contractor now, and ask your bank which works it will finance. If the contractor must start, use only your own savings, keep every bill and bank-payment proof, and tell the bank first.',
        'सावधान: बैंक के लोन मंज़ूर करने से पहले दुकान का काम, मरम्मत या ठेकेदार का काम शुरू न करें और उसका भुगतान न करें। मंज़ूरी से पहले खर्च की गई रकम आपकी परियोजना लागत में गिनी न जाए, और जो काम पहले शुरू हो गया हो उस पर कोई योजना सहायता से मना कर सकती है। मंज़ूरी पत्र का इंतज़ार करें, ठेकेदार से अभी लिखित कोटेशन ले लें, और बैंक से पूछें कि वह कौन से काम फ़ाइनेंस करेगा। अगर ठेकेदार को शुरू करना ही पड़े तो सिर्फ़ अपनी बचत लगाएँ, हर बिल और बैंक भुगतान का सबूत रखें, और पहले बैंक को बताएँ।',
        'सावधान: बँकेने कर्ज मंजूर करण्यापूर्वी दुकानाचे काम, दुरुस्ती किंवा कंत्राटदाराचे काम सुरू करू नका आणि त्याचे पैसे देऊ नका. मंजुरीपूर्वी खर्च केलेली रक्कम तुमच्या प्रकल्प खर्चात धरली जाणार नाही, आणि आधी सुरू झालेल्या कामासाठी एखादी योजना मदत नाकारू शकते. मंजुरी पत्राची वाट पाहा, कंत्राटदाराकडून आता लेखी कोटेशन घ्या, आणि बँक कोणती कामे फायनान्स करेल ते विचारा. कंत्राटदाराला सुरू करावेच लागले तर फक्त तुमची स्वतःची बचत वापरा, प्रत्येक बिल आणि बँक पेमेंटचा पुरावा ठेवा, आणि आधी बँकेला सांगा.'
      )
    : T3(l,
        'Careful: do not spend on stock or raw material before the bank sanctions your loan. Raw material is working capital, not machinery, so this is not the same strict rule as buying equipment, but money spent before the sanction may not be counted in your project cost and the bank is not bound to cover it. If you must buy some stock now, use only your own savings, keep bills and payment proof, and tell the bank. Do not buy any machinery, vehicle or fittings until you hold the sanction letter.',
        'सावधान: बैंक के लोन मंज़ूर करने से पहले माल या कच्चे माल पर खर्च न करें। कच्चा माल कार्यशील पूँजी है, मशीनरी नहीं, इसलिए यह उपकरण खरीदने जितना सख़्त नियम नहीं है, पर मंज़ूरी से पहले खर्च की गई रकम आपकी परियोजना लागत में गिनी न जाए और बैंक उसे चुकाने को बाध्य नहीं है। अगर अभी कुछ माल लेना ही पड़े तो सिर्फ़ अपनी बचत लगाएँ, बिल और भुगतान का सबूत रखें, और बैंक को बताएँ। मंज़ूरी पत्र हाथ में आने तक कोई मशीनरी, वाहन या फ़िटिंग न खरीदें।',
        'सावधान: बँकेने कर्ज मंजूर करण्यापूर्वी माल किंवा कच्च्या मालावर खर्च करू नका. कच्चा माल म्हणजे खेळते भांडवल, मशीनरी नाही, म्हणून हा उपकरणे घेण्याइतका कडक नियम नाही, पण मंजुरीपूर्वी खर्च केलेली रक्कम तुमच्या प्रकल्प खर्चात धरली जाणार नाही आणि बँक ती भरून देण्यास बांधील नाही. आता काही माल घ्यावाच लागला तर फक्त तुमची स्वतःची बचत वापरा, बिले आणि पेमेंटचा पुरावा ठेवा, आणि बँकेला सांगा. मंजुरी पत्र हातात येईपर्यंत कोणतीही मशीनरी, वाहन किंवा फिटिंग घेऊ नका.'
      );
  return { ruleId: 'plain_faq', verdict: 'Depends', answer: body + '\n\n' + FOOT[l] };
}
