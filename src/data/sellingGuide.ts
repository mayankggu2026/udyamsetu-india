/**
 * "Start selling" guide: what to do AFTER the setup roadmap, in plain words.
 *
 * Who will buy from you decides which path is shown (we never show all of them):
 *   local      neighbours and local shops   -> bill, GST invoice, UPI
 *   government government offices           -> GeM seller registration (free)
 *   company    big companies                -> TReDS early payment, the 45-day rule
 *   abroad     other countries              -> IEC from DGFT (Rs 500 government fee)
 *
 * Everything here is fixed text (no AI, no key, no network call). English, Hindi and Marathi only,
 * because those are the languages the app claims. Other languages see the English text.
 * Figures are only the ones printed on the official sites named in `sources`; each card shows a
 * "last checked" date so a user can see how fresh it is.
 */
import type { L3 } from './homeL10n';
import { toL3 } from './homeL10n';

export type BuyerId = 'local' | 'government' | 'company' | 'abroad';
export const BUYER_IDS: BuyerId[] = ['local', 'government', 'company', 'abroad'];

type T3 = { en: string; hi: string; mr: string };
const pick = (t: T3, language: string): string => t[toL3(language)];

/** The date the facts below were last checked against the official sites. Update it whenever the text is re-checked. */
export const SELLING_LAST_CHECKED = '2026-12-20';

const MONTHS: Record<L3, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
};

/** "20 Dec 2026" / "20 दिसंबर 2026" / "20 डिसेंबर 2026" (Latin digits everywhere, as on the rest of the screen). */
export function formatCheckedDate(iso: string, language: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[toL3(language)][Number(m[2]) - 1] ?? m[2];
  return `${Number(m[3])} ${month} ${m[1]}`;
}

export const SELLING_COPY = {
  heading: {
    en: 'Start selling',
    hi: 'बिक्री शुरू करें',
    mr: 'विक्री सुरू करा',
  },
  question: {
    en: 'Who will buy from you?',
    hi: 'आपसे कौन ख़रीदेगा?',
    mr: 'तुमच्याकडून कोण खरेदी करेल?',
  },
  hint: {
    en: 'Tap one. We show only the path that fits, so you do not read what you do not need.',
    hi: 'एक चुनें। हम सिर्फ़ वही रास्ता दिखाएँगे जो आपके काम का है।',
    mr: 'एक निवडा. तुमच्या कामाचा तोच मार्ग आम्ही दाखवू.',
  },
  stepsTitle: { en: 'What to do', hi: 'क्या करें', mr: 'काय करावे' },
  neverTitle: { en: 'Be careful', hi: 'सावधान रहें', mr: 'सावध रहा' },
  lastChecked: { en: 'Last checked', hi: 'आख़िरी जाँच', mr: 'शेवटची तपासणी' },
  change: { en: 'Change', hi: 'बदलें', mr: 'बदला' },
  indicative: {
    en: 'This is a general guide. Rules and fees can change, so confirm on the official site before you pay anything.',
    hi: 'यह सामान्य मार्गदर्शन है। नियम और फ़ीस बदल सकते हैं, इसलिए कुछ भी भुगतान करने से पहले आधिकारिक साइट पर पुष्टि करें।',
    mr: 'हे सामान्य मार्गदर्शन आहे. नियम आणि फी बदलू शकतात, म्हणून पैसे देण्यापूर्वी अधिकृत साइटवर खात्री करा.',
  },
  tickTitle: { en: 'My progress (saved only on this phone)', hi: 'मेरी प्रगति (सिर्फ़ इसी फ़ोन में सहेजी गई)', mr: 'माझी प्रगती (फक्त याच फोनमध्ये जतन)' },
} satisfies Record<string, T3>;

export const TICKS: { id: string; label: T3 }[] = [
  { id: 'udyam', label: { en: 'Udyam registration done', hi: 'उद्यम रजिस्ट्रेशन हो गया', mr: 'उद्यम नोंदणी झाली' } },
  { id: 'gst', label: { en: 'GST done, or checked that I do not need it yet', hi: 'GST हो गया, या देख लिया कि अभी ज़रूरी नहीं', mr: 'GST झाला, किंवा आत्ता गरज नाही हे तपासले' } },
  { id: 'loan', label: { en: 'Loan sanctioned by the bank', hi: 'बैंक से लोन मंज़ूर हो गया', mr: 'बँकेकडून कर्ज मंजूर झाले' } },
  { id: 'sale', label: { en: 'First sale made', hi: 'पहली बिक्री हो गई', mr: 'पहिली विक्री झाली' } },
];

export interface SellingSource {
  label: string;
  url: string;
}

export interface BuyerPath {
  id: BuyerId;
  chip: T3;
  title: T3;
  metric: T3;
  steps: T3[];
  careful: T3[];
  sources: SellingSource[];
}

const GEM: SellingSource = { label: 'gem.gov.in', url: 'https://gem.gov.in/' };
const DGFT: SellingSource = { label: 'dgft.gov.in', url: 'https://www.dgft.gov.in/CP/' };
const GST: SellingSource = { label: 'gst.gov.in', url: 'https://www.gst.gov.in/' };
const RXIL: SellingSource = { label: 'rxil.in', url: 'https://www.rxil.in/' };
const M1: SellingSource = { label: 'm1xchange.com', url: 'https://www.m1xchange.com/' };
const INVOICEMART: SellingSource = { label: 'invoicemart.com', url: 'https://www.invoicemart.com/' };

export const BUYER_PATHS: Record<BuyerId, BuyerPath> = {
  local: {
    id: 'local',
    chip: { en: 'Neighbours and local shops', hi: 'आस-पड़ोस और स्थानीय दुकानें', mr: 'शेजारी आणि स्थानिक दुकाने' },
    title: { en: 'Start selling to neighbours and local shops', hi: 'पड़ोस और स्थानीय दुकानों को बिक्री शुरू करें', mr: 'शेजारी आणि स्थानिक दुकानांना विक्री सुरू करा' },
    metric: { en: 'Bill every sale · accept UPI', hi: 'हर बिक्री का बिल · UPI लें', mr: 'प्रत्येक विक्रीचे बिल · UPI घ्या' },
    steps: [
      {
        en: 'Give a bill for every sale, even a small one. These bills become your sales record.',
        hi: 'हर बिक्री का बिल दें, छोटी बिक्री का भी। यही बिल आपका बिक्री रिकॉर्ड बनते हैं।',
        mr: 'प्रत्येक विक्रीचे बिल द्या, लहान विक्रीचेही. हीच बिले तुमचा विक्री रेकॉर्ड बनतात.',
      },
      {
        en: 'If you have a GST number, give a GST invoice with your GSTIN on it. If you do not have one yet, check the GST limit in card 2.',
        hi: 'अगर आपके पास GST नंबर है तो GSTIN के साथ GST इनवॉइस दें। अभी नहीं है तो कार्ड 2 में GST सीमा देखें।',
        mr: 'तुमच्याकडे GST क्रमांक असेल तर GSTIN सह GST इनव्हॉइस द्या. अजून नसेल तर कार्ड 2 मधील GST मर्यादा पाहा.',
      },
      {
        en: 'Put a UPI QR code at your counter. Digital payments leave a record the bank can see when you later ask for a working-capital loan.',
        hi: 'काउंटर पर UPI QR कोड लगाएँ। डिजिटल भुगतान का रिकॉर्ड रहता है, जो बाद में वर्किंग कैपिटल लोन माँगते समय बैंक देख सकता है।',
        mr: 'काउंटरवर UPI QR कोड लावा. डिजिटल पेमेंटचा रेकॉर्ड राहतो, जो नंतर खेळते भांडवल कर्ज मागताना बँक पाहू शकते.',
      },
      {
        en: 'Write sales and costs in one notebook or sheet every day. You need it for your bank and for GST returns.',
        hi: 'रोज़ की बिक्री और ख़र्च एक कॉपी या शीट में लिखें। बैंक और GST रिटर्न के लिए यह चाहिए।',
        mr: 'रोजची विक्री आणि खर्च एका वहीत किंवा शीटमध्ये लिहा. बँकेसाठी आणि GST रिटर्नसाठी हे लागते.',
      },
    ],
    careful: [
      {
        en: 'Never share your UPI PIN or an OTP with a buyer or anyone who says they will "list" your shop.',
        hi: 'UPI PIN या OTP किसी ख़रीदार या "दुकान लिस्ट कराने" वाले को कभी न बताएँ।',
        mr: 'UPI PIN किंवा OTP कोणत्याही खरेदीदाराला किंवा "दुकान लिस्ट करतो" म्हणणाऱ्याला कधीही सांगू नका.',
      },
    ],
    sources: [GST],
  },

  government: {
    id: 'government',
    chip: { en: 'Government offices', hi: 'सरकारी दफ़्तर', mr: 'सरकारी कार्यालये' },
    title: { en: 'Start selling to government on GeM', hi: 'GeM पर सरकार को बिक्री शुरू करें', mr: 'GeM वर सरकारला विक्री सुरू करा' },
    metric: { en: 'GeM seller registration: ₹0', hi: 'GeM विक्रेता रजिस्ट्रेशन: ₹0', mr: 'GeM विक्रेता नोंदणी: ₹0' },
    steps: [
      {
        en: 'Register yourself as a seller on gem.gov.in. GeM says registration is free of cost.',
        hi: 'gem.gov.in पर ख़ुद विक्रेता के रूप में रजिस्टर करें। GeM के अनुसार रजिस्ट्रेशन बिल्कुल मुफ़्त है।',
        mr: 'gem.gov.in वर स्वतः विक्रेता म्हणून नोंदणी करा. GeM नुसार नोंदणी पूर्णपणे मोफत आहे.',
      },
      {
        en: 'Keep your Udyam certificate, PAN, bank account details and GST details (if you have them) ready. The site shows the exact list.',
        hi: 'उद्यम प्रमाणपत्र, PAN, बैंक खाते की जानकारी और GST की जानकारी (अगर है) तैयार रखें। सटीक सूची साइट पर दिखती है।',
        mr: 'उद्यम प्रमाणपत्र, PAN, बँक खात्याची माहिती आणि GST तपशील (असल्यास) तयार ठेवा. अचूक यादी साइटवर दिसते.',
      },
      {
        en: 'Add your Udyam details so GeM knows you are a micro or small enterprise. GeM gives purchase preference to MSEs, women and SC/ST entrepreneurs.',
        hi: 'अपने उद्यम की जानकारी जोड़ें ताकि GeM को पता चले कि आप सूक्ष्म या लघु उद्यम हैं। GeM में MSE, महिला और SC/ST उद्यमियों को ख़रीद में प्राथमिकता मिलती है।',
        mr: 'तुमचे उद्यम तपशील जोडा, म्हणजे GeM ला कळेल की तुम्ही सूक्ष्म किंवा लघु उद्योग आहात. GeM वर MSE, महिला आणि SC/ST उद्योजकांना खरेदीत प्राधान्य मिळते.',
      },
      {
        en: 'On a bid, a government buyer can ask a small seller whose price is within 15% of the lowest price to match it. Rules differ by bid, so match only if you still earn a profit.',
        hi: 'बोली में सरकारी ख़रीदार सबसे कम क़ीमत के 15% के भीतर वाले छोटे विक्रेता से वही क़ीमत माँग सकता है। नियम हर बोली में अलग हो सकते हैं, इसलिए तभी मानें जब फिर भी मुनाफ़ा हो।',
        mr: 'बोलीत सरकारी खरेदीदार सर्वात कमी किमतीच्या 15% च्या आत असलेल्या छोट्या विक्रेत्याला तीच किंमत देण्यास सांगू शकतो. नियम बोलीनुसार वेगळे असू शकतात, म्हणून तरीही नफा होत असेल तरच मान्य करा.',
      },
    ],
    careful: [
      {
        en: 'Never pay an agent or a website to register you on GeM. Registration is free; order fees, if any, are shown on gem.gov.in.',
        hi: 'GeM पर रजिस्टर कराने के लिए किसी एजेंट या वेबसाइट को पैसे न दें। रजिस्ट्रेशन मुफ़्त है; ऑर्डर पर कोई शुल्क हो तो वह gem.gov.in पर दिखता है।',
        mr: 'GeM वर नोंदणीसाठी कोणत्याही एजंटला किंवा वेबसाइटला पैसे देऊ नका. नोंदणी मोफत आहे; ऑर्डरवर काही शुल्क असेल तर ते gem.gov.in वर दिसते.',
      },
    ],
    sources: [GEM],
  },

  company: {
    id: 'company',
    chip: { en: 'Big companies', hi: 'बड़ी कंपनियाँ', mr: 'मोठ्या कंपन्या' },
    title: { en: 'Get paid early by a big company: TReDS', hi: 'बड़ी कंपनी से जल्दी भुगतान: TReDS', mr: 'मोठ्या कंपनीकडून लवकर पैसे: TReDS' },
    metric: { en: 'Early payment on TReDS, if your buyer is on it', hi: 'TReDS पर जल्दी भुगतान, अगर आपका ख़रीदार उस पर है', mr: 'TReDS वर लवकर पेमेंट, खरेदीदार त्यावर असेल तर' },
    steps: [
      {
        en: 'First ask your big buyer: "Are you on a TReDS platform?" It only works if the buyer is on it.',
        hi: 'पहले अपने बड़े ख़रीदार से पूछें: "क्या आप TReDS प्लेटफ़ॉर्म पर हैं?" यह तभी काम करता है जब ख़रीदार उस पर हो।',
        mr: 'आधी तुमच्या मोठ्या खरेदीदाराला विचारा: "तुम्ही TReDS प्लॅटफॉर्मवर आहात का?" खरेदीदार त्यावर असेल तरच हे चालते.',
      },
      {
        en: 'If yes, register on the same platform as your buyer and read its charges before you start.',
        hi: 'हाँ हो तो अपने ख़रीदार वाले ही प्लेटफ़ॉर्म पर रजिस्टर करें और शुरू करने से पहले उसके शुल्क पढ़ लें।',
        mr: 'हो असेल तर खरेदीदाराच्या प्लॅटफॉर्मवरच नोंदणी करा आणि सुरू करण्यापूर्वी त्याचे शुल्क वाचा.',
      },
      {
        en: 'After the buyer accepts your invoice, a financier can pay you in about 1 working day. The platform keeps a discount (interest) for that.',
        hi: 'ख़रीदार के आपका इनवॉइस स्वीकार करने के बाद कोई फ़ाइनेंसर लगभग 1 कार्यदिवस में आपको भुगतान कर सकता है। इसके बदले प्लेटफ़ॉर्म छूट (ब्याज) काटता है।',
        mr: 'खरेदीदाराने तुमचे इनव्हॉइस स्वीकारल्यावर फायनान्सर साधारण 1 कामकाजाच्या दिवसात पैसे देऊ शकतो. त्याबदल्यात प्लॅटफॉर्म सूट (व्याज) कापतो.',
      },
      {
        en: 'By law (MSMED Act) a buyer must pay a micro or small supplier within 45 days of accepting the goods. Keep every invoice and the acceptance date.',
        hi: 'क़ानून (MSMED अधिनियम) के अनुसार ख़रीदार को सूक्ष्म या लघु आपूर्तिकर्ता को माल स्वीकार करने के 45 दिन के भीतर भुगतान करना होता है। हर इनवॉइस और स्वीकृति की तारीख़ सँभालकर रखें।',
        mr: 'कायद्यानुसार (MSMED कायदा) खरेदीदाराने सूक्ष्म किंवा लघु पुरवठादाराला माल स्वीकारल्यापासून 45 दिवसांत पैसे द्यावे लागतात. प्रत्येक इनव्हॉइस आणि स्वीकृतीची तारीख जपून ठेवा.',
      },
    ],
    careful: [
      {
        en: 'Sell or discount your invoices only on RBI-authorised platforms such as RXIL, M1xchange or Invoicemart. Never through an agent or an unknown website.',
        hi: 'इनवॉइस सिर्फ़ RBI से अधिकृत प्लेटफ़ॉर्म, जैसे RXIL, M1xchange या Invoicemart, पर ही बेचें या डिस्काउंट कराएँ। किसी एजेंट या अनजान वेबसाइट से कभी नहीं।',
        mr: 'इनव्हॉइस फक्त RBI अधिकृत प्लॅटफॉर्मवर, जसे RXIL, M1xchange किंवा Invoicemart, विका किंवा डिस्काउंट करा. एजंट किंवा अनोळखी वेबसाइटद्वारे कधीही नाही.',
      },
    ],
    sources: [RXIL, M1, INVOICEMART],
  },

  abroad: {
    id: 'abroad',
    chip: { en: 'Other countries', hi: 'दूसरे देश', mr: 'इतर देश' },
    title: { en: 'Start selling to other countries: get your IEC', hi: 'दूसरे देशों में बिक्री शुरू करें: IEC लें', mr: 'इतर देशांत विक्री सुरू करा: IEC घ्या' },
    metric: { en: 'IEC: ₹500 government fee', hi: 'IEC: ₹500 सरकारी शुल्क', mr: 'IEC: ₹500 सरकारी शुल्क' },
    steps: [
      {
        en: 'Apply yourself for an Importer-Exporter Code (IEC) on dgft.gov.in. The government application fee is ₹500.',
        hi: 'dgft.gov.in पर ख़ुद आयातक-निर्यातक कोड (IEC) के लिए आवेदन करें। सरकारी आवेदन शुल्क ₹500 है।',
        mr: 'dgft.gov.in वर स्वतः आयातदार-निर्यातदार कोड (IEC) साठी अर्ज करा. सरकारी अर्ज शुल्क ₹500 आहे.',
      },
      {
        en: 'Keep ready your PAN, a bank account in the business name and an address proof. You usually sign with an Aadhaar OTP on the DGFT site.',
        hi: 'PAN, कारोबार के नाम का बैंक खाता और पते का प्रमाण तैयार रखें। आमतौर पर DGFT साइट पर आधार OTP से हस्ताक्षर होते हैं।',
        mr: 'PAN, व्यवसायाच्या नावाचे बँक खाते आणि पत्त्याचा पुरावा तयार ठेवा. साधारणपणे DGFT साइटवर आधार OTP ने सही होते.',
      },
      {
        en: 'The code is meant to stay with you; check dgft.gov.in for any yearly update the rules ask for.',
        hi: 'यह कोड आपके साथ बना रहता है; कोई वार्षिक अपडेट माँगा गया हो तो dgft.gov.in पर देखें।',
        mr: 'हा कोड तुमच्याकडे कायम राहतो; वार्षिक अपडेट मागितले असल्यास dgft.gov.in वर पाहा.',
      },
      {
        en: 'Before your first order, ask your bank how to get paid safely from a foreign buyer (for example advance payment or a letter of credit), and ask your DIC about export schemes for your product.',
        hi: 'पहला ऑर्डर लेने से पहले बैंक से पूछें कि विदेशी ख़रीदार से सुरक्षित भुगतान कैसे लें (जैसे एडवांस या लेटर ऑफ़ क्रेडिट), और अपने DIC से अपने उत्पाद की निर्यात योजनाएँ पूछें।',
        mr: 'पहिली ऑर्डर घेण्यापूर्वी बँकेला विचारा की परदेशी खरेदीदाराकडून सुरक्षित पेमेंट कसे घ्यावे (उदा. अॅडव्हान्स किंवा लेटर ऑफ क्रेडिट), आणि तुमच्या DIC कडे उत्पादनासाठीच्या निर्यात योजना विचारा.',
      },
    ],
    careful: [
      {
        en: 'The government fee for the IEC is ₹500 and you can apply yourself. Be careful of anyone asking thousands of rupees to "get" it for you; they fill the same online form.',
        hi: 'IEC का सरकारी शुल्क ₹500 है और आप ख़ुद आवेदन कर सकते हैं। जो इसे "दिलाने" के नाम पर हज़ारों रुपये माँगे उससे सावधान रहें; वे वही ऑनलाइन फ़ॉर्म भरते हैं।',
        mr: 'IEC चे सरकारी शुल्क ₹500 आहे आणि तुम्ही स्वतः अर्ज करू शकता. "मिळवून देतो" म्हणून हजारो रुपये मागणाऱ्यापासून सावध राहा; ते तोच ऑनलाइन फॉर्म भरतात.',
      },
    ],
    sources: [DGFT],
  },
};

/** One short text for the Listen button: title, metric, then the steps and the caution. */
export function buildSellingSpeech(id: BuyerId, language: string): string {
  const p = BUYER_PATHS[id];
  const steps = p.steps.map((s, i) => `${i + 1}. ${pick(s, language)}`).join(' ');
  const careful = p.careful.map((c) => pick(c, language)).join(' ');
  return `${pick(p.title, language)}. ${pick(p.metric, language)}. ${steps} ${careful} ${pick(SELLING_COPY.indicative, language)}`;
}

export function pickText(t: T3, language: string): string {
  return pick(t, language);
}

// ---------------------------------------------------------------------------------------------------------------------
// Which buyer did the person mean? Used for typed or spoken answers and by the advisor.
// ---------------------------------------------------------------------------------------------------------------------

/** Returns the buyer path a free-text answer points to, or null when it is unclear. */
export function detectBuyerType(text: string): BuyerId | null {
  const t = String(text || '').toLowerCase();
  if (!t.trim()) return null;
  if (/\bgem\b|government|govt|sarkar|सरकार|शासकीय|सरकारी|tender|टेंडर|निविदा/.test(t)) return 'government';
  if (/treds|big\s+compan|large\s+compan|corporate|\bmnc\b|कंपनी|कंपन्या|company\s+(?:buys|will\s+buy)/.test(t)) return 'company';
  if (/export|abroad|foreign|overseas|other\s+countr|international|विदेश|निर्यात|परदेश|इतर\s*देश|दूसरे\s*देश/.test(t)) return 'abroad';
  if (/neighbou?r|local|shop|dukan|दुकान|पड़ोस|शेजार|मोहल्ला|गली|retail|customer|ग्राहक/.test(t)) return 'local';
  return null;
}
