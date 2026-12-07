import type { EnterpriseProfile } from '../types/msme';
import { normalizeIndicDigits } from './voiceProfileParser';
import { devNorm } from './devanagariNormalize';

/**
 * Helpers for the 4-question voice flow on the home screen
 * (idea -> place -> budget -> owner).
 *
 * They make sure a real user's answers replace the demo profile instead of
 * silently inheriting it, and that the way people actually speak
 * ("Lucknow", "dus lakh", "15 लाख") is understood.
 */

// ---------------------------------------------------------------------------
// 1. Fresh profile for a real user
// ---------------------------------------------------------------------------

/**
 * Starts a real user's journey from neutral values. Keeps loan assumptions
 * (tenure, interest rate) but clears everything that belongs to the demo
 * founder: name, existing Udyam number, GSTIN, category and sector.
 */
export function freshGuidedProfile(current: EnterpriseProfile): EnterpriseProfile {
  return {
    ...current,
    enterpriseName: '',
    promoterName: '',
    existingUdyamNumber: '',
    existingGstin: '',
    category: 'General',
    ownership: 'Proprietorship',
    sector: 'Services',
    tier: 'Micro',
    // Conservative default; the place answer switches it to Rural when a village is mentioned.
    zone: 'Urban / Metro',
  };
}

// ---------------------------------------------------------------------------
// 2. Place -> state (people usually say a city, not a state)
// ---------------------------------------------------------------------------

/** City or district (lower case, English or local script) -> state/UT code. */
export const CITY_TO_STATE: Record<string, string> = {
  // Uttar Pradesh
  lucknow: 'UP', 'लखनऊ': 'UP', kanpur: 'UP', 'कानपुर': 'UP', varanasi: 'UP', banaras: 'UP', 'वाराणसी': 'UP',
  agra: 'UP', 'आगरा': 'UP', prayagraj: 'UP', allahabad: 'UP', 'प्रयागराज': 'UP', meerut: 'UP', 'मेरठ': 'UP',
  ghaziabad: 'UP', 'गाजियाबाद': 'UP', 'ग़ाज़ियाबाद': 'UP', noida: 'UP', 'नोएडा': 'UP', gorakhpur: 'UP', 'गोरखपुर': 'UP',
  bareilly: 'UP', 'बरेली': 'UP', aligarh: 'UP', 'अलीगढ़': 'UP', moradabad: 'UP', 'मुरादाबाद': 'UP', jhansi: 'UP', 'झांसी': 'UP',
  ayodhya: 'UP', 'अयोध्या': 'UP', mathura: 'UP', 'मथुरा': 'UP', saharanpur: 'UP', 'सहारनपुर': 'UP',
  // Bihar
  patna: 'BR', 'पटना': 'BR', muzaffarpur: 'BR', 'मुजफ्फरपुर': 'BR', bhagalpur: 'BR', 'भागलपुर': 'BR',
  darbhanga: 'BR', 'दरभंगा': 'BR', purnia: 'BR', 'पूर्णिया': 'BR',
  // Madhya Pradesh
  indore: 'MP', 'इंदौर': 'MP', bhopal: 'MP', 'भोपाल': 'MP', gwalior: 'MP', 'ग्वालियर': 'MP', jabalpur: 'MP', 'जबलपुर': 'MP',
  ujjain: 'MP', 'उज्जैन': 'MP', rewa: 'MP', 'रीवा': 'MP', satna: 'MP', 'सतना': 'MP',
  // Rajasthan
  jaipur: 'RJ', 'जयपुर': 'RJ', jodhpur: 'RJ', 'जोधपुर': 'RJ', udaipur: 'RJ', 'उदयपुर': 'RJ', kota: 'RJ', 'कोटा': 'RJ',
  ajmer: 'RJ', 'अजमेर': 'RJ', bikaner: 'RJ', 'बीकानेर': 'RJ', alwar: 'RJ', 'अलवर': 'RJ', bhilwara: 'RJ', 'भीलवाड़ा': 'RJ',
  // Maharashtra
  mumbai: 'MH', 'मुंबई': 'MH', pune: 'MH', 'पुणे': 'MH', nagpur: 'MH', 'नागपुर': 'MH', 'नागपूर': 'MH', nashik: 'MH', 'नाशिक': 'MH',
  kolhapur: 'MH', 'कोल्हापुर': 'MH', 'कोल्हापूर': 'MH', aurangabad: 'MH', 'chhatrapati sambhajinagar': 'MH', 'औरंगाबाद': 'MH',
  solapur: 'MH', 'सोलापुर': 'MH', 'सोलापूर': 'MH', thane: 'MH', 'ठाणे': 'MH', satara: 'MH', 'सातारा': 'MH', sangli: 'MH', 'सांगली': 'MH',
  amravati: 'MH', 'अमरावती': 'MH', jalgaon: 'MH', 'जळगाव': 'MH', latur: 'MH', 'लातूर': 'MH', ahmednagar: 'MH', 'अहमदनगर': 'MH',
  // Gujarat
  ahmedabad: 'GJ', 'अहमदाबाद': 'GJ', 'અમદાવાદ': 'GJ', surat: 'GJ', 'सूरत': 'GJ', 'સુરત': 'GJ', vadodara: 'GJ', baroda: 'GJ', 'વડોદરા': 'GJ',
  rajkot: 'GJ', 'राजकोट': 'GJ', 'રાજકોટ': 'GJ', bhavnagar: 'GJ', jamnagar: 'GJ', gandhinagar: 'GJ',
  // Punjab, Haryana, Delhi, Chandigarh
  ludhiana: 'PB', 'लुधियाना': 'PB', 'ਲੁਧਿਆਣਾ': 'PB', amritsar: 'PB', 'अमृतसर': 'PB', 'ਅੰਮ੍ਰਿਤਸਰ': 'PB', jalandhar: 'PB', 'ਜਲੰਧਰ': 'PB',
  patiala: 'PB', 'ਪਟਿਆਲਾ': 'PB', bathinda: 'PB', mohali: 'PB',
  gurugram: 'HR', gurgaon: 'HR', 'गुरुग्राम': 'HR', faridabad: 'HR', 'फरीदाबाद': 'HR', panipat: 'HR', 'पानीपत': 'HR',
  hisar: 'HR', 'हिसार': 'HR', karnal: 'HR', 'करनाल': 'HR', rohtak: 'HR', 'रोहतक': 'HR', ambala: 'HR', sonipat: 'HR',
  delhi: 'DL', 'new delhi': 'DL', 'दिल्ली': 'DL', 'नई दिल्ली': 'DL', chandigarh: 'CH', 'चंडीगढ़': 'CH',
  // Uttarakhand, Himachal, J&K
  dehradun: 'UK', 'देहरादून': 'UK', haridwar: 'UK', 'हरिद्वार': 'UK', haldwani: 'UK', rudrapur: 'UK',
  shimla: 'HP', 'शिमला': 'HP', solan: 'HP', kangra: 'HP', dharamshala: 'HP',
  srinagar: 'JK', jammu: 'JK', 'जम्मू': 'JK', leh: 'LA',
  // Chhattisgarh, Jharkhand, Odisha, West Bengal
  raipur: 'CG', 'रायपुर': 'CG', bilaspur: 'CG', 'बिलासपुर': 'CG', durg: 'CG', bhilai: 'CG',
  ranchi: 'JH', 'रांची': 'JH', jamshedpur: 'JH', 'जमशेदपुर': 'JH', dhanbad: 'JH', 'धनबाद': 'JH', bokaro: 'JH',
  bhubaneswar: 'OD', 'ଭୁବନେଶ୍ୱର': 'OD', cuttack: 'OD', 'କଟକ': 'OD', rourkela: 'OD', sambalpur: 'OD', berhampur: 'OD',
  kolkata: 'WB', calcutta: 'WB', 'কলকাতা': 'WB', 'कोलकाता': 'WB', howrah: 'WB', 'হাওড়া': 'WB', siliguri: 'WB', 'শিলিগুড়ি': 'WB',
  durgapur: 'WB', asansol: 'WB', kharagpur: 'WB',
  // South
  bengaluru: 'KA', bangalore: 'KA', 'ಬೆಂಗಳೂರು': 'KA', mysuru: 'KA', mysore: 'KA', 'ಮೈಸೂರು': 'KA', hubli: 'KA', hubballi: 'KA',
  mangaluru: 'KA', mangalore: 'KA', belagavi: 'KA', belgaum: 'KA', davangere: 'KA', kalaburagi: 'KA',
  chennai: 'TN', 'சென்னை': 'TN', coimbatore: 'TN', 'கோயம்புத்தூர்': 'TN', madurai: 'TN', 'மதுரை': 'TN', tiruppur: 'TN', 'திருப்பூர்': 'TN',
  salem: 'TN', tiruchirappalli: 'TN', trichy: 'TN', erode: 'TN', vellore: 'TN', tirunelveli: 'TN',
  hyderabad: 'TS', 'హైదరాబాద్': 'TS', warangal: 'TS', 'వరంగల్': 'TS', karimnagar: 'TS', nizamabad: 'TS', khammam: 'TS',
  visakhapatnam: 'AP', vizag: 'AP', 'విశాఖపట్నం': 'AP', vijayawada: 'AP', 'విజయవాడ': 'AP', guntur: 'AP', tirupati: 'AP',
  nellore: 'AP', kurnool: 'AP', kakinada: 'AP', anantapur: 'AP',
  kochi: 'KL', cochin: 'KL', ernakulam: 'KL', 'കൊച്ചി': 'KL', thiruvananthapuram: 'KL', trivandrum: 'KL', 'തിരുവനന്തപുരം': 'KL',
  kozhikode: 'KL', calicut: 'KL', thrissur: 'KL', kollam: 'KL', kannur: 'KL', palakkad: 'KL',
  panaji: 'GA', margao: 'GA', 'पणजी': 'GA', puducherry: 'PY', pondicherry: 'PY',
  // North-East
  guwahati: 'AS', 'গুৱাহাটী': 'AS', dibrugarh: 'AS', jorhat: 'AS', silchar: 'AS', shillong: 'ML', imphal: 'MN',
  agartala: 'TR', aizawl: 'MZ', kohima: 'NL', dimapur: 'NL', itanagar: 'AR', gangtok: 'SK',
  'port blair': 'AN',
  // Common local spellings and old names (R2-16)
  bombay: 'MH', 'बॉम्बे': 'MH', 'बंबई': 'MH', 'navi mumbai': 'MH', 'नवी मुंबई': 'MH', 'नवी मुम्बई': 'MH', dhule: 'MH', dhulia: 'MH',
  'धुळे': 'MH', 'धुले': 'MH', vasai: 'MH', virar: 'MH', 'vasai virar': 'MH', 'वसई': 'MH', 'विरार': 'MH', 'वसई विरार': 'MH',
  kalyan: 'MH', 'कल्याण': 'MH', dombivli: 'MH', bhiwandi: 'MH', 'भिवंडी': 'MH', ulhasnagar: 'MH', nanded: 'MH', 'नांदेड': 'MH',
  akola: 'MH', 'अकोला': 'MH', beed: 'MH', 'बीड': 'MH', parbhani: 'MH', 'परभणी': 'MH', osmanabad: 'MH', 'उस्मानाबाद': 'MH',
  ratnagiri: 'MH', 'रत्नागिरी': 'MH', jalna: 'MH', 'जालना': 'MH', wardha: 'MH', 'वर्धा': 'MH', yavatmal: 'MH', 'यवतमाळ': 'MH',
  chandrapur: 'MH', 'चंद्रपूर': 'MH', malegaon: 'MH', 'मालेगाव': 'MH', ichalkaranji: 'MH', 'इचलकरंजी': 'MH', baramati: 'MH',
  'बारामती': 'MH', pimpri: 'MH', chinchwad: 'MH', 'पिंपरी': 'MH', 'पिंपरी चिंचवड': 'MH', 'पुणें': 'MH', poona: 'MH',
  hapur: 'UP', 'हापुड़': 'UP', 'हापुड': 'UP', firozabad: 'UP', 'फिरोजाबाद': 'UP', mirzapur: 'UP', 'मिर्जापुर': 'UP', sultanpur: 'UP',
  etawah: 'UP', bulandshahr: 'UP', 'बुलंदशहर': 'UP', muzaffarnagar: 'UP', 'मुजफ्फरनगर': 'UP', shahjahanpur: 'UP', rampur: 'UP',
  budaun: 'UP', sitapur: 'UP', faizabad: 'UP', gonda: 'UP', basti: 'UP', azamgarh: 'UP', 'आजमगढ़': 'UP', jaunpur: 'UP', ballia: 'UP',
  deoria: 'UP', unnao: 'UP', 'उन्नाव': 'UP', raebareli: 'UP', 'रायबरेली': 'UP', hardoi: 'UP', bijnor: 'UP', amroha: 'UP',
  sambhal: 'UP', hathras: 'UP', etah: 'UP', mainpuri: 'UP', kannauj: 'UP', 'कन्नौज': 'UP', farrukhabad: 'UP', orai: 'UP', banda: 'UP',
  lalitpur: 'UP', 'greater noida': 'UP', 'ग्रेटर नोएडा': 'UP',
  'गुड़गांव': 'HR', 'गुडगाव': 'HR', 'गुड़गाँव': 'HR', bahadurgarh: 'HR', jind: 'HR', sirsa: 'HR', kaithal: 'HR',
  yamunanagar: 'HR', rewari: 'HR', bhiwani: 'HR', palwal: 'HR', narnaul: 'HR', 'सोनीपत': 'HR', 'अंबाला': 'HR',
  bhiwadi: 'RJ', 'भिवाड़ी': 'RJ', 'भिवाडी': 'RJ', sikar: 'RJ', pali: 'RJ', bharatpur: 'RJ', 'sri ganganagar': 'RJ', churu: 'RJ',
  jhunjhunu: 'RJ', tonk: 'RJ', barmer: 'RJ', nagaur: 'RJ', dausa: 'RJ', chittorgarh: 'RJ', 'सीकर': 'RJ', 'भरतपुर': 'RJ',
  morbi: 'GJ', navsari: 'GJ', bharuch: 'GJ', valsad: 'GJ', vapi: 'GJ', mehsana: 'GJ', junagadh: 'GJ', porbandar: 'GJ',
  surendranagar: 'GJ', palanpur: 'GJ', 'गांधीनगर': 'GJ',
  dewas: 'MP', 'देवास': 'MP', ratlam: 'MP', 'रतलाम': 'MP', khandwa: 'MP', burhanpur: 'MP', chhindwara: 'MP', 'छिंदवाड़ा': 'MP',
  hoshangabad: 'MP', narmadapuram: 'MP', shivpuri: 'MP', vidisha: 'MP', mandsaur: 'MP', neemuch: 'MP', khargone: 'MP', betul: 'MP',
  damoh: 'MP', katni: 'MP', singrauli: 'MP',
  arrah: 'BR', begusarai: 'BR', chhapra: 'BR', samastipur: 'BR', sasaram: 'BR', hajipur: 'BR', munger: 'BR', katihar: 'BR',
  sitamarhi: 'BR', 'आरा': 'BR', 'छपरा': 'BR',
  'मंडी हिमाचल': 'HP', 'mandi himachal': 'HP', 'mandi hp': 'HP',
};

/**
 * Names that are also ordinary words: "puri" (food), "gaya" (went), "sagar", "anand", "mandi" (market).
 * They count as a town only when the whole answer is just that name (or "name, state"),
 * never inside "sabji mandi ke paas".
 */
const AMBIGUOUS_PLACE_WORDS: Record<string, string> = {
  mandi: 'HP', 'मंडी': 'HP', puri: 'OD', gaya: 'BR', 'गया': 'BR', sagar: 'MP', 'सागर': 'MP', anand: 'GJ', 'आनंद': 'GJ',
  'पुरी': 'OD',
};

/** Words that make an answer a landmark or a market, not a town name. */
const LANDMARK_WORDS = [
  'sabji', 'sabzi', 'subzi', 'sabjee', 'सब्जी', 'सब्ज़ी', 'भाजी', 'भाजीपाला', 'fruit', 'phal', 'फल', 'anaj', 'अनाज', 'market', 'bazaar', 'bazar',
  'बाजार', 'बाज़ार', 'मार्केट', 'haat', 'हाट', 'chowk', 'चौक', 'bus', 'stand', 'station', 'स्टेशन', 'naka', 'नाका', 'road', 'ke paas', 'near', 'nearby',
  'paas', 'पास', 'जवळ', 'के पास', 'ke bagal', 'bagal', 'बगल', 'mandir', 'मंदिर', 'school', 'hospital',
];

const VILLAGE_WORDS = [
  'village', 'gaon', 'gaav', 'gav', 'gram', 'rural', 'dehat', 'taluka', 'tehsil', 'block',
  'गांव', 'गाँव', 'गाव', 'गावात', 'ग्राम', 'देहात', 'तहसील', 'तालुका', 'গ্রাম', 'கிராமம்', 'గ్రామం', 'ગામ', 'ಗ್ರಾಮ', 'ഗ്രാമം', 'ਪਿੰਡ', 'ଗ୍ରାମ',
];

function containsWord(haystack: string, needle: string): boolean {
  const n = devNorm(needle.toLowerCase());
  if (/^[a-z][a-z\s.-]*$/.test(n)) {
    const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, 'i').test(haystack);
  }
  return haystack.includes(n);
}

function titleCase(s: string): string {
  return /^[a-z]/.test(s) ? s.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : s;
}

export interface PlaceResolution {
  /** State/UT code found from a known city, or null if none matched. */
  stateCode: string | null;
  /** Canonical city/district name when a known city was mentioned. */
  district: string | null;
  /** True when the speaker mentioned a village / rural area. */
  isVillage: boolean;
}

/** Finds the state from a city name said in English or a local script. */
export function resolvePlaceFromCity(text: string): PlaceResolution {
  const lower = devNorm(normalizeIndicDigits(text).toLowerCase());
  const isVillage = VILLAGE_WORDS.some((w) => containsWord(lower, w));
  // Longest names first so "new delhi" wins over "delhi".
  const entries = Object.entries(CITY_TO_STATE).sort((a, b) => b[0].length - a[0].length);
  for (const [city, code] of entries) {
    if (containsWord(lower, city)) {
      return { stateCode: code, district: titleCase(city), isVillage };
    }
  }
  // Names that are also everyday words: accept only a bare answer such as "Puri" or "Gaya, Bihar".
  const words = lower.split(/[\s,]+/).filter(Boolean);
  const hasLandmark = LANDMARK_WORDS.some((w) => containsWord(lower, w));
  if (words.length <= 2 && !hasLandmark) {
    for (const [name, code] of Object.entries(AMBIGUOUS_PLACE_WORDS)) {
      if (words.includes(name)) return { stateCode: code, district: titleCase(name), isVillage };
    }
  }
  return { stateCode: null, district: null, isVillage };
}

// ---------------------------------------------------------------------------
// 3. Spoken budget -> lakhs
// ---------------------------------------------------------------------------

const NUMBER_WORDS: Record<string, number> = {
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, 'twenty five': 25, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, half: 0.5,
  // Hinglish (romanised Hindi)
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, chhah: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10, dus: 10, gyarah: 11, barah: 12, pandrah: 15,
  bees: 20, bis: 20, pachees: 25, pachchees: 25, tees: 30, chalis: 40, chalees: 40, pachas: 50, pachaas: 50,
  saath: 60, sattar: 70, assi: 80, nabbe: 90, sau: 100, dedh: 1.5, dhai: 2.5, adhai: 2.5,
  // Hindi (Devanagari)
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9,
  'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'पंद्रह': 15, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'चालीस': 40,
  'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100, 'डेढ़': 1.5, 'ढाई': 2.5,
  // Marathi
  'दोन': 2, 'पाच': 5, 'सहा': 6, 'नऊ': 9, 'दहा': 10, 'वीस': 20, 'पंचवीस': 25, 'पन्नास': 50, 'शंभर': 100, 'अडीच': 2.5, 'दीड': 1.5,
};

const UNIT_MULTIPLIER_TO_LAKHS: Array<[RegExp, number]> = [
  // 1 arab = 100 crore = 10,000 lakh: far above any project this app can plan, so it is refused later (never read as 1 lakh).
  [/^(arab|arabs|arb|अरब|अब्ज)$/i, 10000],
  [/^(crore|crores|cr|karod|karor|करोड़|करोड|कोटी|কোটি|கோடி|కోట్లు|కోటి|કરોડ|ಕೋಟಿ|കോടി|ਕਰੋੜ|କୋଟି)$/i, 100],
  [/^(lakh|lakhs|lac|lacs|laakh|lakh\.|lk|l|लाख|লাখ|লক্ষ|லட்சம்|లక్షలు|లక్ష|લાખ|ಲಕ್ಷ|ലക്ഷം|ਲੱਖ|ଲକ୍ଷ)$/i, 1],
  [/^(thousand|hazar|hazaar|hajar|k|हज़ार|हजार|হাজার|ஆயிரம்|వేలు|હજાર|ಸಾವಿರ|ആയിരം|ਹਜ਼ਾਰ|ହଜାର)$/i, 0.01],
];

/** "saade teen lakh" = 3.5 lakh; "sava lakh" = 1.25 lakh; "paune do lakh" = 1.75 lakh. */
const HALF_RE = /^(sade|saade|sadhe|sadhey|साढ़े|साढे|साडे|साडेे)$/i;
const SAVA_RE = /^(sava|sawa|savva|sawwa|सवा|सव्वा)$/i;
const PAUNE_RE = /^(paune|paune|पौने|पाऊण|पावणे)$/i;
const FILLER_RE = /^(aur|and|ani|आणि|और|plus|ke|ka)$/i;

function unitOf(tok: string | undefined): number | null {
  if (!tok) return null;
  for (const [pattern, mult] of UNIT_MULTIPLIER_TO_LAKHS) {
    if (pattern.test(tok)) return mult;
  }
  return null;
}

/** Reads one number (digits or a number word) starting at tokens[i]. */
function readNumberAt(tokens: string[], i: number): { value: number; consumed: number; bare: boolean } | null {
  const tok = tokens[i];
  if (tok === undefined) return null;
  if (/^\d+(\.\d+)?$/.test(tok)) return { value: Number(tok), consumed: 1, bare: true };
  const two = `${tok} ${tokens[i + 1] ?? ''}`.trim();
  if (NUMBER_WORDS[two] !== undefined) return { value: NUMBER_WORDS[two], consumed: 2, bare: false };
  if (NUMBER_WORDS[tok] !== undefined) return { value: NUMBER_WORDS[tok], consumed: 1, bare: false };
  return null;
}

/** Adds the "and 50 thousand" part after "2 lakh": 2 lakh 50 hazar = 2.5 lakh. Also reports where it stopped. */
function addSmallerParts(tokens: string[], from: number, firstMult: number, base: number): { total: number; end: number; lastMult: number } {
  let total = base;
  let lastMult = firstMult;
  let j = from;
  for (let guard = 0; guard < 3; guard += 1) {
    while (tokens[j] !== undefined && FILLER_RE.test(tokens[j])) j += 1;
    const num = readNumberAt(tokens, j);
    if (!num) break;
    const mult = unitOf(tokens[j + num.consumed]);
    if (mult === null || mult >= lastMult) break;
    total += num.value * mult;
    lastMult = mult;
    j += num.consumed + 1;
  }
  return { total, end: j, lastMult };
}

/** True when another amount with a unit follows straight away ("10 lakh 5 crore", "3 lakh 5 lakh"): contradictory, so we ask again. */
function followedByAnotherAmount(tokens: string[], from: number): boolean {
  let j = from;
  while (tokens[j] !== undefined && FILLER_RE.test(tokens[j])) j += 1;
  const num = readNumberAt(tokens, j);
  return Boolean(num) && unitOf(tokens[j + (num?.consumed ?? 0)]) !== null;
}

export type BudgetReading =
  | { kind: 'amount'; lakhs: number }
  /** A bare number such as "100" or "500": could be thousands of rupees or lakhs. Ask, never guess. */
  | { kind: 'ambiguous'; said: number; options: number[] }
  | { kind: 'none' };

function prepareAmountText(text: string): string[] {
  const cleaned = normalizeIndicDigits(text)
    .toLowerCase()
    .replace(/₹|rs\.?|rupees?|rupaye|रुपये|रुपए|रुपया/g, ' ')
    .replace(/(\d),(?=\d)/g, '$1')
    // "25lakh", "10L", "5.5L" -> "25 lakh", "10 L", "5.5 L"
    .replace(/(\d)(?=[a-zऀ-ॿ])/g, '$1 ')
    .replace(/[?!।,]/g, ' ');
  return cleaned.split(/\s+/).filter(Boolean);
}

/**
 * Reads a spoken budget. Never turns a bare "100" or "500" into crores silently:
 * those come back as `ambiguous` so the screen can ask "1 lakh or 1 crore?".
 */
export function interpretBudget(text: string): BudgetReading {
  const tokens = prepareAmountText(text);
  let bareHit: number | null = null;
  let bareClear: number | null = null;
  let bareSmallRupees = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    let value: number | null = null;
    let consumed = 1;
    let start = i;

    // "saade teen lakh", "sava lakh", "paune do lakh"
    if (HALF_RE.test(tok) || SAVA_RE.test(tok) || PAUNE_RE.test(tok)) {
      const nextIsUnit = unitOf(tokens[i + 1]) !== null;
      if (SAVA_RE.test(tok) && nextIsUnit) {
        value = 1.25;
        consumed = 1;
      } else {
        const num = readNumberAt(tokens, i + 1);
        if (num) {
          value = HALF_RE.test(tok) ? num.value + 0.5 : SAVA_RE.test(tok) ? num.value + 0.25 : num.value - 0.25;
          consumed = 1 + num.consumed;
        }
      }
      start = i;
    } else {
      const num = readNumberAt(tokens, i);
      if (num) {
        value = num.value;
        consumed = num.consumed;
      }
    }
    if (value === null) continue;

    const unitTok = tokens[start + consumed];
    const mult = unitOf(unitTok);
    if (mult !== null) {
      const parts = addSmallerParts(tokens, start + consumed + 1, mult, value * mult);
      // Two competing amounts ("10 lakh 5 crore"): never silently keep the first one.
      if (followedByAnotherAmount(tokens, parts.end)) return { kind: 'none' };
      return { kind: 'amount', lakhs: Number(parts.total.toFixed(2)) };
    }
    // A bare word number without a unit (e.g. "do") is too ambiguous; skip it.
    if (!/^\d/.test(tok)) continue;
    // Bare digits: 100,000 and above are rupees; small numbers (up to 49) are lakhs.
    // A number with a unit anywhere in the sentence wins over a bare one, so keep scanning.
    if (value >= 10000) {
      if (bareClear === null) bareClear = Number((value / 100000).toFixed(2));
    } else if (value > 0 && value < 50) {
      if (bareClear === null) bareClear = value;
    } else if (value >= 1000 && value < 10000) {
      // "5000" / "2000": rupees (too small for a business plan) or lakhs (unrealistic)? Ask for a clearer amount.
      bareSmallRupees = true;
    } else if (value >= 50 && bareHit === null) {
      // 50 to 9,999 with no unit: thousands of rupees, or lakhs?
      bareHit = value;
    }
  }

  if (bareClear !== null) return { kind: 'amount', lakhs: bareClear };
  if (bareSmallRupees && bareHit === null) return { kind: 'none' };
  if (bareHit !== null) {
    const asLakhs = bareHit; // "500" read as 500 lakh = 5 crore
    const asThousands = Number((bareHit / 100).toFixed(2)); // "500" read as 500 hundred... = 5 lakh
    return { kind: 'ambiguous', said: bareHit, options: [asThousands, asLakhs] };
  }
  return { kind: 'none' };
}

/**
 * Reads a spoken budget and returns it in lakhs.
 * "25 lakh" -> 25, "dus lakh" -> 10, "15 लाख" -> 15, "1.5 crore" -> 150,
 * "50 hazar" -> 0.5, "500000" -> 5. Returns null if no amount was said,
 * or if only a bare number like "100" was said (use interpretBudget to ask).
 */
export function parseSpokenAmountLakhs(text: string): number | null {
  const r = interpretBudget(text);
  return r.kind === 'amount' ? r.lakhs : null;
}
// ---------------------------------------------------------------------------
// 4. Typos and village names (cheap fuzzy match against the city list)
// ---------------------------------------------------------------------------

function levenshtein(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Rough Roman spelling: "Lukhnow" and "Lucknow" become near-equal. */
function cityKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/w/g, 'v')
    .replace(/(kh|gh|ch|jh|bh|dh|th|sh)/g, (m) => m[0])
    .replace(/aa+/g, 'a')
    .replace(/ee+|ii+/g, 'i')
    .replace(/oo+|uu+/g, 'u')
    .replace(/([a-z])\1+/g, '$1');
}

/** Short names that are also ordinary English words are left out of typo matching ("need" is not Beed). */
const NO_TYPO_MATCH = new Set(['beed', 'jind', 'pali', 'tonk', 'arrah', 'banda', 'orai', 'etah', 'basti', 'gonda', 'leh', 'durg', 'kota', 'sikar', 'unnao', 'hapur']);
const LATIN_CITY_KEYS = Object.keys(CITY_TO_STATE).filter((k) => /^[a-z]+$/.test(k) && !NO_TYPO_MATCH.has(k));

/**
 * Finds a known city when the person made a small spelling mistake
 * ("Lukhnow", "Kolhapurr", "Indor"). Only accepts a close match, never a guess.
 */
export function fuzzyResolveCity(text: string): { district: string; stateCode: string } | null {
  const words = (text.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !VILLAGE_WORDS.includes(w));
  for (const word of words) {
    const w = cityKey(word);
    const maxDist = w.length >= 9 ? 2 : 1;
    let best: { key: string; d: number } | null = null;
    for (const key of LATIN_CITY_KEYS) {
      const k = cityKey(key);
      if (Math.abs(k.length - w.length) > maxDist) continue;
      const d = levenshtein(w, k, maxDist);
      if (d <= maxDist && (!best || d < best.d)) best = { key, d };
    }
    if (best) return { district: titleCase(best.key), stateCode: CITY_TO_STATE[best.key] };
  }
  return null;
}

/** What to show back to the person as "the place we did not find". */
export function placeWordForMessage(text: string): string {
  const cleaned = text
    .replace(/\b(village|gaon|gaav|gav|gram|taluka|tehsil|block|mera|meri|mein|me|main|in|at|from)\b/gi, ' ')
    .replace(/(गाँव|गांव|गाव|ग्राम|तालुका|तहसील|मेरा|मेरी|में|मध्ये)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const shown = cleaned || text.trim();
  return shown.length > 30 ? `${shown.slice(0, 30)}…` : shown;
}

// ---------------------------------------------------------------------------
// 5. Owner answer: understand it, or say we did not
// ---------------------------------------------------------------------------

export type OwnerAnswer =
  | { kind: 'matched'; category: EnterpriseProfile['category']; ownership?: EnterpriseProfile['ownership']; /** Said "SC/ST": both groups get the same special-category treatment; show both names. */ scstBoth?: boolean }
  | { kind: 'general' }
  | { kind: 'unsure' }
  | { kind: 'unknown' };

export const UNSURE_RE =
  /nahi\s*pata|nahin\s*pata|pata\s*nahi|pata\s*nahin|malum\s*nahi|maloom\s*nahi|don'?t\s*know|do\s*not\s*know|not\s*sure|no\s*idea|unsure|mahit\s*nahi|mahiti\s*nahi|kalat\s*nahi|thauk\s*nahi|माहीत\s*नाही|माहित\s*नाही|पता\s*नहीं|पता\s*नही|नहीं\s*पता|मालूम\s*नहीं|कळत\s*नाही|ठाऊक\s*नाही|समझ\s*नहीं/i;

/** Understands who owns the business. Never silently picks "General" for an answer it did not understand. */
export function parseOwnerAnswer(rawText: string): OwnerAnswer {
  const text = normalizeIndicDigits(rawText).toLowerCase();
  if (UNSURE_RE.test(text)) return { kind: 'unsure' };
  if (/woman|women|female|lady|ladies|ladki|mahila|mahill?a|aurat|stri\b|bai\b|biwi|bibi|patni|wife|bayko|baiko|mulgi|बीवी|पत्नी|बायको|महिला|औरत|स्त्री|महिळ|স্ত্রী|মহিলা|নারী|மகளிர்|பெண்|మహిళ|મહિલા|ಮಹಿಳ|വനിത|സ്ത്രീ|ਮਹਿਲਾ|ਔਰਤ|ମହିଳା/i.test(text)) {
    return { kind: 'matched', category: 'Women-Owned (>=51%)' };
  }
  if (/shg|fpo|group|samuh|samooh|bachat|sahkari|sahakari|coop|समूह|बचत|गट|सहकारी|सहकार/i.test(text)) {
    return { kind: 'matched', category: 'SHG / FPO / Cooperative', ownership: 'SHG / FPO / Cooperative' };
  }
  const isSc = /\bsc\b|scheduled\s*caste|अनुसूचित\s*जाती|अनुसूचित\s*जाति/.test(text);
  const isSt = /\bst\b|tribal|adivasi|scheduled\s*tribe|आदिवासी|अनुसूचित\s*जमात/.test(text);
  if (isSc && isSt) return { kind: 'matched', category: 'SC', scstBoth: true };
  if (isSc) return { kind: 'matched', category: 'SC' };
  if (isSt) return { kind: 'matched', category: 'ST' };
  if (/\bobc\b|other\s*backward|backward\s*class|ओबीसी|इतर\s*मागास|पिछड़ा|पिछडा/.test(text)) return { kind: 'matched', category: 'OBC' };
  if (/minorit|अल्पसंख्यक|अल्पसंख्याक/.test(text)) return { kind: 'matched', category: 'Minorities' };
  if (/ex[\s-]?serviceman|ex[\s-]?servicemen|पूर्व\s*सैनिक|माजी\s*सैनिक/.test(text)) return { kind: 'matched', category: 'Ex-Servicemen' };
  if (/divyang|disabled|handicap|दिव्यांग|अपंग/.test(text)) return { kind: 'matched', category: 'Divyangjan (PwD)' };
  if (/\bllp\b|limited\s*liability\s*partnership|एलएलपी/.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'LLP' };
  }
  if (/\bopc\b|one\s*person\s*company/.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'One Person Company (OPC)' };
  }
  if (/partnership|saajhedari|sajhedari|bhagidari|साझेदारी|साझेदार|भागीदारी|भागीदार/.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'Partnership Firm' };
  }
  if (/pvt|private\s*limited|company|प्रायव्हेट|प्राइवेट/.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'Private Limited Company' };
  }
  if (/\bgen\b|jenral|jeneral|janral|khula|खुला|general|open\s*category|samanya|saamanya|sarvasadharan|individual|proprietor|myself|swayam|khud|सामान्य|सर्वसाधारण|जनरल|व्यक्तिगत|स्वतः|खुद|मैं|मी/.test(text)) {
    return { kind: 'general' };
  }
  return { kind: 'unknown' };
}

// ---------------------------------------------------------------------------
// 5. Is the business idea usable? ("." and "shop" are not)
// ---------------------------------------------------------------------------

/** Nothing readable was said or typed: only punctuation or symbols. */
export function isEmptyIdea(text: string): boolean {
  return !/[\p{L}\p{N}]/u.test(text || '');
}

const SHOP_WORDS = new Set(['shop', 'store', 'stor', 'dukan', 'dukaan', 'dukaanadari', 'dukandari', 'dukanadari', 'dukane', 'दुकान', 'दुकाने', 'दुकानदारी', 'स्टोर', 'स्टोअर']);
const IDEA_FILLER = new Set([
  'a', 'an', 'the', 'my', 'i', 'want', 'wanna', 'to', 'open', 'start', 'starting', 'a', 'small', 'new', 'one', 'some', 'your', 'own', 'make', 'run', 'set', 'up', 'please',
  'ek', 'mera', 'meri', 'mere', 'apni', 'apna', 'ka', 'ki', 'ke', 'kholna', 'kholni', 'hai', 'hain', 'karna', 'karni', 'chahta', 'chahti', 'chahiye', 'suru', 'shuru', 'shuruat', 'chhoti', 'chhota', 'choti', 'chota', 'nayi', 'naya', 'mujhe', 'main', 'mai',
  'mala', 'maza', 'majha', 'majhi', 'kara', 'karaycha', 'karaychi', 'karayche', 'aahe', 'ahe', 'ek', 'lahan', 'nava', 'navin', 'ughadaychi', 'ughadaycha', 'saru',
  'एक', 'मेरा', 'मेरी', 'अपनी', 'अपना', 'का', 'की', 'के', 'खोलना', 'खोलनी', 'है', 'हैं', 'करना', 'चाहता', 'चाहती', 'चाहिए', 'शुरू', 'छोटी', 'छोटा', 'नई', 'नया', 'मुझे', 'मैं',
  'मला', 'माझी', 'माझा', 'माझे', 'सुरू', 'करायची', 'करायचा', 'करायचे', 'आहे', 'लहान', 'नवीन', 'उघडायची', 'उघडायचे', 'करा',
]);

/**
 * "shop", "dukan", "meri dukan kholni hai": a shop, but we do not know what it sells.
 * The screen asks "what do you sell?" instead of guessing a kirana store.
 */
export function isBareShopIdea(text: string): boolean {
  const tokens = (text || '')
    .toLowerCase()
    .replace(/[.,!?;:()\-–—"'“”।]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return false;
  const hasShop = tokens.some((t) => SHOP_WORDS.has(t));
  if (!hasShop) return false;
  return tokens.every((t) => SHOP_WORDS.has(t) || IDEA_FILLER.has(t));
}
