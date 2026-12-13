/**
 * Hindi, Marathi and English wording for the voice home screen that used to be
 * hard-coded in English: state names, city and owner chips, category and ownership
 * names, rupee formatting, "we assumed" notices and re-ask messages.
 *
 * Rules: simple everyday words; Latin digits everywhere (so a Marathi screen never
 * mixes 5 and ५); official acronyms (GST, FSSAI, MSME, DIC, PMEGP, MUDRA) stay as they are.
 * Languages other than hi/mr fall back to English.
 */
import type { ApplicantCategory, EnterpriseOwnership } from '../types/msme';
import { devNorm } from '../utils/devanagariNormalize';

export type L3 = 'en' | 'hi' | 'mr';

export function toL3(language: string): L3 {
  return language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';
}

// ---------------------------------------------------------------------------
// State and city names
// ---------------------------------------------------------------------------

export const STATE_NAMES: Record<string, { hi: string; mr: string }> = {
  AP: { hi: 'आंध्र प्रदेश', mr: 'आंध्र प्रदेश' },
  AR: { hi: 'अरुणाचल प्रदेश', mr: 'अरुणाचल प्रदेश' },
  AS: { hi: 'असम', mr: 'आसाम' },
  BR: { hi: 'बिहार', mr: 'बिहार' },
  CG: { hi: 'छत्तीसगढ़', mr: 'छत्तीसगड' },
  GA: { hi: 'गोवा', mr: 'गोवा' },
  GJ: { hi: 'गुजरात', mr: 'गुजरात' },
  HR: { hi: 'हरियाणा', mr: 'हरियाणा' },
  HP: { hi: 'हिमाचल प्रदेश', mr: 'हिमाचल प्रदेश' },
  JH: { hi: 'झारखंड', mr: 'झारखंड' },
  KA: { hi: 'कर्नाटक', mr: 'कर्नाटक' },
  KL: { hi: 'केरल', mr: 'केरळ' },
  MP: { hi: 'मध्य प्रदेश', mr: 'मध्य प्रदेश' },
  MH: { hi: 'महाराष्ट्र', mr: 'महाराष्ट्र' },
  MN: { hi: 'मणिपुर', mr: 'मणिपूर' },
  ML: { hi: 'मेघालय', mr: 'मेघालय' },
  MZ: { hi: 'मिज़ोरम', mr: 'मिझोराम' },
  NL: { hi: 'नागालैंड', mr: 'नागालँड' },
  OD: { hi: 'ओडिशा', mr: 'ओडिशा' },
  OR: { hi: 'ओडिशा', mr: 'ओडिशा' },
  PB: { hi: 'पंजाब', mr: 'पंजाब' },
  RJ: { hi: 'राजस्थान', mr: 'राजस्थान' },
  SK: { hi: 'सिक्किम', mr: 'सिक्कीम' },
  TN: { hi: 'तमिलनाडु', mr: 'तमिळनाडू' },
  TG: { hi: 'तेलंगाना', mr: 'तेलंगणा' },
  TS: { hi: 'तेलंगाना', mr: 'तेलंगणा' },
  TR: { hi: 'त्रिपुरा', mr: 'त्रिपुरा' },
  UP: { hi: 'उत्तर प्रदेश', mr: 'उत्तर प्रदेश' },
  UK: { hi: 'उत्तराखंड', mr: 'उत्तराखंड' },
  UT: { hi: 'उत्तराखंड', mr: 'उत्तराखंड' },
  WB: { hi: 'पश्चिम बंगाल', mr: 'पश्चिम बंगाल' },
  AN: { hi: 'अंडमान और निकोबार द्वीप समूह', mr: 'अंदमान आणि निकोबार बेटे' },
  CH: { hi: 'चंडीगढ़', mr: 'चंदीगड' },
  DN: { hi: 'दादरा नगर हवेली और दमन दीव', mr: 'दादरा नगर हवेली आणि दमण दीव' },
  DL: { hi: 'दिल्ली', mr: 'दिल्ली' },
  JK: { hi: 'जम्मू और कश्मीर', mr: 'जम्मू आणि काश्मीर' },
  LA: { hi: 'लद्दाख', mr: 'लडाख' },
  LD: { hi: 'लक्षद्वीप', mr: 'लक्षद्वीप' },
  PY: { hi: 'पुदुचेरी', mr: 'पुदुचेरी' },
};

export function localState(code: string, englishName: string, language: string): string {
  const l = toL3(language);
  if (l === 'en') return englishName;
  return STATE_NAMES[code]?.[l] ?? englishName;
}

/**
 * Round 3 (R3-13): put the structural words of a state policy / agency name into Hindi or Marathi, so a Marathi answer does not
 * carry "Directorate of Industries, Maharashtra" in English. Acronyms (DIC, MIDC, PSI, SIDCO ...) are kept: they are how people say them.
 * Unknown names are returned unchanged rather than guessed.
 */
const POLICY_WORDS: Array<[RegExp, { hi: string; mr: string }]> = [
  [/Directorate of Industries\s*(?:&|and)\s*Commerce/gi, { hi: 'उद्योग एवं वाणिज्य निदेशालय', mr: 'उद्योग व वाणिज्य संचालनालय' }],
  [/Directorate of Trade,\s*Commerce\s*(?:&|and)\s*Industries/gi, { hi: 'व्यापार, वाणिज्य एवं उद्योग निदेशालय', mr: 'व्यापार, वाणिज्य व उद्योग संचालनालय' }],
  [/Directorate of Industries/gi, { hi: 'उद्योग निदेशालय', mr: 'उद्योग संचालनालय' }],
  [/Directorate of MSME/gi, { hi: 'MSME निदेशालय', mr: 'MSME संचालनालय' }],
  [/Commissionerate of Industries|Industries Commissionerate/gi, { hi: 'उद्योग आयुक्तालय', mr: 'उद्योग आयुक्तालय' }],
  [/District Industries Centre/gi, { hi: 'जिला उद्योग केंद्र', mr: 'जिल्हा उद्योग केंद्र' }],
  [/Package Scheme of Incentives/gi, { hi: 'प्रोत्साहन पैकेज योजना', mr: 'प्रोत्साहन पॅकेज योजना' }],
  [/Chief Minister EGP/gi, { hi: 'मुख्यमंत्री रोजगार सृजन कार्यक्रम', mr: 'मुख्यमंत्री रोजगार निर्मिती कार्यक्रम' }],
  [/State Industrial Policy/gi, { hi: 'राज्य औद्योगिक नीति', mr: 'राज्य औद्योगिक धोरण' }],
  [/Industrial Policy/gi, { hi: 'औद्योगिक नीति', mr: 'औद्योगिक धोरण' }],
  [/MSME Policy/gi, { hi: 'MSME नीति', mr: 'MSME धोरण' }],
];
export function localizePolicyText(text: string, stateCode: string, stateName: string, language: string): string {
  const l = toL3(language);
  if (l === 'en' || !text) return text;
  let out = text;
  for (const [re, t] of POLICY_WORDS) out = out.replace(re, t[l]);
  if (stateName) out = out.split(stateName).join(localState(stateCode, stateName, language));
  return out;
}

/** Common cities in Hindi and Marathi spelling (key: lower-case English name). */
export const CITY_NAMES: Record<string, { hi: string; mr: string }> = {
  delhi: { hi: 'दिल्ली', mr: 'दिल्ली' },
  mumbai: { hi: 'मुंबई', mr: 'मुंबई' },
  pune: { hi: 'पुणे', mr: 'पुणे' },
  nagpur: { hi: 'नागपुर', mr: 'नागपूर' },
  nashik: { hi: 'नाशिक', mr: 'नाशिक' },
  kolhapur: { hi: 'कोल्हापुर', mr: 'कोल्हापूर' },
  solapur: { hi: 'सोलापुर', mr: 'सोलापूर' },
  satara: { hi: 'सातारा', mr: 'सातारा' },
  sangli: { hi: 'सांगली', mr: 'सांगली' },
  thane: { hi: 'ठाणे', mr: 'ठाणे' },
  lucknow: { hi: 'लखनऊ', mr: 'लखनौ' },
  kanpur: { hi: 'कानपुर', mr: 'कानपूर' },
  varanasi: { hi: 'वाराणसी', mr: 'वाराणसी' },
  agra: { hi: 'आगरा', mr: 'आग्रा' },
  mathura: { hi: 'मथुरा', mr: 'मथुरा' },
  meerut: { hi: 'मेरठ', mr: 'मेरठ' },
  ghaziabad: { hi: 'गाजियाबाद', mr: 'गाझियाबाद' },
  noida: { hi: 'नोएडा', mr: 'नोएडा' },
  jaipur: { hi: 'जयपुर', mr: 'जयपूर' },
  jodhpur: { hi: 'जोधपुर', mr: 'जोधपूर' },
  udaipur: { hi: 'उदयपुर', mr: 'उदयपूर' },
  indore: { hi: 'इंदौर', mr: 'इंदूर' },
  bhopal: { hi: 'भोपाल', mr: 'भोपाळ' },
  gwalior: { hi: 'ग्वालियर', mr: 'ग्वाल्हेर' },
  jabalpur: { hi: 'जबलपुर', mr: 'जबलपूर' },
  patna: { hi: 'पटना', mr: 'पाटणा' },
  surat: { hi: 'सूरत', mr: 'सुरत' },
  ahmedabad: { hi: 'अहमदाबाद', mr: 'अहमदाबाद' },
  vadodara: { hi: 'वडोदरा', mr: 'वडोदरा' },
  rajkot: { hi: 'राजकोट', mr: 'राजकोट' },
  faridabad: { hi: 'फरीदाबाद', mr: 'फरीदाबाद' },
  gurugram: { hi: 'गुरुग्राम', mr: 'गुरुग्राम' },
  gurgaon: { hi: 'गुरुग्राम', mr: 'गुरुग्राम' },
  panipat: { hi: 'पानीपत', mr: 'पानिपत' },
  karnal: { hi: 'करनाल', mr: 'करनाल' },
  rohtak: { hi: 'रोहतक', mr: 'रोहतक' },
  hisar: { hi: 'हिसार', mr: 'हिसार' },
  chandigarh: { hi: 'चंडीगढ़', mr: 'चंदीगड' },
  ludhiana: { hi: 'लुधियाना', mr: 'लुधियाना' },
  amritsar: { hi: 'अमृतसर', mr: 'अमृतसर' },
  patiala: { hi: 'पटियाला', mr: 'पटियाला' },
  dehradun: { hi: 'देहरादून', mr: 'डेहराडून' },
  ranchi: { hi: 'रांची', mr: 'रांची' },
  raipur: { hi: 'रायपुर', mr: 'रायपूर' },
  bhubaneswar: { hi: 'भुवनेश्वर', mr: 'भुवनेश्वर' },
  kolkata: { hi: 'कोलकाता', mr: 'कोलकाता' },
  guwahati: { hi: 'गुवाहाटी', mr: 'गुवाहाटी' },
  hyderabad: { hi: 'हैदराबाद', mr: 'हैदराबाद' },
  chennai: { hi: 'चेन्नई', mr: 'चेन्नई' },
  bengaluru: { hi: 'बेंगलुरु', mr: 'बेंगळुरू' },
  bangalore: { hi: 'बेंगलुरु', mr: 'बेंगळुरू' },
  coimbatore: { hi: 'कोयंबटूर', mr: 'कोईमतूर' },
  aurangabad: { hi: 'औरंगाबाद', mr: 'औरंगाबाद' },
  'navi mumbai': { hi: 'नवी मुंबई', mr: 'नवी मुंबई' },
  goa: { hi: 'गोवा', mr: 'गोवा' },
  panaji: { hi: 'पणजी', mr: 'पणजी' },
  pondicherry: { hi: 'पुदुचेरी', mr: 'पुदुचेरी' },
  puducherry: { hi: 'पुदुचेरी', mr: 'पुदुचेरी' },
  shillong: { hi: 'शिलांग', mr: 'शिलाँग' },
  srinagar: { hi: 'श्रीनगर', mr: 'श्रीनगर' },
  jammu: { hi: 'जम्मू', mr: 'जम्मू' },
  'port blair': { hi: 'पोर्ट ब्लेयर', mr: 'पोर्ट ब्लेअर' },
  dhule: { hi: 'धुळे', mr: 'धुळे' },
  vasai: { hi: 'वसई', mr: 'वसई' },
  'vasai virar': { hi: 'वसई-विरार', mr: 'वसई-विरार' },
  hapur: { hi: 'हापुड़', mr: 'हापूड' },
  bhiwadi: { hi: 'भिवाड़ी', mr: 'भिवाडी' },
  nanded: { hi: 'नांदेड़', mr: 'नांदेड' },
  akola: { hi: 'अकोला', mr: 'अकोला' },
  jalgaon: { hi: 'जलगाँव', mr: 'जळगाव' },
  latur: { hi: 'लातूर', mr: 'लातूर' },
  amravati: { hi: 'अमरावती', mr: 'अमरावती' },
  ahmednagar: { hi: 'अहमदनगर', mr: 'अहमदनगर' },
  prayagraj: { hi: 'प्रयागराज', mr: 'प्रयागराज' },
  gorakhpur: { hi: 'गोरखपुर', mr: 'गोरखपूर' },
  bareilly: { hi: 'बरेली', mr: 'बरेली' },
  aligarh: { hi: 'अलीगढ़', mr: 'अलीगढ' },
  moradabad: { hi: 'मुरादाबाद', mr: 'मुरादाबाद' },
  ujjain: { hi: 'उज्जैन', mr: 'उज्जैन' },
  ajmer: { hi: 'अजमेर', mr: 'अजमेर' },
  kota: { hi: 'कोटा', mr: 'कोटा' },
  ambala: { hi: 'अंबाला', mr: 'अंबाला' },
  sonipat: { hi: 'सोनीपत', mr: 'सोनीपत' },
  jalandhar: { hi: 'जालंधर', mr: 'जालंधर' },
  jamshedpur: { hi: 'जमशेदपुर', mr: 'जमशेदपूर' },
  cuttack: { hi: 'कटक', mr: 'कटक' },
  madurai: { hi: 'मदुरै', mr: 'मदुराई' },
  mysuru: { hi: 'मैसूरु', mr: 'म्हैसूर' },
  mysore: { hi: 'मैसूर', mr: 'म्हैसूर' },
  kochi: { hi: 'कोच्चि', mr: 'कोची' },
  visakhapatnam: { hi: 'विशाखापत्तनम', mr: 'विशाखापट्टणम' },
  vijayawada: { hi: 'विजयवाड़ा', mr: 'विजयवाडा' },
  mandi: { hi: 'मंडी', mr: 'मंडी' },
  'chhatrapati sambhajinagar': { hi: 'छत्रपति संभाजीनगर', mr: 'छत्रपती संभाजीनगर' },
  sambhajinagar: { hi: 'छत्रपति संभाजीनगर', mr: 'छत्रपती संभाजीनगर' },
  gurudgram: { hi: 'गुरुग्राम', mr: 'गुरुग्राम' },
};

/** Old or alternate spellings that should show as the modern name. */
export const CITY_CANONICAL: Record<string, string> = { bombay: 'mumbai', poona: 'pune', dhulia: 'dhule', calcutta: 'kolkata', cochin: 'kochi', baroda: 'vadodara', banaras: 'varanasi', allahabad: 'prayagraj', 'पुणें': 'पुणे' };

/** Hindi / Marathi spellings (including common variants) back to the English key, so "गुड़गांव" is Gurgaon on every screen. */
const CITY_REVERSE: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const [k, v] of Object.entries(CITY_NAMES)) {
    m[devNorm(v.hi)] = k;
    m[devNorm(v.mr)] = k;
  }
  Object.assign(m, {
    [devNorm('गुड़गांव')]: 'gurgaon',
    [devNorm('गुडगाव')]: 'gurgaon',
    [devNorm('नागपुर')]: 'nagpur',
    [devNorm('नागपूर')]: 'nagpur',
    [devNorm('कोल्हापुर')]: 'kolhapur',
    [devNorm('कोल्हापूर')]: 'kolhapur',
  });
  return m;
})();

export function localDistrict(district: string, language: string): string {
  const l = toL3(language);
  if (!district) return district;
  const raw = district.trim();
  const key = /[ऀ-ॿ]/.test(raw) ? CITY_REVERSE[devNorm(raw)] ?? raw.toLowerCase() : raw.toLowerCase();
  const canonical = CITY_CANONICAL[key] ?? key;
  const proper = /^[a-z]/.test(canonical) ? canonical.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : canonical;
  if (l === 'en') return proper;
  const hit = CITY_NAMES[canonical];
  return hit ? hit[l] : proper;
}

/** "Goa, Goa" and "Delhi, Delhi (NCT)" read as one place: drop the repeat. */
export function placeLine(district: string, state: string): string {
  const strip = (x: string) => devNorm((x || '').toLowerCase()).replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  if (!district) return state;
  return strip(district) === strip(state) ? state : `${district}, ${state}`;
}

// ---------------------------------------------------------------------------
// Chips
// ---------------------------------------------------------------------------

export const PLACE_CHIP_LABELS: Record<string, { en: string; hi: string; mr: string }> = {
  Kolhapur: { en: 'Kolhapur, Maharashtra', hi: 'कोल्हापुर, महाराष्ट्र', mr: 'कोल्हापूर, महाराष्ट्र' },
  Indore: { en: 'Indore, Madhya Pradesh', hi: 'इंदौर, मध्य प्रदेश', mr: 'इंदूर, मध्य प्रदेश' },
  Patna: { en: 'Patna, Bihar', hi: 'पटना, बिहार', mr: 'पाटणा, बिहार' },
  Surat: { en: 'Surat, Gujarat', hi: 'सूरत, गुजरात', mr: 'सुरत, गुजरात' },
  Jaipur: { en: 'Jaipur, Rajasthan', hi: 'जयपुर, राजस्थान', mr: 'जयपूर, राजस्थान' },
  Coimbatore: { en: 'Coimbatore, Tamil Nadu', hi: 'कोयंबटूर, तमिलनाडु', mr: 'कोईमतूर, तमिळनाडू' },
};

export const OWNER_CHIP_LABELS: Record<string, { en: string; hi: string; mr: string }> = {
  woman: { en: 'Woman entrepreneur', hi: 'महिला उद्यमी', mr: 'महिला उद्योजिका' },
  general: { en: 'General (individual)', hi: 'सामान्य (व्यक्ति)', mr: 'सर्वसाधारण (व्यक्ती)' },
  scst: { en: 'SC / ST entrepreneur', hi: 'अनुसूचित जाति / जनजाति उद्यमी', mr: 'अनुसूचित जाती / जमाती उद्योजक' },
  obc: { en: 'OBC entrepreneur', hi: 'ओबीसी उद्यमी', mr: 'ओबीसी उद्योजक' },
  shg: { en: 'Self-help group / FPO', hi: 'स्वयं सहायता समूह / किसान उत्पादक संगठन', mr: 'बचत गट / शेतकरी उत्पादक संघटना' },
  company: { en: 'Private Limited / LLP', hi: 'प्राइवेट लिमिटेड / एलएलपी', mr: 'प्रायव्हेट लिमिटेड / एलएलपी' },
};

// Owner buttons for the other eight full-screen languages (machine-written; a native speaker should review).
const OWNER_CHIP_REGIONAL: Record<string, Record<string, string>> = {
  bn: { woman: 'মহিলা উদ্যোক্তা', general: 'সাধারণ (ব্যক্তি)', scst: 'SC / ST উদ্যোক্তা', obc: 'OBC উদ্যোক্তা', shg: 'স্বনির্ভর গোষ্ঠী / FPO', company: 'প্রাইভেট লিমিটেড / LLP' },
  te: { woman: 'మహిళా పారిశ్రామికవేత్త', general: 'జనరల్ (వ్యక్తి)', scst: 'SC / ST పారిశ్రామికవేత్త', obc: 'OBC పారిశ్రామికవేత్త', shg: 'స్వయం సహాయక సంఘం / FPO', company: 'ప్రైవేట్ లిమిటెడ్ / LLP' },
  ta: { woman: 'பெண் தொழில்முனைவோர்', general: 'பொது (தனிநபர்)', scst: 'SC / ST தொழில்முனைவோர்', obc: 'OBC தொழில்முனைவோர்', shg: 'சுய உதவிக் குழு / FPO', company: 'பிரைவேட் லிமிடெட் / LLP' },
  gu: { woman: 'મહિલા ઉદ્યોગસાહસિક', general: 'સામાન્ય (વ્યક્તિ)', scst: 'SC / ST ઉદ્યોગસાહસિક', obc: 'OBC ઉદ્યોગસાહસિક', shg: 'સ્વસહાય જૂથ / FPO', company: 'પ્રાઇવેટ લિમિટેડ / LLP' },
  kn: { woman: 'ಮಹಿಳಾ ಉದ್ಯಮಿ', general: 'ಸಾಮಾನ್ಯ (ವ್ಯಕ್ತಿ)', scst: 'SC / ST ಉದ್ಯಮಿ', obc: 'OBC ಉದ್ಯಮಿ', shg: 'ಸ್ವಸಹಾಯ ಗುಂಪು / FPO', company: 'ಪ್ರೈವೇಟ್ ಲಿಮಿಟೆಡ್ / LLP' },
  ml: { woman: 'വനിതാ സംരംഭക', general: 'പൊതു (വ്യക്തി)', scst: 'SC / ST സംരംഭകൻ', obc: 'OBC സംരംഭകൻ', shg: 'സ്വയം സഹായ സംഘം / FPO', company: 'പ്രൈവറ്റ് ലിമിറ്റഡ് / LLP' },
  pa: { woman: 'ਮਹਿਲਾ ਉੱਦਮੀ', general: 'ਆਮ (ਵਿਅਕਤੀ)', scst: 'SC / ST ਉੱਦਮੀ', obc: 'OBC ਉੱਦਮੀ', shg: 'ਸਵੈ-ਸਹਾਇਤਾ ਸਮੂਹ / FPO', company: 'ਪ੍ਰਾਈਵੇਟ ਲਿਮਟਿਡ / LLP' },
  or: { woman: 'ମହିଳା ଉଦ୍ୟୋଗୀ', general: 'ସାଧାରଣ (ବ୍ୟକ୍ତି)', scst: 'SC / ST ଉଦ୍ୟୋଗୀ', obc: 'OBC ଉଦ୍ୟୋଗୀ', shg: 'ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ / FPO', company: 'ପ୍ରାଇଭେଟ୍ ଲିମିଟେଡ୍ / LLP' },
};

/** Label for an owner button: hand-written for English, Hindi and Marathi; the other eight screens use their own script. */
export function ownerChipLabel(key: string, languageCode: string, lang3: 'en' | 'hi' | 'mr'): string {
  if (lang3 !== 'en') return OWNER_CHIP_LABELS[key][lang3];
  return OWNER_CHIP_REGIONAL[languageCode]?.[key] ?? OWNER_CHIP_LABELS[key].en;
}

export const CATEGORY_LABELS: Record<ApplicantCategory, { en: string; hi: string; mr: string }> = {
  General: { en: 'General', hi: 'सामान्य', mr: 'सर्वसाधारण' },
  'Women-Owned (>=51%)': { en: 'Woman-owned', hi: 'महिला स्वामित्व', mr: 'महिला मालकी' },
  SC: { en: 'SC', hi: 'SC', mr: 'SC' },
  ST: { en: 'ST', hi: 'ST', mr: 'ST' },
  OBC: { en: 'OBC', hi: 'OBC', mr: 'OBC' },
  'Divyangjan (PwD)': { en: 'Person with disability', hi: 'दिव्यांग', mr: 'दिव्यांग' },
  'Ex-Servicemen': { en: 'Ex-serviceman', hi: 'पूर्व सैनिक', mr: 'माजी सैनिक' },
  Minorities: { en: 'Minority', hi: 'अल्पसंख्यक', mr: 'अल्पसंख्याक' },
  'Youth / First-Time Entrepreneur': { en: 'First-time entrepreneur', hi: 'पहली बार उद्यमी', mr: 'पहिल्यांदा उद्योजक' },
  'SHG / FPO / Cooperative': { en: 'Self-help group / FPO', hi: 'स्वयं सहायता समूह / FPO', mr: 'बचत गट / FPO' },
};

export const OWNERSHIP_LABELS: Record<EnterpriseOwnership, { en: string; hi: string; mr: string }> = {
  Proprietorship: { en: 'Proprietorship', hi: 'एकल स्वामित्व', mr: 'एकल मालकी' },
  'Partnership Firm': { en: 'Partnership firm', hi: 'साझेदारी फर्म', mr: 'भागीदारी फर्म' },
  LLP: { en: 'LLP', hi: 'LLP', mr: 'LLP' },
  'Private Limited Company': { en: 'Private Limited company', hi: 'प्राइवेट लिमिटेड कंपनी', mr: 'प्रायव्हेट लिमिटेड कंपनी' },
  'One Person Company (OPC)': { en: 'One Person Company', hi: 'वन पर्सन कंपनी', mr: 'वन पर्सन कंपनी' },
  'SHG / FPO / Cooperative': { en: 'Group / FPO', hi: 'समूह / FPO', mr: 'गट / FPO' },
};

export function localCategory(cat: string, language: string): string {
  const hit = CATEGORY_LABELS[cat as ApplicantCategory];
  return hit ? hit[toL3(language)] : cat;
}

export function localOwnership(own: string, language: string): string {
  const hit = OWNERSHIP_LABELS[own as EnterpriseOwnership];
  return hit ? hit[toL3(language)] : own;
}

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

/** "₹1.20 lakh", "₹1.20 लाख", or plain rupees for small amounts ("₹13,000"). Latin digits always. */
export function fmtLakhs(lakhs: number, language: string): string {
  const l = toL3(language);
  if (!Number.isFinite(lakhs) || lakhs <= 0) return '₹0';
  if (lakhs < 1) {
    const rupees = Math.max(1000, Math.round((lakhs * 100000) / 1000) * 1000);
    return `₹${rupees.toLocaleString('en-IN')}`;
  }
  if (lakhs >= 100) {
    const crore = l === 'en' ? 'crore' : l === 'mr' ? 'कोटी' : 'करोड़';
    return `₹${(lakhs / 100).toFixed(2)} ${crore}`;
  }
  return `₹${lakhs.toFixed(2)} ${l === 'en' ? 'lakh' : 'लाख'}`;
}

export function fmtRupees(rupees: number): string {
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

// ---------------------------------------------------------------------------
// Screen messages
// ---------------------------------------------------------------------------

type Msg<T> = Record<L3, T>;

export const HOME_MSG = {
  skip: { en: 'Skip', hi: 'छोड़ें', mr: 'वगळा' } as Msg<string>,
  skipPlace: {
    en: 'This step cannot be skipped. We need your town or district to show your state’s schemes. Please tap a town below or type the nearest town.',
    hi: 'यह चरण छोड़ा नहीं जा सकता। आपके राज्य की योजनाएँ दिखाने के लिए हमें आपका शहर या जिला चाहिए। नीचे से शहर चुनें या नज़दीकी शहर लिखें।',
    mr: 'ही पायरी वगळता येत नाही. तुमच्या राज्याच्या योजना दाखवण्यासाठी आम्हाला तुमचे शहर किंवा जिल्हा हवा. खालील शहर निवडा किंवा जवळचे शहर लिहा.',
  } as Msg<string>,
  skipBudget: {
    en: 'This step cannot be skipped. We need your budget to work out the loan. Please tap an amount below or type how much you can invest.',
    hi: 'यह चरण छोड़ा नहीं जा सकता। लोन का अंदाज़ा लगाने के लिए हमें आपका बजट चाहिए। नीचे से रकम चुनें या लिखें कि आप कितना लगा सकते हैं।',
    mr: 'ही पायरी वगळता येत नाही. कर्जाचा अंदाज काढण्यासाठी आम्हाला तुमचे बजेट हवे. खालील रक्कम निवडा किंवा किती गुंतवू शकता ते लिहा.',
  } as Msg<string>,
  placeNotFound: {
    en: (x: string) => `We did not find “${x}”. Please say or type the nearest town or district.`,
    hi: (x: string) => `हमें “${x}” नहीं मिला। कृपया नज़दीकी शहर या जिले का नाम बोलें या लिखें।`,
    mr: (x: string) => `आम्हाला “${x}” सापडले नाही. कृपया जवळच्या शहराचे किंवा जिल्ह्याचे नाव सांगा किंवा लिहा.`,
  },
  ideaEmpty: {
    en: 'We could not read a business idea. Please say or type what you want to start, for example tailoring, tea stall or medical store.',
    hi: 'हम व्यवसाय का आइडिया समझ नहीं पाए। कृपया बोलें या लिखें कि आप क्या शुरू करना चाहते हैं, जैसे सिलाई, चाय की टपरी या मेडिकल स्टोर।',
    mr: 'आम्हाला व्यवसायाची कल्पना समजली नाही. कृपया तुम्हाला काय सुरू करायचे आहे ते सांगा किंवा लिहा, उदा. शिवणकाम, चहाची टपरी किंवा मेडिकल स्टोअर.',
  } as Msg<string>,
  ideaWhatSell: {
    en: 'What will your shop sell? For example groceries, medicines, clothes, mobiles or vegetables. Please say or type it.',
    hi: 'आपकी दुकान में क्या बिकेगा? जैसे किराना, दवाइयाँ, कपड़े, मोबाइल या सब्ज़ी। कृपया बोलें या लिखें।',
    mr: 'तुमच्या दुकानात काय विकणार? उदा. किराणा, औषधे, कपडे, मोबाइल किंवा भाजीपाला. कृपया सांगा किंवा लिहा.',
  } as Msg<string>,
  placeVillage: {
    en: (x: string) => `We cannot tell the state from “${x}”. Please say or type your nearest town or district, or the state name, for example Pune or Maharashtra.`,
    hi: (x: string) => `“${x}” से हम राज्य नहीं पहचान पाए। कृपया नज़दीकी शहर या जिले का नाम, या राज्य का नाम बोलें या लिखें, जैसे पुणे या महाराष्ट्र।`,
    mr: (x: string) => `“${x}” वरून आम्हाला राज्य ओळखता आले नाही. कृपया जवळचे शहर किंवा जिल्हा, किंवा राज्याचे नाव सांगा किंवा लिहा, उदा. पुणे किंवा महाराष्ट्र.`,
  },
  budgetNotFound: {
    en: (x: string) => `We could not read an amount from “${x}”. Please say a number, for example 5 lakh or 50,000 rupees.`,
    hi: (x: string) => `“${x}” से हम रकम नहीं समझ पाए। कृपया संख्या बोलें, जैसे 5 लाख या 50,000 रुपये।`,
    mr: (x: string) => `“${x}” मधून आम्हाला रक्कम समजली नाही. कृपया संख्या सांगा, उदा. 5 लाख किंवा 50,000 रुपये.`,
  },
  budgetTooLarge: {
    en: (x: string) => `“${x}” is above what this tool covers (up to ₹50 crore). Please say a smaller amount, for example 5 lakh or 50 lakh.`,
    hi: (x: string) => `“${x}” इस टूल की सीमा (₹50 करोड़ तक) से ज़्यादा है। कृपया कम रकम बोलें, जैसे 5 लाख या 50 लाख।`,
    mr: (x: string) => `“${x}” ही रक्कम या टूलच्या मर्यादेपेक्षा (₹50 कोटी पर्यंत) जास्त आहे. कृपया कमी रक्कम सांगा, उदा. 5 लाख किंवा 50 लाख.`,
  },
  budgetAmbiguous: {
    en: (x: number) => `You said ${x}. Did you mean an amount in lakh or in crore? Please tap one below.`,
    hi: (x: number) => `आपने ${x} कहा। क्या यह लाख में है या करोड़ में? कृपया नीचे से एक चुनें।`,
    mr: (x: number) => `तुम्ही ${x} म्हणालात. ही रक्कम लाखात आहे की कोटीत? कृपया खालील एक निवडा.`,
  },
  ownerNotFound: {
    en: (x: string) => `We did not understand “${x}”. Please tap one of the choices below, or say woman, general, SC, ST, OBC or group.`,
    hi: (x: string) => `हम “${x}” नहीं समझ पाए। नीचे से एक विकल्प चुनें, या बोलें: महिला, सामान्य, SC, ST, OBC या समूह।`,
    mr: (x: string) => `आम्हाला “${x}” समजले नाही. खालील एक पर्याय निवडा, किंवा सांगा: महिला, सर्वसाधारण, SC, ST, OBC किंवा गट.`,
  },
  ownerAssumedTitle: { en: 'We assumed: General category', hi: 'हमने मान लिया: सामान्य श्रेणी', mr: 'आम्ही गृहीत धरले: सर्वसाधारण प्रवर्ग' } as Msg<string>,
  ownerAssumedBody: {
    en: 'You did not tell us your category, so we assumed General. Women, SC, ST, OBC and other groups can get higher subsidy. Tap “Change” to correct it.',
    hi: 'आपने अपनी श्रेणी नहीं बताई, इसलिए हमने सामान्य मान ली। महिला, SC, ST, OBC और अन्य वर्गों को ज़्यादा सब्सिडी मिल सकती है। सही करने के लिए “बदलें” दबाएँ।',
    mr: 'तुम्ही तुमचा प्रवर्ग सांगितला नाही, म्हणून आम्ही सर्वसाधारण गृहीत धरला. महिला, SC, ST, OBC आणि इतर गटांना जास्त अनुदान मिळू शकते. दुरुस्त करण्यासाठी “बदला” दाबा.',
  } as Msg<string>,
  change: { en: 'Change', hi: 'बदलें', mr: 'बदला' } as Msg<string>,
  assumedTag: { en: 'assumed', hi: 'अनुमानित', mr: 'गृहीत' } as Msg<string>,
  budgetWord: { en: 'budget', hi: 'बजट', mr: 'बजेट' } as Msg<string>,
  closestTitle: {
    en: 'We could not tell your business type. Which is closest?',
    hi: 'हम आपके व्यवसाय का प्रकार नहीं पहचान पाए। इनमें से कौन-सा सबसे करीब है?',
    mr: 'आम्हाला तुमच्या व्यवसायाचा प्रकार ओळखता आला नाही. यापैकी कोणता सर्वात जवळ आहे?',
  } as Msg<string>,
  closestChosen: {
    en: 'Showing licences for the closest type you chose.',
    hi: 'आपके चुने सबसे करीबी प्रकार के लाइसेंस दिखा रहे हैं।',
    mr: 'तुम्ही निवडलेल्या सर्वात जवळच्या प्रकारचे परवाने दाखवत आहोत.',
  } as Msg<string>,
  summaryIntro: {
    en: (n: string, p: string) => `Your roadmap for ${n} in ${p} is ready.`,
    hi: (n: string, p: string) => `${p} में ${n} के लिए आपका रोडमैप तैयार है।`,
    mr: (n: string, p: string) => `${p} मधील ${n} साठी तुमचा रोडमॅप तयार आहे.`,
  },
  summaryOutro: {
    en: 'Tap Listen on any card to hear the details, or tap Hear summary to repeat this.',
    hi: 'विवरण सुनने के लिए किसी भी कार्ड पर “सुनें” दबाएँ, या यह दोहराने के लिए “सारांश सुनें” दबाएँ।',
    mr: 'तपशील ऐकण्यासाठी कोणत्याही कार्डवर “ऐका” दाबा, किंवा हे पुन्हा ऐकण्यासाठी “सारांश ऐका” दाबा.',
  } as Msg<string>,
  hearSummary: {
    en: 'Hear summary',
    hi: 'सारांश सुनें',
    mr: 'सारांश ऐका',
  } as Msg<string>,
  listenNote: {
    en: 'These are estimates. Confirm with your District Industries Centre or your bank.',
    hi: 'ये अनुमान हैं। जिला उद्योग केंद्र या अपने बैंक से पुष्टि करें।',
    mr: 'हे अंदाज आहेत. जिल्हा उद्योग केंद्र किंवा तुमच्या बँकेकडे खात्री करा.',
  } as Msg<string>,
  demoLink: {
    en: 'Demo for judges (60 seconds)',
    hi: 'जजों के लिए डेमो (60 सेकंड)',
    mr: 'परीक्षकांसाठी डेमो (60 सेकंद)',
  } as Msg<string>,
  demoBannerTitle: {
    en: (stage: number, secs: number) => `Judge Demo (Marathi voice) · Stage ${stage} of 7 · ${secs}s`,
    hi: (stage: number, secs: number) => `जज डेमो (मराठी आवाज़) · चरण ${stage} / 7 · ${secs} सेकंड`,
    mr: (stage: number, secs: number) => `परीक्षक डेमो (मराठी आवाज) · टप्पा ${stage} / 7 · ${secs} सेकंद`,
  },
  demoBannerTitleHi: {
    en: (stage: number, secs: number) => `Judge Demo (Hindi voice, 1:55) · Stage ${stage} of 7 · ${secs}s`,
    hi: (stage: number, secs: number) => `जज डेमो (हिंदी आवाज़, 1:55) · चरण ${stage} / 7 · ${secs} सेकंड`,
    mr: (stage: number, secs: number) => `परीक्षक डेमो (हिंदी आवाज, 1:55) · टप्पा ${stage} / 7 · ${secs} सेकंद`,
  },
  demoBannerBody: {
    en: 'Kolhapur woman entrepreneur: flour and spice mill (₹25 lakh) · Live voice, 5 cards and advisor questions ·',
    hi: 'कोल्हापुर की महिला उद्यमी: आटा और मसाला चक्की (₹25 लाख) · लाइव आवाज़, 5 कार्ड और सलाहकार के सवाल ·',
    mr: 'कोल्हापूरची महिला उद्योजिका: पिठाची आणि मसाला गिरणी (₹25 लाख) · थेट आवाज, 5 कार्ड आणि सल्लागाराचे प्रश्न ·',
  },
  advisorRuleChecked: {
    en: 'Checked against scheme rules. Estimates, confirm with DIC or your bank.',
    hi: 'योजना के नियमों से जाँचा गया। अनुमान हैं, DIC या अपने बैंक से पुष्टि करें।',
    mr: 'योजनेच्या नियमांशी तपासले. हे अंदाज आहेत, DIC किंवा तुमच्या बँकेकडे खात्री करा.',
  } as Msg<string>,
  advisorAnswer: {
    en: 'Advisor answer. Estimates, confirm with DIC or your bank.',
    hi: 'सलाहकार का उत्तर। अनुमान हैं, DIC या अपने बैंक से पुष्टि करें।',
    mr: 'सल्लागाराचे उत्तर. हे अंदाज आहेत, DIC किंवा तुमच्या बँकेकडे खात्री करा.',
  } as Msg<string>,
  advisorChecking: {
    en: 'Checking scheme rules and your details…',
    hi: 'योजना के नियम और आपकी जानकारी जाँच रहे हैं…',
    mr: 'योजनेचे नियम आणि तुमची माहिती तपासत आहोत…',
  } as Msg<string>,
  speakAdvisor: { en: 'Speak your question', hi: 'अपना सवाल बोलें', mr: 'तुमचा प्रश्न बोला' } as Msg<string>,
  typeHereLabel: { en: 'Or type here', hi: 'या यहाँ लिखें', mr: 'किंवा इथे लिहा' } as Msg<string>,
  newIdea: { en: 'New idea', hi: 'नया आइडिया', mr: 'नवीन कल्पना' } as Msg<string>,
  fullRoadmap: {
    en: 'Full roadmap with details',
    hi: 'विस्तार से पूरा रोडमैप',
    mr: 'तपशीलांसह पूर्ण आराखडा',
  } as Msg<string>,
};

// ---------------------------------------------------------------------------
// Card wording
// ---------------------------------------------------------------------------

/** Plain-language name of the capital scheme the engine picked. */
export function localSchemeName(name: string, stateCode: string, stateName: string, language: string): string {
  const l = toL3(language);
  if (l === 'en') return name;
  const pct = name.match(/\((\d+(?:\.\d+)?)%\)/)?.[1];
  if (/^PMEGP/i.test(name)) return l === 'hi' ? 'PMEGP मार्जिन मनी अनुदान' : 'PMEGP मार्जिन मनी अनुदान';
  if (/^PMFME/i.test(name)) return l === 'hi' ? 'PMFME खाद्य प्रसंस्करण अनुदान (35%)' : 'PMFME अन्न प्रक्रिया अनुदान (35%)';
  if (/State CIS/i.test(name)) {
    const st = localState(stateCode, stateName, language);
    return l === 'hi'
      ? `${st} राज्य पूंजी निवेश सब्सिडी${pct ? ` (${pct}%)` : ''}`
      : `${st} राज्य भांडवली गुंतवणूक अनुदान${pct ? ` (${pct}%)` : ''}`;
  }
  return name;
}
