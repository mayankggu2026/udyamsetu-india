/**
 * Advisor rules for the "Start selling" step (GeM, IEC, TReDS).
 *
 * Three hard "No" rules, answered from fixed text before any AI is asked, in English, Hindi and Marathi:
 *   1. Never pay anyone to register you on GeM (registration is free).
 *   2. Never pay an agent more than the Rs 500 government fee just to get the IEC (you can apply yourself).
 *   3. Discount invoices only on RBI-authorised TReDS platforms (RXIL, M1xchange, Invoicemart), never through
 *      an agent, an app or a website nobody has checked.
 *
 * Plus one plain answer to "which TReDS platforms are authorised".
 * A question that only asks about the rule (is it free, how much is the fee) gets the same facts without a
 * leading "No". Anything not clearly about GeM, IEC or invoice discounting returns null and falls through to
 * the existing rules, so this file cannot change the answer to any older question.
 */
import { foldIndic, frx } from './indicFold';
import { normalizeIndicDigits } from './voiceProfileParser';

export type SellingLang = 'en' | 'hi' | 'mr';
export type SellingRuleId = 'gem_registration_fee' | 'iec_agent_fee' | 'treds_authorised_only';

export interface SellingRuleHit {
  ruleId: SellingRuleId;
  verdict: 'Yes' | 'No' | 'Depends';
  answer: string;
}

const T3 = (l: SellingLang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);
const fold = (q: string) => foldIndic(normalizeIndicDigits(String(q || '')));

const FOOT: Record<SellingLang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

// ---- concept classes (natural spelling; frx folds both sides the same way) -------------------------------------------

/** GeM named on its own (gem.gov.in, GeM portal, Government e-Marketplace) */
const GEM_NAMED = frx(/gem\.gov|gem\s+portal|government\s+e-?\s*market\s*place|गवर्नमेंट\s*ई-?\s*मार्केट|शासकीय\s*ई-?\s*मार्केट|जेम\s*पोर्टल|जैम\s*पोर्टल/);
/** the word "gem" itself needs a seller / registration word next to it, because it is also a jewellery word */
const GEM_WORD = frx(/\bgem\b|\bjem\b|जेम|जैम/);
const GEM_CONTEXT = frx(
  /regist|portal|seller|vendor|supplier|bid\b|bids\b|tender|listing|onboard|sell\s+to\s+(?:the\s+)?government|रजिस्ट्रेशन|पंजीकरण|नोंदणी|पोर्टल|विक्रेता|सप्लायर|पुरवठादार|बोली|टेंडर|निविदा|सरकार(?:ी|ला|को)?|शासकीय/,
);

const IEC_NAMED = frx(
  /\biec\b|import(?:er)?[\s-]*export(?:er)?\s*(?:code|licen[cs]e)|export\s*licen[cs]e|आयात(?:क)?[\s-]*निर्यात(?:क)?\s*कोड|आयातदार[\s-]*निर्यातदार\s*कोड|आईईसी|आयईसी/,
);

const TREDS_NAMED = frx(/\btreds\b|ट्रेड्स|ट्रेडस/);
const DISCOUNT_NAMED = frx(
  /invoice\s*(?:discount|financ|factor)|bill\s*discount|discount(?:ing)?\s+(?:my\s+|the\s+)?(?:invoice|bill)|factoring|इनवॉइस\s*(?:डिस्काउंट|फाइनेंस)|बिल\s*डिस्काउंट|इनव्हॉइस\s*(?:डिस्काउंट|फायनान्स)/,
);

/** someone else is paid to do it for me, or money is asked for it */
const AGENTISH = frx(
  /agent|broker|consultant|middleman|intermediar|\bcommission|\bcut\b|एजेंट|एजंट|दलाल|बिचौलि|मध्यस्थ|कमीशन|कमिशन|कंसल्टेंट|सलाहकार|वकील\s*से|सीए\s*से/,
);
/** any money word: used for GeM and IEC to tell "is there a fee" apart from a plain how-to */
const MONEYISH = frx(
  /\bpay\b|\bpaid\b|\bpaying\b|\bfees?\b|\bcharges?\b|\bcosts?\b|\bprice\b|how\s+much|\bkitn[aeoi]\b|\blag(?:ta|ega|egi|enge)\b|₹|\brs\.?\b|rupee|paise|paisa|पैसे|पैसा|रुपये|रुपए|फीस|फी\b|शुल्क|चार्ज|खर्च|कितन[ाेीो]|किती|लागतात|लागेल|लगेगा|लगते|देना|द्यावे|द्यावं|देऊ/,
);
/** an unchecked place to discount invoices */
const UNCHECKED = frx(
  /agent|broker|app\b|website|web\s*site|site\b|private|unknown|whatsapp|telegram|instagram|facebook|online\s+(?:platform|lender|company)|any\s+platform|any\s+(?:site|app|lender)|not\s+(?:on\s+)?treds|without\s+treds|एजेंट|एजंट|ऐप|अॅप|वेबसाइट|वेबसाईट|प्राइवेट|खाजगी|अनजान|अनोळखी|व्हाट्सएप|व्हॉट्सअॅप|कोई\s*भी\s*(?:प्लेटफ़?ॉर्म|साइट|ऐप)|कोणत्याही\s*(?:प्लॅटफॉर्म|साइट|अॅप)/,
);
const WHICH_PLATFORMS = frx(/which|list|names?\b|authori[sz]ed|\brbi\b|approved|licen[cs]ed|legit|genuine|safe|trust|कौन|कौनसे|कोणते|कोणती|अधिकृत|मंज़ूर|मंजूर|सुरक्षित|भरोसेमंद|विश्वसनीय/);

// ---- answers --------------------------------------------------------------------------------------------------------

function gemAnswer(l: SellingLang, agentish: boolean): string {
  const open = agentish
    ? T3(l, 'No. Do not pay anyone to register you on GeM. Seller registration is free of cost.', 'नहीं। GeM पर रजिस्टर कराने के लिए किसी को पैसे न दें। विक्रेता रजिस्ट्रेशन बिल्कुल मुफ़्त है।', 'नाही. GeM वर नोंदणीसाठी कोणालाही पैसे देऊ नका. विक्रेता नोंदणी पूर्णपणे मोफत आहे.')
    : T3(l, 'GeM seller registration is free of cost (₹0).', 'GeM विक्रेता रजिस्ट्रेशन बिल्कुल मुफ़्त (₹0) है।', 'GeM विक्रेता नोंदणी पूर्णपणे मोफत (₹0) आहे.');
  return [
    open,
    '',
    T3(
      l,
      '1. GeM itself says on gem.gov.in that registration is free. You can register yourself with your Udyam certificate, PAN and bank details.',
      '1. GeM ख़ुद gem.gov.in पर कहता है कि रजिस्ट्रेशन मुफ़्त है। आप उद्यम प्रमाणपत्र, PAN और बैंक की जानकारी से ख़ुद रजिस्टर कर सकते हैं।',
      '1. GeM स्वतः gem.gov.in वर सांगते की नोंदणी मोफत आहे. तुम्ही उद्यम प्रमाणपत्र, PAN आणि बँकेच्या माहितीने स्वतः नोंदणी करू शकता.',
    ),
    T3(
      l,
      '2. Order or transaction charges, if any, come later and are shown on gem.gov.in. They are not a registration fee.',
      '2. ऑर्डर या लेन-देन का कोई शुल्क हो तो वह बाद में लगता है और gem.gov.in पर दिखता है। वह रजिस्ट्रेशन फ़ीस नहीं है।',
      '2. ऑर्डर किंवा व्यवहार शुल्क असेल तर ते नंतर लागते आणि gem.gov.in वर दिसते. ते नोंदणी फी नाही.',
    ),
    T3(
      l,
      '3. Lookalike websites and agents charge thousands of rupees for the same free form. Open gem.gov.in yourself.',
      '3. मिलती-जुलती वेबसाइटें और एजेंट उसी मुफ़्त फ़ॉर्म के हज़ारों रुपये माँगते हैं। gem.gov.in ख़ुद खोलें।',
      '3. सारख्या दिसणाऱ्या वेबसाइट आणि एजंट त्याच मोफत फॉर्मचे हजारो रुपये मागतात. gem.gov.in स्वतः उघडा.',
    ),
    '',
    T3(l, 'Next best step: Open gem.gov.in, choose Sign Up as a seller and register yourself; a Common Service Centre or your DIC can help you.', 'अगला कदम: gem.gov.in खोलें, विक्रेता के रूप में साइन अप चुनें और ख़ुद रजिस्टर करें; कॉमन सर्विस सेंटर या आपका DIC आपकी मदद कर सकता है।', 'पुढील पाऊल: gem.gov.in उघडा, विक्रेता म्हणून साइन अप निवडा आणि स्वतः नोंदणी करा; कॉमन सर्व्हिस सेंटर किंवा तुमचे DIC तुम्हाला मदत करू शकते.'),
    '',
    FOOT[l],
  ].join('\n');
}

function iecAnswer(l: SellingLang, agentish: boolean): string {
  const open = agentish
    ? T3(l, 'No. You do not need to pay an agent for an IEC. The government application fee is ₹500 and you can apply yourself.', 'नहीं। IEC के लिए किसी एजेंट को पैसे देना ज़रूरी नहीं है। सरकारी आवेदन शुल्क ₹500 है और आप ख़ुद आवेदन कर सकते हैं।', 'नाही. IEC साठी एजंटला पैसे देणे आवश्यक नाही. सरकारी अर्ज शुल्क ₹500 आहे आणि तुम्ही स्वतः अर्ज करू शकता.')
    : T3(l, 'The government application fee for an Importer-Exporter Code (IEC) is ₹500.', 'आयातक-निर्यातक कोड (IEC) का सरकारी आवेदन शुल्क ₹500 है।', 'आयातदार-निर्यातदार कोड (IEC) चे सरकारी अर्ज शुल्क ₹500 आहे.');
  return [
    open,
    '',
    T3(
      l,
      '1. Apply on dgft.gov.in with your PAN, a bank account in the business name and an address proof. It is an online form.',
      '1. dgft.gov.in पर अपने PAN, कारोबार के नाम के बैंक खाते और पते के प्रमाण के साथ आवेदन करें। यह ऑनलाइन फ़ॉर्म है।',
      '1. dgft.gov.in वर तुमचा PAN, व्यवसायाच्या नावाचे बँक खाते आणि पत्त्याच्या पुराव्यासह अर्ज करा. हा ऑनलाइन फॉर्म आहे.',
    ),
    T3(
      l,
      '2. An agent or website may charge several thousand rupees for filling the same form. That extra money is their fee, not a government charge.',
      '2. एजेंट या वेबसाइट उसी फ़ॉर्म को भरने के कई हज़ार रुपये ले सकते हैं। वह अतिरिक्त रक़म उनकी फ़ीस है, सरकारी शुल्क नहीं।',
      '2. एजंट किंवा वेबसाइट तोच फॉर्म भरण्याचे काही हजार रुपये घेऊ शकतात. ती जास्तीची रक्कम त्यांची फी आहे, सरकारी शुल्क नाही.',
    ),
    T3(
      l,
      '3. You only need an IEC if you export or import goods. For local sales you do not need one.',
      '3. IEC की ज़रूरत तभी है जब आप माल का निर्यात या आयात करें। स्थानीय बिक्री के लिए इसकी ज़रूरत नहीं।',
      '3. IEC फक्त माल निर्यात किंवा आयात करताना लागते. स्थानिक विक्रीसाठी लागत नाही.',
    ),
    '',
    T3(l, 'Next best step: Open dgft.gov.in and apply yourself; ask your DIC or bank if you want someone to check the form with you.', 'अगला कदम: dgft.gov.in खोलकर ख़ुद आवेदन करें; फ़ॉर्म साथ देखने के लिए अपने DIC या बैंक से पूछें।', 'पुढील पाऊल: dgft.gov.in उघडून स्वतः अर्ज करा; फॉर्म सोबत तपासण्यासाठी तुमच्या DIC किंवा बँकेला विचारा.'),
    '',
    FOOT[l],
  ].join('\n');
}

function tredsAnswer(l: SellingLang, listOnly: boolean): string {
  const open = listOnly
    ? T3(l, 'Platforms to use: sell or discount invoices only on an RBI-authorised TReDS platform, for example RXIL, M1xchange or Invoicemart.', 'किन प्लेटफ़ॉर्म पर: इनवॉइस सिर्फ़ RBI से अधिकृत TReDS प्लेटफ़ॉर्म पर बेचें या डिस्काउंट कराएँ, जैसे RXIL, M1xchange या Invoicemart।', 'कोणत्या प्लॅटफॉर्मवर: इनव्हॉइस फक्त RBI अधिकृत TReDS प्लॅटफॉर्मवर विका किंवा डिस्काउंट करा, उदा. RXIL, M1xchange किंवा Invoicemart.')
    : T3(l, 'No. Do not discount your invoices through an agent, an app or a website you have not checked. Use only an RBI-authorised TReDS platform such as RXIL, M1xchange or Invoicemart.', 'नहीं। अपने इनवॉइस किसी एजेंट, ऐप या बिना जाँची वेबसाइट से डिस्काउंट न कराएँ। सिर्फ़ RBI से अधिकृत TReDS प्लेटफ़ॉर्म, जैसे RXIL, M1xchange या Invoicemart, इस्तेमाल करें।', 'नाही. तुमचे इनव्हॉइस एजंट, अॅप किंवा न तपासलेल्या वेबसाइटद्वारे डिस्काउंट करू नका. फक्त RBI अधिकृत TReDS प्लॅटफॉर्म, उदा. RXIL, M1xchange किंवा Invoicemart, वापरा.');
  return [
    open,
    '',
    T3(
      l,
      '1. TReDS works only when your buyer is also on the same platform. Ask the buyer first.',
      '1. TReDS तभी काम करता है जब आपका ख़रीदार भी उसी प्लेटफ़ॉर्म पर हो। पहले ख़रीदार से पूछें।',
      '1. TReDS तेव्हाच चालते जेव्हा तुमचा खरेदीदारही त्याच प्लॅटफॉर्मवर असतो. आधी खरेदीदाराला विचारा.',
    ),
    T3(
      l,
      '2. Read the platform\'s charges and the discount (interest) before you accept an offer.',
      '2. ऑफ़र मानने से पहले प्लेटफ़ॉर्म के शुल्क और छूट (ब्याज) पढ़ लें।',
      '2. ऑफर मान्य करण्यापूर्वी प्लॅटफॉर्मचे शुल्क आणि सूट (व्याज) वाचा.',
    ),
    T3(
      l,
      '3. By law (MSMED Act) a buyer must pay a micro or small supplier within 45 days of accepting the goods. Keep every invoice and the acceptance date.',
      '3. क़ानून (MSMED अधिनियम) के अनुसार ख़रीदार को सूक्ष्म या लघु आपूर्तिकर्ता को माल स्वीकार करने के 45 दिन के भीतर भुगतान करना होता है। हर इनवॉइस और स्वीकृति की तारीख़ रखें।',
      '3. कायद्यानुसार (MSMED कायदा) खरेदीदाराने सूक्ष्म किंवा लघु पुरवठादाराला माल स्वीकारल्यापासून 45 दिवसांत पैसे द्यावे लागतात. प्रत्येक इनव्हॉइस आणि स्वीकृतीची तारीख ठेवा.',
    ),
    '',
    T3(l, 'Next best step: Ask your buyer which TReDS platform it uses, then register on that platform\'s own website (rxil.in, m1xchange.com or invoicemart.com).', 'अगला कदम: अपने ख़रीदार से पूछें कि वह कौन-सा TReDS प्लेटफ़ॉर्म इस्तेमाल करता है, फिर उसी प्लेटफ़ॉर्म की अपनी वेबसाइट (rxil.in, m1xchange.com या invoicemart.com) पर रजिस्टर करें।', 'पुढील पाऊल: तुमचा खरेदीदार कोणता TReDS प्लॅटफॉर्म वापरतो ते विचारा, मग त्याच प्लॅटफॉर्मच्या स्वतःच्या वेबसाइटवर (rxil.in, m1xchange.com किंवा invoicemart.com) नोंदणी करा.'),
    '',
    FOOT[l],
  ].join('\n');
}

// ---- front door -----------------------------------------------------------------------------------------------------

export function sellingRuleFront(question: string, l: SellingLang): SellingRuleHit | null {
  const t = fold(question);
  if (!t.trim()) return null;

  // 1. GeM registration
  const gem = GEM_NAMED.test(t) || (GEM_WORD.test(t) && GEM_CONTEXT.test(t));
  if (gem && (AGENTISH.test(t) || MONEYISH.test(t))) {
    const agentish = AGENTISH.test(t);
    return { ruleId: 'gem_registration_fee', verdict: agentish ? 'No' : 'Depends', answer: gemAnswer(l, agentish) };
  }

  // 2. IEC
  if (IEC_NAMED.test(t) && (AGENTISH.test(t) || MONEYISH.test(t))) {
    const agentish = AGENTISH.test(t);
    return { ruleId: 'iec_agent_fee', verdict: agentish ? 'No' : 'Depends', answer: iecAnswer(l, agentish) };
  }

  // 3. TReDS / invoice discounting
  if (TREDS_NAMED.test(t) || DISCOUNT_NAMED.test(t)) {
    if (UNCHECKED.test(t)) {
      return { ruleId: 'treds_authorised_only', verdict: 'No', answer: tredsAnswer(l, false) };
    }
    if (WHICH_PLATFORMS.test(t)) {
      return { ruleId: 'treds_authorised_only', verdict: 'Depends', answer: tredsAnswer(l, true) };
    }
  }
  return null;
}
