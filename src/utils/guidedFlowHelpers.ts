import type { EnterpriseProfile } from '../types/msme';
import { normalizeIndicDigits } from './voiceProfileParser';
import { foldIndic, frx } from './indicFold';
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

// Number words 1-100. Hindi and Marathi have one word for every number up to 100; English builds "thirty five" from two words.
const EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// Index = value (1..100). Some entries carry spelling variants separated by "/".
const HI_WORDS = ['', 'एक', 'दो', 'तीन', 'चार', 'पांच/पाँच', 'छह/छः/छे/छै', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह/पन्द्रह/पंदरह', 'सोलह', 'सत्रह', 'अठारह/अट्ठारह', 'उन्नीस', 'बीस',
  'इक्कीस', 'बाईस/बाइस', 'तेईस/तेइस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस/सत्ताइस', 'अट्ठाईस/अठाईस/अट्ठाइस', 'उनतीस/उन्तीस', 'तीस',
  'इकतीस/इकत्तीस', 'बत्तीस', 'तैंतीस/तेंतीस/तैतीस', 'चौंतीस/चौतीस', 'पैंतीस/पैतीस', 'छत्तीस', 'सैंतीस/सैतीस', 'अड़तीस/अठतीस', 'उनतालीस/उन्तालीस', 'चालीस',
  'इकतालीस/इकतालिस', 'बयालीस/बयालिस', 'तैंतालीस/तेंतालीस/तैतालीस', 'चौवालीस/चवालीस/चौंवालीस', 'पैंतालीस/पैतालीस', 'छियालीस/छयालीस', 'सैंतालीस/सैतालीस', 'अड़तालीस/अठतालीस', 'उनचास/उन्चास', 'पचास',
  'इक्यावन/इक्यावन', 'बावन', 'तिरपन/तिरेपन', 'चौवन/चौअन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन/अठावन', 'उनसठ/उन्सठ', 'साठ',
  'इकसठ', 'बासठ', 'तिरसठ/तिरेसठ', 'चौंसठ/चौसठ', 'पैंसठ/पैसठ', 'छियासठ/छयासठ', 'सरसठ/सड़सठ', 'अड़सठ', 'उनहत्तर/उन्हत्तर', 'सत्तर',
  'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी/उनासी', 'अस्सी',
  'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सतासी', 'अठासी', 'नवासी', 'नब्बे',
  'इक्यानवे', 'बानवे/बानबे', 'तिरानवे/तिरानबे', 'चौरानवे/चौरानबे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे/अठानवे', 'निन्यानवे/निन्यानबे', 'सौ'];
const MR_WORDS = ['', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा', 'अकरा', 'बारा', 'तेरा', 'चौदा', 'पंधरा', 'सोळा', 'सतरा', 'अठरा', 'एकोणीस/एकोणवीस', 'वीस',
  'एकवीस', 'बावीस', 'तेवीस', 'चोवीस', 'पंचवीस', 'सव्वीस', 'सत्तावीस', 'अठ्ठावीस/अठ्ठावीस/अठावीस', 'एकोणतीस/एकुणतीस', 'तीस',
  'एकतीस', 'बत्तीस', 'तेहतीस/तेहेतीस/तेतीस', 'चौतीस', 'पस्तीस', 'छत्तीस', 'सदतीस/सत्तीस', 'अडतीस', 'एकोणचाळीस/एकोणचाळीस', 'चाळीस',
  'एक्केचाळीस/एक्चाळीस', 'बेचाळीस', 'त्रेचाळीस/तेचाळीस', 'चव्वेचाळीस/चौर्‍याचाळीस', 'पंचेचाळीस/पंचेचाळीस', 'सेहेचाळीस/सेहचाळीस', 'सत्तेचाळीस', 'अठ्ठेचाळीस/अठ्ठेचाळीस', 'एकोणपन्नास', 'पन्नास',
  'एक्कावन्न/एक्कावन', 'बावन्न/बावन', 'त्रेपन्न/त्रेपन', 'चौपन्न/चौपन', 'पंचावन्न/पंचावन', 'छप्पन्न/छप्पन', 'सत्तावन्न/सत्तावन', 'अठ्ठावन्न/अठ्ठावन', 'एकोणसाठ', 'साठ',
  'एकसष्ट', 'बासष्ट', 'त्रेसष्ट', 'चौसष्ट', 'पासष्ट', 'सहासष्ट', 'सदुसष्ट/सत्तासष्ट', 'अडुसष्ट/अडुसष्ठ', 'एकोणसत्तर', 'सत्तर',
  'एक्काहत्तर', 'बाहत्तर', 'त्र्याहत्तर', 'चौर्‍याहत्तर/चौऱ्याहत्तर', 'पंच्याहत्तर', 'शहात्तर/शाहत्तर', 'सत्याहत्तर', 'अठ्ठ्याहत्तर/अठ्याहत्तर', 'एकोणऐंशी', 'ऐंशी',
  'एक्क्याऐंशी', 'ब्याऐंशी', 'त्र्याऐंशी', 'चौऱ्याऐंशी/चौर्‍याऐंशी', 'पंच्याऐंशी', 'शहाऐंशी', 'सत्त्याऐंशी', 'अठ्ठ्याऐंशी', 'एकोणनव्वद', 'नव्वद',
  'एक्क्याण्णव', 'ब्याण्णव', 'त्र्याण्णव', 'चौऱ्याण्णव/चौर्‍याण्णव', 'पंच्याण्णव', 'शहाण्णव', 'सत्त्याण्णव', 'अठ्ठ्याण्णव', 'नव्व्याण्णव/नव्याण्णव', 'शंभर'];

const NUMBER_WORDS: Record<string, number> = {
  // English single words (compounds like "thirty five" are joined in readNumberAt)
  half: 0.5, quarter: 0.25, hundred: 100, dida: 1.5, didh: 1.5, adhich: 2.5, adhicha: 2.5, baarah: 12,
  // Hinglish (romanised Hindi / Marathi)
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, pach: 5, chhe: 6, che: 6, chhah: 6, cheh: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10, dus: 10, daha: 10, gyarah: 11, akra: 11, akara: 11, barah: 12, bara: 12, baara: 12,
  terah: 13, tera: 13, chaudah: 14, chauda: 14, chaudaha: 14, pandrah: 15, pandhra: 15, pandra: 15, pandhara: 15, solah: 16, sola: 16, sol: 16,
  satrah: 17, satra: 17, atharah: 18, athara: 18, athra: 18, unnis: 19, ekonis: 19, ekonvis: 19,
  bees: 20, bis: 20, vis: 20, pachees: 25, pachchees: 25, pachis: 25, pachchis: 25, pachvis: 25, panchvis: 25,
  tees: 30, tis: 30, pantis: 35, paitis: 35, paintis: 35, pastis: 35, chalis: 40, chalees: 40, chaalis: 40, pantalis: 45, paitalis: 45, painttalis: 45, pachtalis: 45,
  pachas: 50, pachaas: 50, pannas: 50, pachpan: 55, pachpann: 55, panchavan: 55, saath: 60, sath: 60, sathh: 60, painsath: 65, paisath: 65, pasasht: 65,
  sattar: 70, satar: 70, pachhattar: 75, pachattar: 75, panchattar: 75, pachahattar: 75, assi: 80, eshi: 80, aishi: 80, pachasi: 85, pachyashi: 85, panchyaishi: 85,
  nabbe: 90, navvad: 90, nabbay: 90, panchanve: 95, pachanve: 95, panchyanna: 95, sau: 100, shambhar: 100,
  dedh: 1.5, deadh: 1.5, dhai: 2.5, paav: 0.25, pav: 0.25, 'पाव': 0.25, don: 2, adhai: 2.5, deed: 1.5, deedh: 1.5, adich: 2.5, adeech: 2.5, aadha: 0.5, adha: 0.5, ardha: 0.5,
  // Marathi / Hindi extras kept from before
  'दीड': 1.5, 'डेढ़': 1.5, 'डेढ': 1.5, 'ढाई': 2.5, 'अडीच': 2.5, 'आधा': 0.5, 'अर्धा': 0.5, 'आधे': 0.5,
};
for (let n = 1; n <= 100; n += 1) {
  for (const w of HI_WORDS[n].split('/')) if (w) NUMBER_WORDS[w] = n;
  for (const w of MR_WORDS[n].split('/')) if (w) NUMBER_WORDS[w] = n;
}

/**
 * Round 5 (R5-4): extra spellings people write for the same number (Hindi spelling in a Marathi sentence and the other way round),
 * plus a spelling-folded index so nukta, long / short vowels, doubled consonants and anusvara never decide whether a number is read.
 */
const EXTRA_NUMBER_SPELLINGS: Record<number, string> = {
  19: 'उन्निस/उन्नीस', 25: 'पच्चिस', 28: 'अठाईस/अठ्ठाईस', 35: 'पैंतिस', 41: 'एकेचाळीस/एक्केचाळीस/एकचालीस', 44: 'चौवालीस/चव्वेचाळीस',
  51: 'एकावन्न/एक्कावन्न/इक्यावन/इक्कावन', 52: 'बावन्न/बावन', 53: 'त्रेपन्न/तिरपन/तिरेपन्न', 54: 'चोपन्न/चौपन्न/चौवन', 55: 'पंचावन्न/पचपन/पचपन्न',
  56: 'छपन्न/छप्पन्न', 57: 'सत्तावन्न/सत्तावन', 58: 'अठ्ठावन्न/अठावन्न', 59: 'एकोणसाठ/उनसठ', 61: 'एकसष्ठ/एकसठ', 62: 'बासष्ठ/बासठ', 63: 'त्रेसष्ठ/तिरसठ',
  64: 'चौसष्ठ/चौंसठ', 65: 'पासष्ठ/पैंसठ', 66: 'सहासष्ठ/छियासठ', 67: 'सदुसष्ठ/सडसठ', 68: 'अडुसष्ठ/अडसठ', 69: 'एकोणसत्तर/उनहत्तर',
  71: 'एकाहत्तर/इकहत्तर', 72: 'बाहत्तर/बहत्तर', 73: 'त्र्याहत्तर/तिहत्तर', 74: 'चौऱ्याहत्तर/चौहत्तर', 75: 'पंचाहत्तर/पचहत्तर/पंच्याहत्तर/पचत्तर', 76: 'शहात्तर/छिहत्तर/छहत्तर',
  77: 'सत्याहत्तर/सतहत्तर/सतत्तर', 78: 'अठ्ठ्याहत्तर/अठहत्तर/अठत्तर', 79: 'एकोणऐंशी/उन्यासी/उनासी', 81: 'एक्क्याऐंशी/इक्यासी', 82: 'ब्याऐंशी/बयासी',
  83: 'त्र्याऐंशी/तिरासी', 84: 'चौऱ्याऐंशी/चौरासी', 85: 'पंच्याऐंशी/पचासी', 86: 'शहाऐंशी/छियासी', 87: 'सत्त्याऐंशी/सत्तासी/सतासी', 88: 'अठ्ठ्याऐंशी/अट्ठासी/अठासी',
  89: 'एकोणनव्वद/नवासी', 91: 'एक्क्याण्णव/इक्यानवे', 92: 'ब्याण्णव/बानवे', 93: 'त्र्याण्णव/तिरानवे', 94: 'चौऱ्याण्णव/चौरानवे', 95: 'पंच्याण्णव/पंचानवे/पचानवे',
  96: 'शहाण्णव/छियानवे', 97: 'सत्त्याण्णव/सत्तानवे', 98: 'अठ्ठ्याण्णव/अट्ठानवे/अठानवे', 99: 'नव्व्याण्णव/निन्यानवे/निन्यानबे',
};
for (const [n, ws] of Object.entries(EXTRA_NUMBER_SPELLINGS)) for (const w of ws.split('/')) if (w && NUMBER_WORDS[w] === undefined) NUMBER_WORDS[w] = Number(n);

/** Spelling key for number words: fold, drop anusvara and the second letter of a doubled consonant (सत्तासी = सतासी). */
function numFold(w: string): string {
  return foldIndic(w).replace(/([\u0915-\u0939])\u094d\1/g, '$1').replace(/\u0902/g, '').replace(/\u094d/g, '');
}
const NUMBER_FOLDED = new Map<string, number>();
const AMBIGUOUS_FOLDED = new Set<string>();
for (const [w, n] of Object.entries(NUMBER_WORDS)) {
  if (!/[\u0900-\u097f]/.test(w) || !Number.isInteger(n)) continue;
  const k = numFold(w);
  const prev = NUMBER_FOLDED.get(k);
  if (prev !== undefined && prev !== n) AMBIGUOUS_FOLDED.add(k);
  else NUMBER_FOLDED.set(k, n);
}
for (const k of AMBIGUOUS_FOLDED) NUMBER_FOLDED.delete(k);
const ROMAN_FOLDED = new Map<string, number>();
for (const [w, n] of Object.entries(NUMBER_WORDS)) {
  if (!/^[a-z]{3,}$/.test(w)) continue;
  const k = foldIndic(w);
  const prev = ROMAN_FOLDED.get(k);
  if (prev !== undefined && prev !== n) ROMAN_FOLDED.set(k, NaN);
  else ROMAN_FOLDED.set(k, n);
}
/** A number word in any common spelling, or undefined. */
function numberWord(tok: string | undefined): number | undefined {
  if (!tok) return undefined;
  if (NUMBER_WORDS[tok] !== undefined) return NUMBER_WORDS[tok];
  if (KN_TA_WORDS[tok] !== undefined) return KN_TA_WORDS[tok];
  if (/[\u0900-\u097f]/.test(tok)) return NUMBER_FOLDED.get(numFold(tok));
  const r = /^[a-z]{3,}$/.test(tok) ? ROMAN_FOLDED.get(foldIndic(tok)) : undefined;
  return r !== undefined && !Number.isNaN(r) ? r : undefined;
}
// English 1-19, and the tens on their own
EN_ONES.forEach((w, n) => {
  if (w) NUMBER_WORDS[w] = n;
});
Object.entries(EN_TENS).forEach(([w, n]) => {
  NUMBER_WORDS[w] = n;
});
// "do" (Hinglish two) and the English letter "ek" clash with nothing here; kept as before.

/** Kannada and Tamil spoken numbers (the common round ones a budget uses). Other forms are asked again, never guessed. */
const KN_TA_WORDS: Record<string, number> = {
  'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10,
  'ಹನ್ನೆರಡು': 12, 'ಹದಿನೈದು': 15, 'ಇಪ್ಪತ್ತು': 20, 'ಇಪ್ಪತ್ತೈದು': 25, 'ಮೂವತ್ತು': 30, 'ನಲವತ್ತು': 40, 'ಐವತ್ತು': 50,
  'ಅರವತ್ತು': 60, 'ಎಪ್ಪತ್ತು': 70, 'ಎಂಬತ್ತು': 80, 'ತೊಂಬತ್ತು': 90, 'ನೂರು': 100,
  'ஒன்று': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10,
  'பன்னிரண்டு': 12, 'பதினைந்து': 15, 'இருபது': 20, 'இருபத்தைந்து': 25, 'முப்பது': 30, 'நாற்பது': 40, 'ஐம்பது': 50,
  'அறுபது': 60, 'எழுபது': 70, 'எண்பது': 80, 'தொண்ணூறு': 90, 'நூறு': 100,
  // Bengali
  'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'সাত': 7, 'আট': 8, 'নয়': 9, 'দশ': 10,
  'পনেরো': 15, 'বিশ': 20, 'পঁচিশ': 25, 'ত্রিশ': 30, 'চল্লিশ': 40, 'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90,
  // Telugu
  'ఒకటి': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6, 'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10,
  'పదిహేను': 15, 'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50, 'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
  // Gujarati
  'એક': 1, 'બે': 2, 'ત્રણ': 3, 'ચાર': 4, 'પાંચ': 5, 'છ': 6, 'સાત': 7, 'આઠ': 8, 'નવ': 9, 'દસ': 10,
  'પંદર': 15, 'વીસ': 20, 'પચીસ': 25, 'ત્રીસ': 30, 'ચાળીસ': 40, 'પચાસ': 50, 'સાઠ': 60, 'સિત્તેર': 70, 'એંસી': 80, 'નેવું': 90,
  // Malayalam
  'ഒന്ന്': 1, 'രണ്ട്': 2, 'മൂന്ന്': 3, 'നാല്': 4, 'അഞ്ച്': 5, 'ആറ്': 6, 'ഏഴ്': 7, 'എട്ട്': 8, 'ഒൻപത്': 9, 'പത്ത്': 10,
  'പതിനഞ്ച്': 15, 'ഇരുപത്': 20, 'ഇരുപത്തഞ്ച്': 25, 'മുപ്പത്': 30, 'നാല്പത്': 40, 'അമ്പത്': 50, 'അറുപത്': 60, 'എഴുപത്': 70, 'എൺപത്': 80, 'തൊണ്ണൂറ്': 90,
  // Punjabi
  'ਇੱਕ': 1, 'ਦੋ': 2, 'ਤਿੰਨ': 3, 'ਚਾਰ': 4, 'ਪੰਜ': 5, 'ਛੇ': 6, 'ਸੱਤ': 7, 'ਅੱਠ': 8, 'ਨੌਂ': 9, 'ਦਸ': 10,
  'ਪੰਦਰਾਂ': 15, 'ਵੀਹ': 20, 'ਪੰਝੀ': 25, 'ਤੀਹ': 30, 'ਚਾਲੀ': 40, 'ਪੰਜਾਹ': 50, 'ਸੱਠ': 60, 'ਸੱਤਰ': 70, 'ਅੱਸੀ': 80, 'ਨੱਬੇ': 90,
  // Odia
  'ଏକ': 1, 'ଦୁଇ': 2, 'ତିନି': 3, 'ଚାରି': 4, 'ପାଞ୍ଚ': 5, 'ଛଅ': 6, 'ସାତ': 7, 'ଆଠ': 8, 'ନଅ': 9, 'ଦଶ': 10,
  'ପନ୍ଦର': 15, 'କୋଡିଏ': 20, 'ପଚିଶ': 25, 'ତିରିଶ': 30, 'ଚାଳିଶ': 40, 'ପଚାଶ': 50, 'ଷାଠିଏ': 60, 'ଅଶୀ': 80, 'ନବେ': 90,
};

/**
 * Replaces English and Devanagari number words (1-100, including "thirty five") with digits, so a later amount parser sees "35 lakh".
 * Romanised Hindi words ("do", "ek") are left alone because they clash with ordinary words.
 */
export function replaceNumberWordsWithDigits(text: string): string {
  const parts = (text || '').replace(/(?<=[a-z])-(?=[a-z])/gi, ' ').split(/(\s+)/);
  const out: string[] = [];
  const isWord = (t: string) => t.trim().length > 0;
  const idx = parts.map((_, i) => i).filter((i) => isWord(parts[i]));
  const lookup = (raw: string): number | null => {
    const w = raw.toLowerCase().replace(/[.,!?;:()]+$/g, '');
    if (EN_TENS[w] !== undefined) return EN_TENS[w];
    const eIdx = EN_ONES.indexOf(w);
    if (eIdx >= 1) return eIdx;
    if (w === 'hundred') return 100;
    { const nw = /[ऀ-ॿ]/.test(w) ? numberWord(w) : undefined; if (nw !== undefined && Number.isInteger(nw)) return nw; }
    if (KN_TA_WORDS[w] !== undefined) return KN_TA_WORDS[w];
    return null;
  };
  const consumed = new Set<number>();
  for (let k = 0; k < idx.length; k += 1) {
    const i = idx[k];
    if (consumed.has(i)) continue;
    const a = lookup(parts[i]);
    if (a === null) continue;
    const nextI = idx[k + 1];
    const w = parts[i].toLowerCase().replace(/[.,!?;:()]+$/g, '');
    if (EN_TENS[w] !== undefined && nextI !== undefined) {
      const rawNext = parts[nextI].toLowerCase().replace(/[-]/g, '');
      const ones = EN_ONES.indexOf(rawNext.replace(/[.,!?;:()]+$/g, ''));
      if (ones >= 1 && ones <= 9) {
        parts[i] = String(a + ones);
        parts[nextI] = '';
        consumed.add(nextI);
        continue;
      }
    }
    parts[i] = String(a);
  }
  return parts.join('').replace(/\s{2,}/g, ' ');
}

/** Exported for tests: every spoken word this module reads as a plain number. */
export const SPOKEN_NUMBER_WORDS = NUMBER_WORDS;
export const SPOKEN_NUMBER_TABLE = { hi: HI_WORDS, mr: MR_WORDS };

const UNIT_MULTIPLIER_TO_LAKHS: Array<[RegExp, number]> = [
  // 1 arab = 100 crore = 10,000 lakh: far above any project this app can plan, so it is refused later (never read as 1 lakh).
  [/^(arab|arabs|arb|अरब|अब्ज)$/i, 10000],
  [/^(crore|crores|cr|karod|karor|koti|kote|kotee|करोड़|करोड|कोटी|কোটি|கோடி|కోట్లు|కోటి|કરોડ|ಕೋಟಿ|കോടി|ਕਰੋੜ|କୋଟି)$/i, 100],
  [/^(lakh|lakhs|lac|lacs|laakh|lakh\.|lk|l|लाख|লাখ|লক্ষ|லட்சம்|లక్షలు|లక్ష|લાખ|ಲಕ್ಷ|ലക്ഷം|ਲੱਖ|ଲକ୍ଷ)$/i, 1],
  [/^(thousand|hazar|hazaar|hajar|k|हज़ार|हजार|হাজার|ஆயிரம்|వేలు|હજાર|ಸಾವಿರ|ആയിരം|ਹਜ਼ਾਰ|ହଜାର)$/i, 0.01],
];

/** "saade teen lakh" = 3.5 lakh; "sava lakh" = 1.25 lakh; "paune do lakh" = 1.75 lakh. */
const HALF_RE = /^(sade|saade|saadhe|saadhey|sadhe|sadhey|saarhe|sarhe|saade|साढ़े|साढे|साडे|साडेे|साड्ढे|साडढे|साढ्ढे|साड़ढे)$/i;
const SAVA_RE = /^(sava|sawa|savva|sawwa|सवा|सव्वा)$/i;
const PAUNE_RE = /^(paune|poune|pone|paun|pauna|पौने|पोने|पाऊण|पावणे|पावने)$/i;
const HALF_WORD_RE = /^(half|aadha|adha|aadhe|adhe|ardha|आधा|आधे|अर्धा|अर्ध)$/i;
const RANGE_RE = /^(to|or|se|ya|से|या|ते|किंवा|ki|की|kiva|tak|तक|till|until|maybe|perhaps|shayad|शायद|kadachit|कदाचित|अथवा|वा)$/i;
const FILLER_RE = /^(aur|and|ani|आणि|और|plus|ke|ka)$/i;

const UNIT_FOLDED: Array<[RegExp, number]> = UNIT_MULTIPLIER_TO_LAKHS.map(([re, m]) => [frx(re), m]);
function unitOf(tok: string | undefined): number | null {
  if (!tok) return null;
  for (const [pattern, mult] of UNIT_MULTIPLIER_TO_LAKHS) {
    if (pattern.test(tok)) return mult;
  }
  const f = foldIndic(tok);
  for (const [pattern, mult] of UNIT_FOLDED) {
    if (pattern.test(f)) return mult;
  }
  // Marathi case endings on the unit: "सहा लाखाच्या कर्जावर", "दोन कोटींचे", "पन्नास हजारांचा"
  if (/^लाख(?:ा|ां)(?:च्या|चे|चा|ची|वर|त|स|ला|पर्यंत)?$/.test(tok)) return 1;
  if (/^(?:करोड|कोटी)(?:ा|ां|ीं?|ं)?(?:च्या|चे|चा|ची|वर|त|स|ला|पर्यंत)?$/.test(tok) && tok !== 'कोटी') return 100;
  if (/^हजार(?:ा|ां)(?:च्या|चे|चा|ची|वर|त|स|ला|पर्यंत)?$/.test(tok)) return 0.01;
  return null;
}

const HUNDRED_RE = /^(hundred|sau|सौ|शे|sao)$/i;

/**
 * R7-4: hundreds written as ONE fused word or as sava / dedh / dhai / sade + sau: "एकशे वीस" (120), "दोनशे" (200), "सव्वाशे" (125),
 * "दीडशे" (150), "अडीचशे" (250), "साडेतीनशे" (350), "एकसौ बीस", "सवा सौ", "डेढ़ सौ", "ढाई सौ", "साढ़े तीन सौ", "a hundred and twenty".
 * Returns null when this is not a hundreds compound. A hundreds compound we cannot finish is treated as unreadable by the caller.
 */
const HUNDRED_UNITS: Record<string, number> = {
  एक: 1, दोन: 2, तीन: 3, चार: 4, पाच: 5, सहा: 6, सात: 7, आठ: 8, नऊ: 9, नव: 9,
  दो: 2, पांच: 5, पाँच: 5, छह: 6, छः: 6, छे: 6, नौ: 9,
  ek: 1, don: 2, do: 2, teen: 3, char: 4, chaar: 4, paach: 5, panch: 5, pach: 5, paanch: 5, saha: 6, chhe: 6, saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, nav: 9,
};
const FUSED_HUNDRED_RE = /^(एक|दोन|तीन|चार|पाच|सहा|सात|आठ|नऊ|नव|दो|पांच|पाँच|छह|छः|छे|नौ|ek|don|do|teen|char|chaar|paach|panch|pach|paanch|saha|chhe|saat|sat|aath|ath|nau|nav)(शे|सौ|सो|she|sau|sao|shey|sho)$/i;
const SAVA_HUNDRED_RE = /^(सव्वाशे|सवाशे|सवासौ|savvashe|savashe|savasau|sawasau|sawashe)$/i;
const DEDH_HUNDRED_RE = /^(दीडशे|डेढ़सौ|डेढसौ|dedhsau|didshe|didhshe|dedshe)$/i;
const DHAI_HUNDRED_RE = /^(अडीचशे|ढाईसौ|aditshe|adichshe|dhaisau|adhaisau)$/i;
const SADE_HUNDRED_RE = /^(?:साडे|साढे|साढ़े|sade|saade)(एक|दोन|तीन|चार|पाच|सहा|सात|आठ|नऊ|दो|पांच|पाँच|छह|नौ|teen|char|paach|panch|saha|saat|aath|nau)(?:शे|सौ|she|sau)$/i;
const SAVA_WORD_RE = /^(sava|sawa|savva|sawwa|सवा|सव्वा)$/i;
const DEDH_WORD_RE = /^(dedh|dedha|didh|dida|डेढ|डेढ़|दीड)$/i;
const DHAI_WORD_RE = /^(dhai|dhaai|adhai|aadhai|ढाई|अडीच|अडीच्)$/i;

function hundredsTail(tokens: string[], from: number): { add: number; consumed: number } {
  let j = from;
  while (tokens[j] !== undefined && /^(and|aur|ani|आणि|और)$/i.test(tokens[j])) j += 1;
  const rest = readNumberAtBase(tokens, j);
  if (rest && Number.isInteger(rest.value) && rest.value >= 1 && rest.value <= 99 && !HUNDRED_RE.test(tokens[j + rest.consumed] ?? '')) {
    return { add: rest.value, consumed: j - from + rest.consumed };
  }
  return { add: 0, consumed: 0 };
}

function readHundredsAt(tokens: string[], i: number): { value: number; consumed: number; bare: boolean } | null {
  const tok = tokens[i];
  if (tok === undefined || /^\d/.test(tok)) return null;
  let head = 0;
  let consumed = 1;
  const f = FUSED_HUNDRED_RE.exec(tok);
  const sd = SADE_HUNDRED_RE.exec(tok);
  if (f) head = (HUNDRED_UNITS[f[1].toLowerCase()] ?? 0) * 100;
  else if (sd) head = (HUNDRED_UNITS[sd[1].toLowerCase()] ?? 0) * 100 + 50;
  else if (SAVA_HUNDRED_RE.test(tok)) head = 125;
  else if (DEDH_HUNDRED_RE.test(tok)) head = 150;
  else if (DHAI_HUNDRED_RE.test(tok)) head = 250;
  else if (SAVA_WORD_RE.test(tok) && HUNDRED_RE.test(tokens[i + 1] ?? '')) { head = 125; consumed = 2; }
  else if (DEDH_WORD_RE.test(tok) && HUNDRED_RE.test(tokens[i + 1] ?? '')) { head = 150; consumed = 2; }
  else if (DHAI_WORD_RE.test(tok) && HUNDRED_RE.test(tokens[i + 1] ?? '')) { head = 250; consumed = 2; }
  else if (HALF_RE.test(tok) && FUSED_HUNDRED_RE.test(tokens[i + 1] ?? '')) {
    // "साडे तीनशे" (the joined form is split by prepareAmountText)
    const m = FUSED_HUNDRED_RE.exec(tokens[i + 1]);
    head = (HUNDRED_UNITS[(m?.[1] ?? '').toLowerCase()] ?? 0) * 100 + 50;
    consumed = 2;
  } else if (HALF_RE.test(tok)) {
    const n = readNumberAtBase(tokens, i + 1);
    if (n && Number.isInteger(n.value) && n.value >= 1 && n.value <= 9 && HUNDRED_RE.test(tokens[i + 1 + n.consumed] ?? '')) { head = n.value * 100 + 50; consumed = 2 + n.consumed; }
  } else if (/^(a|an)$/i.test(tok) && /^hundred$/i.test(tokens[i + 1] ?? '')) { head = 100; consumed = 2; }
  else if (/^(hundred|शंभर|sau|सौ)$/i.test(tok) && hundredsTail(tokens, i + 1).add > 0) { head = 100; consumed = 1; }
  if (!head) return null;
  const tail = hundredsTail(tokens, i + consumed);
  return { value: head + tail.add, consumed: consumed + tail.consumed, bare: false };
}

/** Reads one number (digits or a number word) starting at tokens[i]; "one hundred twenty" / "एक सौ बीस" = 120. */
function readNumberAt(tokens: string[], i: number): { value: number; consumed: number; bare: boolean } | null {
  const hundreds = readHundredsAt(tokens, i);
  if (hundreds) return hundreds;
  const base = readNumberAtBase(tokens, i);
  if (!base || base.value < 1 || base.value > 9 || !Number.isInteger(base.value) || !HUNDRED_RE.test(tokens[i + base.consumed] ?? '')) return base;
  let value = base.value * 100;
  let consumed = base.consumed + 1;
  const rest = readNumberAtBase(tokens, i + consumed);
  if (rest && Number.isInteger(rest.value) && rest.value >= 1 && rest.value <= 99) {
    value += rest.value;
    consumed += rest.consumed;
  }
  return { value, consumed, bare: false };
}

function readNumberAtBase(tokens: string[], i: number): { value: number; consumed: number; bare: boolean } | null {
  const tok = tokens[i];
  if (tok === undefined) return null;
  if (/^\d+(\.\d+)?$/.test(tok)) return { value: Number(tok), consumed: 1, bare: true };
  // English compound: "thirty five" = 35, "twenty one" = 21
  if (EN_TENS[tok] !== undefined) {
    const next = tokens[i + 1];
    const ones = next !== undefined ? EN_ONES.indexOf(next) : -1;
    if (ones >= 1 && ones <= 9) return { value: EN_TENS[tok] + ones, consumed: 2, bare: false };
    return { value: EN_TENS[tok], consumed: 1, bare: false };
  }
  // "one hundred", "hundred" stay 100; "twenty five" handled above; the old two-word table key is gone
  { const nw = numberWord(tok); if (nw !== undefined) return { value: nw, consumed: 1, bare: false }; }
  return null;
}

function isAdjacentSwap(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length - 1; i += 1) {
    if (a[i] !== b[i]) return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return false;
}

/** A word that is one slip away from a number word but is not one ("thrity", "पस्तिस"): we must ask again, never read a neighbour. */
function looksLikeUnreadNumber(tok: string | undefined): boolean {
  // R7-4: "सत्ताशे", "xyzsau": a hundreds word we could not read ("<something>शे / सौ") must never be dropped in front of "20 lakh"
  if (tok && /^[ऀ-ॿ]{2,}(?:शे|सौ)$/.test(tok) && !FUSED_HUNDRED_RE.test(tok) && !SAVA_HUNDRED_RE.test(tok) && !DEDH_HUNDRED_RE.test(tok) && !DHAI_HUNDRED_RE.test(tok) && !SADE_HUNDRED_RE.test(tok)) return true;
  if (!tok || tok.length < 5 || /^\d/.test(tok) || numberWord(tok) !== undefined || EN_TENS[tok] !== undefined) return false;
  const pool = Object.keys(NUMBER_WORDS);
  for (const w of pool) {
    if (w.length < 5 || Math.abs(w.length - tok.length) > 1) continue;
    if (tok[0] === w[0] && (levenshtein(tok, w, 1) <= 1 || isAdjacentSwap(tok, w))) return true;
  }
  return false;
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

/** R6: nukta is spelling noise in a number ("साड़े" / "साढ़े" / "साडे", "करोड़" / "करोड"): remove it before reading. */
function stripNukta(text: string): string {
  return text
    .replace(/\u095c/g, '\u0921').replace(/\u095d/g, '\u0922').replace(/\u095b/g, '\u091c').replace(/\u0958/g, '\u0915')
    .replace(/\u0959/g, '\u0916').replace(/\u095a/g, '\u0917').replace(/\u095e/g, '\u092b').replace(/\u095f/g, '\u092f')
    .replace(/\u093c/g, '');
}

const POINT_RE = /^(point|pointt|poin|dot|decimal|दशमलव|दशमलब|पूर्णांक|पॉइंट|पॉईंट|पॉइन्ट|पॉईन्ट|पाइंट|पोइंट|पॉइंट्|poiint|dashamlav|dashmlav|dashmalav)$/i;
const ZERO_RE = /^(zero|jero|ziro|zeero|शून्य|जीरो|ज़ीरो|जिरो|shunya|shoonya|sifar|सिफर)$/i;
const isPointTok = (t: string | undefined) => !!t && POINT_RE.test(t);

/** One digit (or a short digit run like "25") spoken after "point": 5, "five", "पाँच", "zero". Null when the token is not a digit. */
function readDecimalDigits(tok: string | undefined): string | null {
  if (!tok) return null;
  if (/^\d{1,3}$/.test(tok)) return tok;
  if (ZERO_RE.test(tok)) return '0';
  const v = readSmallNumber(tok);
  return v !== null && Number.isInteger(v) && v >= 1 && v <= 9 ? String(v) : null;
}

/** "ten point five" -> "10.5", "point five" -> "0.5", "zero point five" -> "0.5". A "point" that cannot be read stays in the list (the caller asks again). */
function mergeDecimalPoints(tokens: string[]): string[] {
  const out = tokens.slice();
  for (let i = 0; i < out.length; i += 1) {
    if (!isPointTok(out[i])) continue;
    // a second point after an amount already merged ("ten point five point two") is never read: the caller asks again
    if (/^\d+\.\d+$/.test(out[i - 1] ?? '')) continue;
    let from = i;
    let intPart: string | null = null;
    const prev = out[i - 1];
    const prev2 = out[i - 2];
    if (prev !== undefined && ZERO_RE.test(prev)) {
      intPart = '0';
      from = i - 1;
    } else if (prev2 !== undefined && EN_TENS[prev2] !== undefined && EN_ONES.indexOf(prev ?? '') >= 1 && EN_ONES.indexOf(prev ?? '') <= 9) {
      intPart = String(EN_TENS[prev2] + EN_ONES.indexOf(prev ?? ''));
      from = i - 2;
    } else if (prev !== undefined && /^\d+$/.test(prev)) {
      intPart = prev;
      from = i - 1;
    } else if (prev !== undefined && (EN_TENS[prev] !== undefined || (numberWord(prev) !== undefined && Number.isInteger(numberWord(prev) as number) && unitOf(prev) === null && !POINT_RE.test(prev)))) {
      intPart = String(EN_TENS[prev] ?? numberWord(prev));
      from = i - 1;
    } else {
      intPart = '0';
    }
    let digits = '';
    let j = i + 1;
    while (j < out.length && digits.length < 3) {
      const d = readDecimalDigits(out[j]);
      if (d === null) break;
      digits += d;
      j += 1;
    }
    if (!digits) continue;
    // "सात पूर्णांक पाच दशांश": the closing tenths word carries no number
    if (/^(दशांश|दशमांश|tenths?)$/i.test(out[j] ?? '')) j += 1;
    out.splice(from, j - from, `${intPart}.${digits}`);
    i = from;
  }
  return out;
}

function prepareAmountText(text: string): string[] {
  const cleaned = stripNukta(normalizeIndicDigits(text))
    .toLowerCase()
    .replace(/\/-/g, ' ')
    .replace(/(^|\s)\.(\d)/g, (_m, a: string, d: string) => `${a}0.${d}`)
    .replace(/₹|rs\.?|rupees?|rupaye|रुपये|रुपए|रुपया/g, ' ')
    .replace(/(\d),(?=\d)/g, '$1')
    // "thirty-five" -> "thirty five"
    .replace(/(?<=[a-z])-(?=[a-z])/g, ' ')
    // joined fractions: "साडेबारा" -> "साडे बारा", "sadebara" -> "sade bara", "सवा" / "पाऊण" likewise
    .replace(/(साडे|साढ़े|साढे|सव्वा|सवा|पौने|पाऊण|पावणे)(?=[ऀ-ॿ])/g, '$1 ')
    .replace(/\b(sade|saade|sadhe|paune|sava|sawa)(?=[a-z]{2,})/g, '$1 ')
    .replace(/(\d)\s*[-–—]\s*(?=\d)/g, '$1 to ')
    // "fifteen hundred thousand" = 15 lakh, "hundred thousand" = 1 lakh
    .replace(/\b(\S+)\s+hundred\s+thousand\b/g, '$1 lakh')
    .replace(/\bhundred\s+thousand\b/g, '1 lakh')
    .replace(/\bup\s+to\b/g, 'upto')
    .replace(/(\S+)\s+(?:सौ|शे)\s+(?:हज़ार|हजार)/g, '$1 लाख')
    // "25lakh", "10L", "5.5L" -> "25 lakh", "10 L", "5.5 L"
    .replace(/(\d)(?=[a-zऀ-ॿ])/g, '$1 ')
    .replace(/[?!।,]/g, ' ');
  return mergeDecimalPoints(cleaned.split(/\s+/).filter(Boolean));
}

/**
 * Reads a spoken budget. Never turns a bare "100" or "500" into crores silently:
 * those come back as `ambiguous` so the screen can ask "1 lakh or 1 crore?".
 */
const QUALIFIER_ASK_RE = /^(more|over|above|atleast|least|minimum|min|zyada|jyada|ज्यादा|अधिक|जास्त|ऊपर|under|below|less|fewer|kam|कम|कमी|खाली|आतील|आत|आतमध्ये|भीतर|अंदर|andar|bhitar|within|upto|tak|तक|max|maximum|मॅक्स|मैक्स|पर्यंत|paryant|paryantach|वर)$/i;
const AMOUNT_TAIL_OK_RE = /^(year|years|yr|yrs|saal|sal|saalon|वर्ष|वर्षे|वर्षों|साल|सालों|month|months|mahine|mahina|महीने|महिने|महिना|महीना|percent|pc|प्रतिशत|टक्के|टक्का|%)$/i;
const QUARTER_TAIL_RE = /^(half|quarter|aadha|adha|aadhe|adhe|ardha|आधा|आधे|अर्धा|अर्ध|पाव|paav|pav|dedh|दीड|डेढ)$/i;

export function interpretBudget(text: string): BudgetReading {
  const tokens = prepareAmountText(text);
  // R6: a decimal point that could not be read ("ten point lakh"), or "more than / under / at least" (an amount we cannot take as one value): ask again.
  if (tokens.some((t) => isPointTok(t))) return { kind: 'none' };
  if (tokens.some((t) => QUALIFIER_ASK_RE.test(t))) return { kind: 'none' };
  // R7-9: "पाच लाखांपर्यंत" ("up to 5 lakh") is a ceiling, not one amount
  if (tokens.some((t) => /[ऀ-ॿ]पर्यंत$|[ऀ-ॿ]पर्यन्त$/.test(t))) return { kind: 'none' };
  // a trailing "plus" / "+" ("ten lakh plus") means "or more": not one amount
  if (/^(plus|\+|ज्यादा)$/i.test(tokens[tokens.length - 1] ?? '') && tokens.length > 1) return { kind: 'none' };
  let bareHit: number | null = null;
  let bareClear: number | null = null;
  let bareSmallRupees = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    let value: number | null = null;
    let consumed = 1;
    let start = i;

    // R7-4: "सव्वाशे", "डेढ़ सौ", "साढ़े तीन सौ", "एकशे वीस" come first, so "सवा सौ" is 125 and not 100.25
    const hundredsHere = readHundredsAt(tokens, i);
    if (hundredsHere) {
      value = hundredsHere.value;
      consumed = hundredsHere.consumed;
      start = i;
    } else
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

    // "twelve and a half lakh", "one and a half crore", "बारा आणि अर्धा लाख"
    if (HALF_WORD_RE.test(tokens[start + consumed + 1] ?? '') && /^(and|aur|ani|आणि|और|plus)$/i.test(tokens[start + consumed] ?? '')) {
      value += 0.5;
      consumed += 2;
    } else if (/^(and|aur|ani|आणि|और|plus)$/i.test(tokens[start + consumed] ?? '') && /^(a|ek|एक)$/i.test(tokens[start + consumed + 1] ?? '') && HALF_WORD_RE.test(tokens[start + consumed + 2] ?? '')) {
      value += 0.5;
      consumed += 3;
    }

    // "half a crore", "quarter crore", "dida crore"
    if (value > 0 && value < 1 && /^(a|an|ek|एक)$/i.test(tokens[start + consumed] ?? '') && unitOf(tokens[start + consumed + 1]) !== null) consumed += 1;
    // "ten to twelve lakh", "10-12 lakh", "10 से 12 लाख": a range is not an amount; ask again
    if (RANGE_RE.test(tokens[start + consumed] ?? '')) {
      const second = readNumberAt(tokens, start + consumed + 1);
      if (second && (unitOf(tokens[start + consumed + 1 + second.consumed]) !== null || unitOf(tokens[start + consumed]) !== null)) return { kind: 'none' };
    }
    const unitTok = tokens[start + consumed];
    // A word right before the amount that is almost a number word ("thrity five lakh") must not leave "five lakh" behind.
    if (unitOf(unitTok) !== null && looksLikeUnreadNumber(tokens[start - 1])) return { kind: 'none' };
    const mult = unitOf(unitTok);
    if (mult !== null) {
      const parts = addSmallerParts(tokens, start + consumed + 1, mult, value * mult);
      if (RANGE_RE.test(tokens[parts.end] ?? '') && readNumberAt(tokens, parts.end + 1)) return { kind: 'none' };
      // R6: "15 lakh 50", "5 lakh and a quarter", "5 lakh maybe 6": a loose number or fraction after the amount is never dropped silently.
      {
        let t = parts.end;
        while (tokens[t] !== undefined && FILLER_RE.test(tokens[t])) t += 1;
        while (tokens[t] !== undefined && /^(a|an|ek|एक)$/i.test(tokens[t]) && QUARTER_TAIL_RE.test(tokens[t + 1] ?? '')) t += 1;
        if (QUARTER_TAIL_RE.test(tokens[t] ?? '')) return { kind: 'none' };
        const loose = readNumberAt(tokens, t);
        if (loose && !AMOUNT_TAIL_OK_RE.test(tokens[t + loose.consumed] ?? '') && !/^\d+%$/.test(tokens[t] ?? '')) return { kind: 'none' };
      }
      // Two competing amounts ("10 lakh 5 crore"): never silently keep the first one.
      if (followedByAnotherAmount(tokens, parts.end)) return { kind: 'none' };
      // R5-4: a part we could not read ("चार लाख सत्ताबी हज़ार", "4 lakh and sixty-xyz thousand"): never keep "4 lakh" and drop the rest.
      for (let r = parts.end; r < Math.min(tokens.length, parts.end + 3); r += 1) {
        if (FILLER_RE.test(tokens[r])) continue;
        if (unitOf(tokens[r]) !== null || looksLikeUnreadNumber(tokens[r])) return { kind: 'none' };
      }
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
  | { kind: 'matched'; category: EnterpriseProfile['category']; ownership?: EnterpriseProfile['ownership']; /** Said "SC/ST": both groups get the same special-category treatment; show both names. */ scstBoth?: boolean; /** "woman and also SC": the second category the person named, noted beside the first */ also?: EnterpriseProfile['category'] }
  | { kind: 'general' }
  | { kind: 'unsure' }
  | { kind: 'unknown' };

export const UNSURE_RE =
  /nahi\s*pata|nahin\s*pata|pata\s*nahi|pata\s*nahin|malum\s*nahi|maloom\s*nahi|don'?t\s*know|do\s*not\s*know|not\s*sure|no\s*idea|unsure|mahit\s*nahi|mahiti\s*nahi|kalat\s*nahi|thauk\s*nahi|माहीत\s*नाही|माहित\s*नाही|पता\s*नहीं|पता\s*नही|नहीं\s*पता|मालूम\s*नहीं|कळत\s*नाही|ठाऊक\s*नाही|समझ\s*नहीं/i;


// Owner words in the other eight full-screen languages (bn te ta gu kn ml pa or).
// Machine-written; a native speaker should review before these are claimed as verified.
const RX_OWNER_SC = /ತಫಸೀಲ|ಪರಿಶಿಷ್ಟ\s*ಜಾತಿ|பட்டியல்\s*(இன|சாதி)|ஆதி\s*திராவிட|షెడ్యూల్డ్\s*కుల|ఎస్సీ|তফসিলি\s*জাতি|তফসিল\s*জাতি|અનુસૂચિત\s*જાતિ|പട്ടികജാതി|പട്ടിക\s*ജാതി|ਅਨੁਸੂਚਿਤ\s*ਜਾਤੀ|ଅନୁସୂଚିତ\s*ଜାତି|ಎಸ್\s*ಸಿ|எஸ்\s*சி|এসসি|એસસી|എസ്\s*സി|ਐਸਸੀ|ଏସ୍\s*ସି/;
const RX_OWNER_ST = /ಪರಿಶಿಷ್ಟ\s*ಪಂಗಡ|ಆದಿವಾಸಿ|பழங்குடி|பட்டியல்\s*பழங்குடி|షెడ్యూల్డ్\s*తెగ|గిరిజన|ఆదివాసీ|ఎస్టీ|তফসিলি\s*উপজাতি|উপজাতি|আদিবাসী|અનુસૂચિત\s*જનજાતિ|આદિવાસી|പട്ടികവർഗ്ഗ|പട്ടിക\s*വർഗ്ഗ|ആദിവാസി|ਅਨੁਸੂਚਿਤ\s*ਕਬੀਲ|ਆਦਿਵਾਸੀ|ଅନୁସୂଚିତ\s*ଜନଜାତି|ଆଦିବାସୀ|ಎಸ್\s*ಟಿ|எஸ்\s*டி|এসটি|એસટી|എസ്\s*ടി|ਐਸਟੀ|ଏସ୍\s*ଟି/;
const RX_OWNER_OBC = /ಒಬಿಸಿ|ಹಿಂದುಳಿದ|ஓபிசி|பிற்படுத்தப்பட்ட|ఓబీసీ|వెనుకబడిన|ওবিসি|অনগ্রসর|ઓબીસી|પછાત|ഒബിസി|പിന്നാക്ക|ਓਬੀਸੀ|ਪਿਛੜ|ଓବିସି|ପଛୁଆ/;
const RX_OWNER_SHG = /ಸ್ವಸಹಾಯ|ಗುಂಪು|ಸಂಘ|சுய\s*உதவி|குழு|సంఘం|సమూహ|గ్రూప్|স্বনির্ভর|গোষ্ঠী|সমবায়|સ્વસહાય|જૂથ|સહકારી|സ്വയം\s*സഹായ|ഗ്രൂപ്പ്|സംഘം|സഹകരണ|ਸਵੈ\s*ਸਹਾਇਤਾ|ਸਮੂਹ|ਸਹਿਕਾਰੀ|ସ୍ୱୟଂ\s*ସହାୟକ|ଗୋଷ୍ଠୀ|ସମବାୟ|ಎಫ್\s*ಪಿ\s*ಒ|எஃப்\s*பி\s*ஓ/;
const RX_OWNER_COMPANY = /ಪ್ರೈವೇಟ್|ಕಂಪನಿ|ಕಂಪೆನಿ|பிரைவேட்|கம்பெனி|ప్రైవేట్|కంపెనీ|প্রাইভেট|কোম্পানি|પ્રાઇવેટ|કંપની|പ്രൈവറ്റ്|കമ്പനി|ਪ੍ਰਾਈਵੇਟ|ਕੰਪਨੀ|ପ୍ରାଇଭେଟ|କମ୍ପାନୀ|ପ୍ରାଇଭେଟ୍/;
const RX_OWNER_PARTNERSHIP = /ಪಾಲುದಾರಿಕೆ|ಪಾಲುದಾರ|கூட்டாண்மை|பார்ட்னர்ஷிப்|భాగస్వామ్య|భాగస్వామి|অংশীদার|ભાગીદારી|ભાગીદાર|പങ്കാളിത്ത|പാർട്ണർഷിപ്പ്|ਭਾਈਵਾਲੀ|ਸਾਂਝੇਦਾਰੀ|ଭାଗିଦାରୀ|ସାଝେଦାରୀ/;
const RX_OWNER_GENERAL = /ಸಾಮಾನ್ಯ|ಜನರಲ್|பொது|ஜெனரல்|సాధారణ|జనరల్|সাধারণ|জেনারেল|સામાન્ય|જનરલ|പൊതു|ജനറൽ|ਆਮ|ਜਨਰਲ|ସାଧାରଣ|ଜେନେରାଲ|ವ್ಯಕ್ತಿ|தனிநபர்|వ్యక్తి|ব্যক্তি|વ્યક્તિ|വ്യക്തി|ਵਿਅਕਤੀ|ବ୍ୟକ୍ତି|ನಾನೇ|நானே|నేనే|আমি|હું જ|ഞാൻ തന്നെ/;

/** Understands who owns the business. Never silently picks "General" for an answer it did not understand. */
export function parseOwnerAnswer(rawText: string): OwnerAnswer {
  const text = normalizeIndicDigits(rawText).toLowerCase();
  if (UNSURE_RE.test(text)) return { kind: 'unsure' };
  // "my wife and I", "wife and husband": a joint answer. Do not guess woman-owned; ask the person to choose.
  const spouseWord = /wife|biwi|bibi|patni|bayko|baiko|बीवी|पत्नी|बायको/i.test(text);
  const clearWomanWord = /woman|women|female|lady|ladies|ladki|mahila|mahill?a|aurat|महिला|औरत|महिळ/i.test(text);
  const jointWord = /\b(and|aur|&)\s*(i|me|myself|main|mai)\b|\b(main|mai|mein)\s*aur\b|\bwe\b|\bour\b|\bboth\b|\bhusband\b|\bjoint(ly)?\b|\bpartner|आम्ही|हम\s|हमारा|मैं\s*और|मी\s*आणि|दोनों|पति/i.test(text);
  if (spouseWord && jointWord && !clearWomanWord) return { kind: 'unknown' };
  if (/woman|women|female|lady|ladies|ladki|mahila|mahill?a|aurat|stri\b|bai\b|biwi|bibi|patni|wife|bayko|baiko|mulgi|बीवी|पत्नी|बायको|महिला|औरत|स्त्री|महिळ|স্ত্রী|মহিলা|নারী|மகளிர்|பெண்|మహిళ|મહિલા|ಮಹಿಳ|വനിത|സ്ത്രീ|ਮਹਿਲਾ|ਔਰਤ|ମହିଳା/i.test(text)) {
    const sc = /\bsc\b|scheduled\s*caste|अनुसूचित\s*जाती|अनुसूचित\s*जाति/.test(text) || RX_OWNER_SC.test(text);
    const st = /\bst\b|tribal|adivasi|scheduled\s*tribe|आदिवासी|अनुसूचित\s*जमात/.test(text) || RX_OWNER_ST.test(text);
    const obc = /\bobc\b|other\s*backward|backward\s*class|ओबीसी|इतर\s*मागास|पिछड़ा|पिछडा/.test(text) || RX_OWNER_OBC.test(text);
    const also: EnterpriseProfile['category'] | undefined = sc ? 'SC' : st ? 'ST' : obc ? 'OBC' : undefined;
    return { kind: 'matched', category: 'Women-Owned (>=51%)', ...(also ? { also } : {}) };
  }
  if (/shg|fpo|group|samuh|samooh|bachat|sahkari|sahakari|coop|self[\s-]?help|producer|utpadak|utpaadak|sangathan|sanstha|society|समूह|बचत|गट|सहकारी|सहकार|उत्पादक|संगठन|संस्था|सोसाइटी|स्वयं\s*सहायता|स्वयंसहायता|स्वयंसहाय्यता|ಉತ್ಪಾದಕ|உற்பத்தியாளர்|ఉత్పత్తిదారు|উৎপাদক|ઉત્પાદક|ഉൽപാദക|ਉਤਪਾਦਕ|ଉତ୍ପାଦକ/i.test(text) || RX_OWNER_SHG.test(text)) {
    return { kind: 'matched', category: 'SHG / FPO / Cooperative', ownership: 'SHG / FPO / Cooperative' };
  }
  const isSc = /\bsc\b|scheduled\s*caste|अनुसूचित\s*जाती|अनुसूचित\s*जाति/.test(text) || RX_OWNER_SC.test(text);
  const isSt = /\bst\b|tribal|adivasi|scheduled\s*tribe|आदिवासी|अनुसूचित\s*जमात/.test(text) || RX_OWNER_ST.test(text);
  if (isSc && isSt) return { kind: 'matched', category: 'SC', scstBoth: true };
  if (isSc) return { kind: 'matched', category: 'SC' };
  if (isSt) return { kind: 'matched', category: 'ST' };
  if (/\bobc\b|other\s*backward|backward\s*class|ओबीसी|इतर\s*मागास|पिछड़ा|पिछडा/.test(text) || RX_OWNER_OBC.test(text)) return { kind: 'matched', category: 'OBC' };
  if (/minorit|अल्पसंख्यक|अल्पसंख्याक/.test(text)) return { kind: 'matched', category: 'Minorities' };
  if (/ex[\s-]?serviceman|ex[\s-]?servicemen|पूर्व\s*सैनिक|माजी\s*सैनिक/.test(text)) return { kind: 'matched', category: 'Ex-Servicemen' };
  if (/divyang|disabled|handicap|दिव्यांग|अपंग/.test(text)) return { kind: 'matched', category: 'Divyangjan (PwD)' };
  if (/\bllp\b|limited\s*liability\s*partnership|एलएलपी/.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'LLP' };
  }
  if (/\bopc\b|one\s*person\s*company/.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'One Person Company (OPC)' };
  }
  if (/partnership|saajhedari|sajhedari|bhagidari|साझेदारी|साझेदार|भागीदारी|भागीदार/.test(text) || RX_OWNER_PARTNERSHIP.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'Partnership Firm' };
  }
  if (/pvt|private\s*limited|company|प्रायव्हेट|प्राइवेट/.test(text) || RX_OWNER_COMPANY.test(text)) {
    return { kind: 'matched', category: 'General', ownership: 'Private Limited Company' };
  }
  if (/\bgen\b|jenral|jeneral|janral|khula|खुला|general|open\s*category|samanya|saamanya|sarvasadharan|individual|proprietor|myself|swayam|khud|सामान्य|सर्वसाधारण|जनरल|व्यक्तिगत|स्वतः|खुद|मैं|मी/.test(text) || RX_OWNER_GENERAL.test(text)) {
    return { kind: 'general' };
  }
  return { kind: 'unknown' };
}

// ---------------------------------------------------------------------------
// 5. Is the business idea usable? ("." and "shop" are not)
// ---------------------------------------------------------------------------

/** Nothing readable was said or typed: only punctuation or symbols. */
const NON_IDEA = new Set([
  'ok', 'okay', 'k', 'kk', 'hmm', 'hm', 'hmmm', 'umm', 'um', 'uh', 'uhh', 'err', 'ah', 'aah', 'oh', 'yes', 'yeah', 'yep', 'no', 'nope', 'nothing', 'none', 'idk', 'test', 'testing', 'hello', 'hi', 'hey', 'haan', 'han', 'nahi', 'nahin', 'thik', 'theek', 'achha', 'accha', 'acha', 'pata', 'nai', 'hai', 'hain', 'kuch', 'kuchh', 'ji', 'sir', 'tha',
  'ठीक', 'हाँ', 'हां', 'हम्म', 'हम', 'अच्छा', 'पता', 'नहीं', 'नही', 'कुछ', 'होय', 'हो', 'नाही', 'बरं', 'बर', 'ठिक', 'हॅलो', 'हेलो', 'नमस्ते', 'नमस्कार', 'है', 'हैं', 'जी', 'आहे', 'ना',
]);
const MONEY_ONLY = new Set(['rupee', 'rupees', 'rupaye', 'rupay', 'rs', 'inr', 'lakh', 'lakhs', 'lac', 'crore', 'crores', 'hazar', 'hajar', 'thousand', 'hundred', 'sau', 'रुपये', 'रुपए', 'रुपया', 'रूपये', 'लाख', 'करोड़', 'करोड', 'हज़ार', 'हजार', 'सौ', 'रु', 'रू']);
/** words that spell a number: "one hundred", "do sau", "पाँच हज़ार" */
function isNumberishToken(tok: string): boolean {
  return !!numberWord(tok) || /^\d+$/.test(tok) || (readSmallNumber(tok) ?? 0) > 0;
}
export function isEmptyIdea(text: string): boolean {
  // Round 4 (R4-17): a bare number ("12", "5", "0") is not a business idea either.
  const raw = String(text || '');
  if (!/\p{L}/u.test(raw)) return true;
  // Round 5 (R5-13): "ok", "hmm", "100 rupees" are not a business idea either: ask again.
  const toks = raw
    .toLowerCase()
    .replace(/[.,!?;:()\-–—"'“”।₹]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (toks.length === 0) return true;
  if (toks.length <= 3 && toks.every((t) => NON_IDEA.has(t))) return true;
  if (toks.every((t) => NON_IDEA.has(t) || MONEY_ONLY.has(t) || isNumberishToken(t))) return true;
  return false;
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

/** A plain small number said in any script / language ("five", "पाँच", "पाच", "5"), for years and counts. Null when the word is not a number. */
export function readSmallNumber(token: string | undefined): number | null {
  if (!token) return null;
  const t = normalizeIndicDigits(String(token)).toLowerCase().replace(/[.,!?;:()]+$/g, '');
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const r = readNumberAt([t], 0);
  return r ? r.value : null;
}

/** Text -> tokens as the amount reader sees them (exported for the advisor's EMI answer). */
export function amountTokens(text: string): string[] {
  return prepareAmountText(text);
}
