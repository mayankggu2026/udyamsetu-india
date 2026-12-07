import { STATE_POLICIES } from '../data/statePolicies';
import { replaceNumberWordsWithDigits } from './guidedFlowHelpers';
import {
  ApplicantCategory,
  EnterpriseProfile,
  LocationZone,
  MsmeSector,
  MsmeTier,
} from '../types/msme';

export interface VoiceParseResult {
  updatedProfile: EnterpriseProfile;
  appliedChanges: string[];
  matchedAny: boolean;
}

/**
 * Normalizes Indic script numerals (Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam)
 * into standard ASCII digits so amount/tenure/rate extractors work seamlessly in every script.
 */
export function normalizeIndicDigits(input: string): string {
  const zeroCodePoints = [
    0x0966, // Devanagari ०
    0x09e6, // Bengali ০
    0x0a66, // Gurmukhi ੦
    0x0ae6, // Gujarati ૦
    0x0b66, // Odia ୦
    0x0be6, // Tamil ௦
    0x0c66, // Telugu ౦
    0x0ce6, // Kannada ೦
    0x0d66, // Malayalam ൦
  ];
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    let converted = input[i];
    for (const base of zeroCodePoints) {
      if (code >= base && code <= base + 9) {
        converted = String(code - base);
        break;
      }
    }
    out += converted;
  }
  return out;
}

export const STATE_ALIASES: Record<string, string[]> = {
  AP: ['andhra pradesh', 'andhra', 'आंध्र प्रदेश', 'ఆంధ్రప్రదేశ్', 'ಆಂಧ್ರಪ್ರದೇಶ'],
  AR: ['arunachal pradesh', 'arunachal', 'अरुणाचल प्रदेश'],
  AS: ['assam', 'असम', 'অসম'],
  BR: ['bihar', 'बिहार', 'বিহার'],
  CG: ['chhattisgarh', 'chattisgarh', 'छत्तीसगढ़'],
  GA: ['goa', 'गोवा'],
  GJ: ['gujarat', 'gujrat', 'गुजरात', 'ગુજરાત'],
  HR: ['haryana', 'हरियाणा', 'ਹਰਿਆਣਾ'],
  HP: ['himachal pradesh', 'himachal', 'हिमाचल प्रदेश'],
  JH: ['jharkhand', 'झारखंड', 'ঝাড়খণ্ড'],
  KA: ['karnataka', 'कर्नाटक', 'ಕರ್ನಾಟಕ'],
  KL: ['kerala', 'केरल', 'കേരളം', 'കേരള'],
  MP: ['madhya pradesh', 'm.p.', 'mp state', 'मध्य प्रदेश'],
  MH: ['maharashtra', 'maharastra', 'महाराष्ट्र'],
  MN: ['manipur', 'मणिपुर'],
  ML: ['meghalaya', 'मेघालय'],
  MZ: ['mizoram', 'मिजोरम'],
  NL: ['nagaland', 'नागालैंड'],
  OD: ['odisha', 'orissa', 'ओडिशा', 'ଓଡ଼ିଶା'],
  PB: ['punjab', 'पंजाब', 'ਪੰਜਾਬ'],
  RJ: ['rajasthan', 'राजस्थान', 'રાજસ્થાન'],
  SK: ['sikkim', 'सिक्किम'],
  TN: ['tamil nadu', 'tamilnadu', 'तमिलनाडु', 'தமிழ்நாடு', 'தமிழ் நாடு'],
  TS: ['telangana', 'तेलंगाना', 'తెలంగాణ'],
  TR: ['tripura', 'त्रिपुरा', 'ত্রিপুরা'],
  UP: ['uttar pradesh', 'u.p.', 'up state', 'उत्तर प्रदेश'],
  UK: ['uttarakhand', 'uttaranchal', 'उत्तराखंड'],
  WB: ['west bengal', 'bengal', 'पश्चिम बंगाल', 'পশ্চিমবঙ্গ'],
  AN: ['andaman', 'nicobar'],
  CH: ['chandigarh', 'चंडीगढ़', 'ਚੰਡੀਗੜ੍ਹ'],
  DN: ['dadra', 'nagar haveli', 'daman', 'diu'],
  DL: ['delhi', 'new delhi', 'nct delhi', 'दिल्ली'],
  JK: ['jammu', 'kashmir', 'jammu and kashmir', 'जम्मू'],
  LA: ['ladakh', 'leh', 'लद्दाख'],
  LD: ['lakshadweep'],
  PY: ['puducherry', 'pondicherry', 'புதுச்சேரி'],
};

const SECTOR_KEYWORDS: Array<{ sector: MsmeSector; keywords: string[] }> = [
  {
    sector: 'Agri & Food Processing',
    keywords: [
      'agri', 'agriculture', 'food processing', 'food', 'dairy', 'milk', 'spice', 'masala', 'grain',
      'rice mill', 'flour mill', 'atta', 'chakki', 'doodh', 'gaushala', 'goat farm', 'bakri', 'fish farm', 'machli', 'mushroom', 'honey', 'shahad', 'namkeen', 'mithai', 'sweet shop', 'tiffin', 'bakery', 'papad', 'pickle', 'oil mill', 'poultry', 'agro', 'cold storage',
      'खाद्य', 'कृषि', 'मसाला', 'डेयरी', 'आटा', 'चक्की', 'बेकरी', 'पापड़', 'अचार', 'अन्नप्रक्रिया', 'মশলা', 'খাদ্য', 'ডেয়ারি',
      'ಮಸಾಲೆ', 'ಆಹಾರ', 'മസാല', 'ഭക്ഷ്യ', 'மசாலா', 'உணவு', 'பால்', 'మసాలా', 'ఆహార',
      'મસાલા', 'ખાદ્ય', 'ਮਸਾਲਾ', 'ਖੁਰਾਕ', 'ମସଲା', 'ଖାଦ୍ୟ',
    ],
  },
  {
    sector: 'Textiles & Apparel',
    keywords: [
      'textile', 'textiles', 'apparel', 'garment', 'garments', 'clothing', 'tailoring', 'boutique', 'saree',
      'weaving', 'spinning', 'handloom', 'powerloom', 'silai', 'silayi', 'darzi', 'tailor', 'stitching', 'embroidery', 'kadhai', 'readymade',
      'कपड़ा', 'वस्त्र', 'सिलाई', 'बुनाई', 'कापड', 'বস্ত্র', 'দর্জি', 'వస్త్ర', 'టైలరింగ్',
      'ஆடை', 'தையல்', 'જૂતા', 'કાપડ', 'ಸಿಲೆ', 'ಜವಳಿ', 'വസ്ത്ര', 'തയ്യൽ',
      'ਕੱਪੜਾ', 'ਸਿਲਾਈ', 'ବସ୍ତ୍ର', 'ସିଲାଇ',
    ],
  },
  {
    sector: 'EV & Green Energy',
    keywords: [
      'ev', 'electric vehicle', 'green energy', 'solar', 'renewable', 'battery', 'charging', 'clean tech', 'biogas',
      'सौर', 'हरित ऊर्जा', 'सोलर', 'बैटरी', 'সৌর', 'ಸೌರ', 'സോളാർ', 'சூரிய', 'సౌర', 'સૌર', 'ਸੋਲਰ', 'ସୌର',
    ],
  },
  {
    sector: 'IT & Electronics',
    keywords: [
      'it', 'information technology', 'software', 'electronics', 'electronic', 'hardware', 'semiconductor', 'tech',
      'आईटी', 'इलेक्ट्रॉनिक्स', 'सॉफ्टवेअर', 'ইলেকট্রনিক্স', 'ఎలక్ట్రానిక్స్', 'மின்னணு',
      'ઇલેક્ટ્રોનિક્સ', 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್', 'ഇലക്ട്രോണിക്സ്', 'ਇਲੈਕਟ੍ਰਾਨਿਕਸ', 'ଇଲେକ୍ଟ୍ରୋନିକ୍ସ',
    ],
  },
  {
    sector: 'Handicrafts & Khadi',
    keywords: [
      'handicraft', 'handicrafts', 'khadi', 'artisan', 'pottery', 'craft', 'bamboo',
      'हस्तशिल्प', 'खादी', 'हस्तकला', 'হস্তশিল্প', 'చేతిపనులు', 'கைவினை', 'હસ્તકલા',
      'ಕರಕುಶಲ', 'കരകൗശലം', 'ਦਸਤਕਾਰੀ', 'ହସ୍ତଶିଳ୍ପ',
    ],
  },
  {
    sector: 'Services',
    keywords: [
      'services', 'service', 'logistics', 'transport', 'salon', 'parlour', 'clinic', 'repair', 'hospitality', 'hotel', 'restaurant', 'cafe', 'catering', 'tourism', 'laundry', 'coaching', 'beauty', 'parlor', 'tuition', 'photo studio', 'courier', 'mobile repair', 'computer repair', 'ac repair', 'car wash', 'gym', 'dhaba', 'ब्यूटी पार्लर', 'पार्लर', 'ट्यूशन', 'कोचिंग',
      'सेवा', 'रिपेयर', 'सैलून', 'रेस्टोरेंट', 'হোটেল', 'সেবা', 'సేవలు', 'சேவை', 'સેવા', 'ಸೇವೆ', 'സേവനം', 'ਸੇਵਾ', 'ସେବା',
    ],
  },
  {
    sector: 'Trading / Retail',
    keywords: [
      'trading', 'trade', 'retail', 'wholesale', 'shop', 'store', 'grocery', 'kirana', 'medical', 'pharmacy', 'hardware shop',
      'व्यापार', 'खुदरा', 'किराना', 'दुकान', 'मेडिकल', 'খুচরা', 'দোকান', 'కిరాణా', 'దుకాణం',
      'மளிகை', 'கடை', 'દુકાન', 'કિરાણા', 'ಅಂಗಡಿ', 'കട', 'ਦੁਕਾਨ', 'ଦୋକାନ',
    ],
  },
  {
    sector: 'Manufacturing',
    keywords: [
      'manufacturing', 'manufacture', 'factory', 'industrial', 'production', 'engineering', 'machinery', 'packaging', 'paper cup', 'brick', 'furniture', 'welding', 'agarbatti', 'candle', 'soap', 'detergent', 'printing', 'अगरबत्ती', 'मोमबत्ती', 'साबुन',
      'विनिर्माण', 'उत्पादन', 'कारखाना', 'फैक्ट्री', 'প্যাকেজিং', 'উৎপাদন', 'కార్ఖానా', 'உற்பத்தி', 'தொழிற்சாலை',
      'ઉત્પાદન', 'ಉತ್ಪಾದನೆ', 'ഉൽപ്പാദനം', 'ਉਤਪਾਦਨ', 'ଉତ୍ପାଦନ',
    ],
  },
];

const CATEGORY_KEYWORDS: Array<{ category: ApplicantCategory; keywords: string[] }> = [
  {
    category: 'Women-Owned (>=51%)',
    keywords: [
      'women owned', 'woman owned', 'women', 'woman', 'female', 'mahila',
      'महिला', 'মহিলা', 'महिला उद्योजक', 'మహిళా', 'பெண்கள்', 'મહિલા', 'ಮಹಿಳಾ', 'വനിതാ', 'ਮਹਿਲਾ', 'ମହିଳା',
    ],
  },
  {
    category: 'Divyangjan (PwD)',
    keywords: ['divyangjan', 'divyang', 'pwd', 'disabled', 'disability', 'handicapped', 'दिव्यांग', 'দিবাঙ্গ', 'దివ్యాంగ', 'மாற்றுத்திறனாளி'],
  },
  {
    category: 'Ex-Servicemen',
    keywords: ['ex-servicemen', 'ex servicemen', 'ex serviceman', 'veteran', 'agniveer', 'retired army'],
  },
  {
    category: 'SHG / FPO / Cooperative',
    keywords: ['shg', 'fpo', 'cooperative', 'self help group', 'farmer producer', 'सहकारी', 'স্বনির্ভর গোষ্ঠী'],
  },
  {
    category: 'Youth / First-Time Entrepreneur',
    keywords: ['youth', 'first time', 'first-time', 'young entrepreneur', 'युवा', 'तरुण', 'যুব'],
  },
  {
    category: 'Minorities',
    keywords: ['minorities', 'minority', 'अल्पसंख्यक', 'সংখ্যালঘু'],
  },
  {
    category: 'SC',
    keywords: ['scheduled caste', 'sc category', 'sc', 'अनुसूचित जाति', 'পট্টিভুক্ত জাতি'],
  },
  {
    category: 'ST',
    keywords: ['scheduled tribe', 'st category', 'st', 'अनुसूचित जनजाति', 'आदिवासी'],
  },
  {
    category: 'OBC',
    keywords: ['other backward', 'obc'],
  },
  {
    category: 'General',
    keywords: ['general category', 'general', 'सामान्य', 'সাধারণ'],
  },
];

const ZONE_KEYWORDS: Array<{ zone: LocationZone; keywords: string[] }> = [
  { zone: 'Aspirational District', keywords: ['aspirational district', 'aspirational', 'आकांक्षी जिला'] },
  { zone: 'Backward Block', keywords: ['backward block', 'backward area', 'backward', 'पिछड़ा क्षेत्र'] },
  { zone: 'North-East / Hill Region', keywords: ['north east', 'north-east', 'hill region', 'hill area', 'himalayan', 'पहाड़ी'] },
  {
    zone: 'Industrial Park',
    keywords: ['industrial park', 'industrial estate', 'midc', 'gidc', 'riico', 'sipcot', 'upsida', 'sidc', 'औद्योगिक क्षेत्र'],
  },
  { zone: 'Urban / Metro', keywords: ['urban', 'metro', 'city', 'शहरी', 'நகர்ப்புற', 'শহর', 'నగర'] },
  { zone: 'Rural', keywords: ['rural', 'village', 'gram', 'panchayat', 'ग्रामीण', 'गाँव', 'গ্রাম', 'கிராமப்புற', 'గ్రామీణ', 'ગ્રામીણ', 'ಗ್ರಾಮೀಣ', 'ഗ്രാമീണ', 'ਪੇਂਡੂ', 'ଗ୍ରାମୀଣ'] },
];

const TIER_KEYWORDS: Array<{ tier: MsmeTier; keywords: string[] }> = [
  { tier: 'Micro', keywords: ['micro', 'सूक्ष्म', 'ক্ষুদ্রতম', 'குறு', 'సూక్ష్మ'] },
  { tier: 'Small', keywords: ['small', 'लघु', 'ক্ষুদ্র', 'சிறு', 'చిన్న'] },
  { tier: 'Medium', keywords: ['medium', 'मध्यम', 'মাঝারি', 'நடுத்தர', 'మధ్యతరహా'] },
];

function containsPhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (/^[a-z0-9\s-]+$/i.test(phrase)) {
    return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'i').test(haystack);
  }
  return haystack.includes(phrase.toLowerCase());
}

const UNIT_PATTERN =
  'crores?|crore|cr|करोड़|कोटी|কোটি|கோடி|కోట్లు|కోటి|કરોડ|ಕೋಟಿ|കോടി|ਕਰੋੜ|କୋଟି|lakhs?|lakh|lacs?|lac|लाख|লক্ষ|লাখ|லட்சம்|లక్షలు|లక్ష|લાખ|ಲಕ್ಷ|ലക്ഷം|ਲੱਖ|ଲାଖ|thousand|k|हजार|হাজার|ஆயிரம்|వేలు|હજાર|ಸಾವಿರ|ആയിരം|ਹਜ਼ਾਰ|ହଜାର|l';

function parseAmountInLakhs(rawNumStr: string, unitStr?: string): number | null {
  const cleaned = normalizeIndicDigits(rawNumStr).replace(/,/g, '');
  const val = Number.parseFloat(cleaned);
  if (!Number.isFinite(val) || val <= 0) return null;

  const unit = (unitStr || '').toLowerCase();
  if (/(crore|cr|करोड़|कोटी|কোটি|கோடி|కోట్|కోటి|કરોડ|ಕೋಟಿ|കോടി|ਕਰੋੜ|କୋଟି)/.test(unit)) {
    return Math.round(val * 100 * 10) / 10;
  }
  if (/(lakh|lac|l|लाख|লক্ষ|লাখ|லட்சம்|లక్ష|લાખ|ಲಕ್ಷ|ലക്ഷം|ਲੱਖ|ଲାଖ)/.test(unit)) {
    return Math.round(val * 10) / 10;
  }
  if (/(thousand|k|हजार|হাজার|ஆயிரம்|వేలు|હજાર|ಸಾವಿರ|ആയിരം|ਹਜ਼ਾਰ|ହଜାର)/.test(unit)) {
    return Math.round((val / 100) * 100) / 100;
  }
  if (val >= 100000) {
    return Math.round((val / 100000) * 10) / 10;
  }
  return Math.round(val * 10) / 10;
}

function extractLabeledAmount(
  text: string,
  labelPatterns: string[]
): number | null {
  const labelsRegex = labelPatterns.join('|');
  const forwardRegex = new RegExp(
    `(?:${labelsRegex})(?:\\s+(?:is|to|at|of|around|approx|approximately|for|=|:))?\\s*(?:rs\\.?|inr|₹|रु\\.?|ரூ\\.?|৳)?\\s*(\\d+(?:,\\d+)*(?:\\.\\d+)?)\\s*(${UNIT_PATTERN})?`,
    'i'
  );
  const forwardMatch = text.match(forwardRegex);
  if (forwardMatch?.[1]) {
    return parseAmountInLakhs(forwardMatch[1], forwardMatch[2]);
  }

  const reverseRegex = new RegExp(
    `(?:rs\\.?|inr|₹|रु\\.?|ரூ\\.?|৳)?\\s*(\\d+(?:,\\d+)*(?:\\.\\d+)?)\\s*(${UNIT_PATTERN})\\s+(?:of\\s+)?(?:${labelsRegex})`,
    'i'
  );
  const reverseMatch = text.match(reverseRegex);
  if (reverseMatch?.[1]) {
    return parseAmountInLakhs(reverseMatch[1], reverseMatch[2]);
  }

  return null;
}

const SPOKEN_NUMBER_WORDS: Array<[RegExp, string]> = [
  [/(^|\s)(?:twenty[\s-]+five|पच्चीस)(?=\s|$)/gi, '$125'],
  [/(^|\s)(?:seventy[\s-]+five|पचहत्तर)(?=\s|$)/gi, '$175'],
  [/(^|\s)(?:hundred|एक\s+सौ|सौ)(?=\s|$)/gi, '$1100'],
  [/(^|\s)(?:ninety|नब्बे)(?=\s|$)/gi, '$190'],
  [/(^|\s)(?:eighty|अस्सी)(?=\s|$)/gi, '$180'],
  [/(^|\s)(?:seventy|सत्तर)(?=\s|$)/gi, '$170'],
  [/(^|\s)(?:sixty|साठ)(?=\s|$)/gi, '$160'],
  [/(^|\s)(?:fifty|पचास)(?=\s|$)/gi, '$150'],
  [/(^|\s)(?:forty|चालीस)(?=\s|$)/gi, '$140'],
  [/(^|\s)(?:thirty|तीस)(?=\s|$)/gi, '$130'],
  [/(^|\s)(?:twenty|बीस)(?=\s|$)/gi, '$120'],
  [/(^|\s)(?:fifteen|पंद्रह)(?=\s|$)/gi, '$115'],
  [/(^|\s)(?:twelve|बारह)(?=\s|$)/gi, '$112'],
  [/(^|\s)(?:ten|दस)(?=\s|$)/gi, '$110'],
  [/(^|\s)(?:five|पांच|पाँच)(?=\s|$)/gi, '$15'],
  [/(^|\s)(?:two|दो)(?=\s|$)/gi, '$12'],
  [/(^|\s)(?:one|एक)(?=\s|$)/gi, '$11'],
];

function normalizeSpokenNumberWords(text: string): string {
  // Round 4 (R4-6, R4-7): the shared reader knows every number word 1-100 in English, Hindi and Marathi, and "thirty five".
  let out = replaceNumberWordsWithDigits(text);
  for (const [pattern, replacement] of SPOKEN_NUMBER_WORDS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function parseProfileVoiceCommand(
  transcript: string,
  currentProfile: EnterpriseProfile
): VoiceParseResult {
  const normalized = normalizeSpokenNumberWords(
    normalizeIndicDigits(transcript.trim()).toLowerCase()
  );
  const updated: EnterpriseProfile = { ...currentProfile };
  const changes: string[] = [];

  if (!normalized) {
    return { updatedProfile: updated, appliedChanges: [], matchedAny: false };
  }

  // 1. Annual Turnover / Projected Year-1 Sales
  const turnover = extractLabeledAmount(normalized, [
    'annual turnover', 'yearly turnover', 'turnover', 'annual sales',
    'year 1 sales', 'year one sales', 'projected sales', 'sales', 'revenue',
    'टर्नओवर', 'बिक्री', 'विक्री', 'বিক্রয়', 'টার্নওভার', 'விற்பனை', 'டர்ன்ஓவர்',
    'అమ్మకాలు', 'టర్నోవర్', 'વેચાણ', 'ಮಾರಾಟ', 'വിൽപ്പന', 'ਵਿਕਰੀ', 'ବିକ୍ରୟ',
  ]);
  if (turnover !== null) {
    const clamped = Math.min(2500, Math.max(5, Math.round(turnover)));
    updated.projectedYear1SalesLakhs = clamped;
    changes.push(`Annual Turnover → ₹${clamped}L`);
  }

  // 2. Fixed Capex
  const capex = extractLabeledAmount(normalized, [
    'fixed capex', 'capex', 'capital expenditure', 'machinery cost',
    'project cost', 'fixed investment', 'investment',
    'पूंजी', 'निवेश', 'गुंतवणूक', 'বিনিয়োগ', 'মূলধন', 'முதலீடு',
    'పెట్టుబడి', 'રોકાણ', 'ಹೂಡಿಕೆ', 'നിക്ഷേപം', 'ਨਿਵੇਸ਼', 'ପୁଞ୍ଜି', 'ନିବେଶ',
  ]);
  if (capex !== null) {
    const clamped = Math.min(1000, Math.max(1, Math.round(capex)));
    updated.fixedCapexLakhs = clamped;
    changes.push(`Fixed Capex → ₹${clamped}L`);
  }

  // 3. Working Capital
  const wc = extractLabeledAmount(normalized, [
    'working capital', 'wc', 'cash credit', 'cc limit',
    'कार्यशील पूंजी', 'खेळते भांडवल', 'চলতি মূলধন', 'நடைமுறை மூலதனம்', 'કાર્યશીલ મૂડી',
  ]);
  if (wc !== null) {
    const clamped = Math.min(500, Math.max(0, Math.round(wc)));
    updated.workingCapitalLakhs = clamped;
    changes.push(`Working Capital → ₹${clamped}L`);
  }

  // 4. Loan Tenure (years)
  const tenureMatch = normalized.match(
    /(?:loan\s+tenure|tenure|repayment\s+period|loan\s+period|अवधि|मुदत|মেয়াদ|காலம்|కాలం|મુદત|ಅವಧಿ|കാലാവധി|ਮਿਆਦ|ଅବଧି)(?:\s+(?:to|of|is|for|kept|set))?\s*(\d{1,2})\s*(?:years?|yrs?|साल|वर्ष|বছর|ஆண்டு|வருடம்|ఏళ్ళు|સંવત્સર|વર્ષ|ವರ್ಷ|വർഷം|ਸਾਲ|ବର୍ଷ)?/i
  );
  if (tenureMatch?.[1]) {
    const yrs = Math.min(15, Math.max(1, Number.parseInt(tenureMatch[1], 10)));
    if (Number.isFinite(yrs)) {
      updated.loanTenureYears = yrs;
      changes.push(`Loan Tenure → ${yrs} yrs`);
    }
  }

  // 5. Interest Rate (%)
  const rateMatch = normalized.match(
    /(?:interest\s+rate|rate\s+of\s+interest|roi|interest|ब्याज\s+दर|ब्याज|व्याज|সুদ|வட்டி|వడ్డీ|વ્યાજ|ಬಡ್ಡಿ|പലിശ|ਵਿਆਜ|ସୁଧ)(?:\s+(?:to|of|is|at))?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:%|percent|percentage|प्रतिशत|टक्के|শতাংশ|சதவீதம்)?/i
  );
  if (rateMatch?.[1]) {
    const rate = Math.min(24, Math.max(4, Number.parseFloat(rateMatch[1])));
    if (Number.isFinite(rate)) {
      updated.interestRatePercent = rate;
      changes.push(`Interest Rate → ${rate}%`);
    }
  }

  // 5b. District extraction across Indic scripts
  const rawTrimmed = transcript.trim();
  const districtForward = rawTrimmed.match(
    /(?:district|जिला|जिल्हा|জেলা|மாவட்டம்|జిల్లా|જિલ્લો|ಜಿಲ್ಲೆ|ജില്ല|ਜ਼ਿਲ੍ਹਾ|ଜିଲ୍ଲା|dist\.?)\s+(?:is|name|:)?\s*([^\s,][^\n,]{1,28}?)(?=\s*(?:,|and|state|sector|tier|category|zone|capex|budget|with|$))/i
  );
  const districtPrep = rawTrimmed.match(/(?:^|[\s,])(?:in|at|from|of)\s+([A-Za-z][A-Za-z-]{1,20}(?:\s+[A-Za-z][A-Za-z-]{1,16})?)\s+district\b/i);
  const districtSingle = rawTrimmed.match(/\b([A-Za-z][A-Za-z-]{1,22})\s+district\b/i);
  const extractedDistrict = (districtForward?.[1] || districtPrep?.[1] || districtSingle?.[1])?.trim();
  if (extractedDistrict && extractedDistrict.length >= 2) {
    updated.district = extractedDistrict.replace(/\b[a-z]/g, (c) => c.toUpperCase());
    changes.push(`District → ${updated.district}`);
  }

  // 5c. Enterprise / Business Name extraction
  const nameMatch = rawTrimmed.match(
    /(?:enterprise\s+name|business\s+name|unit\s+name|company\s+name|name\s+is|call\s+it)\s*(?:is|:|as)?\s*["']?([A-Za-z0-9\u0900-\u0D7F][A-Za-z0-9\u0900-\u0D7F\s.&'-]{2,40}?)["']?(?=\s*(?:,|in\s+|with\s+|sector|state|district|capex|turnover|$))/i
  );
  if (nameMatch?.[1]) {
    const cleanName = nameMatch[1].trim();
    if (cleanName.length >= 2) {
      updated.enterpriseName = cleanName;
      changes.push(`Unit Name → ${cleanName}`);
    }
  }

  // 6. MSME Sector
  for (const entry of SECTOR_KEYWORDS) {
    if (entry.keywords.some((kw) => containsPhrase(normalized, kw))) {
      updated.sector = entry.sector;
      changes.push(`Sector → ${entry.sector}`);
      break;
    }
  }

  // 7. Udyam Tier
  for (const entry of TIER_KEYWORDS) {
    if (entry.keywords.some((kw) => containsPhrase(normalized, kw))) {
      updated.tier = entry.tier;
      changes.push(`Tier → ${entry.tier}`);
      break;
    }
  }

  // 8. State / UT
  let matchedStateCode: string | null = null;
  for (const policy of STATE_POLICIES) {
    if (containsPhrase(normalized, policy.name.toLowerCase())) {
      matchedStateCode = policy.code;
      break;
    }
  }
  if (!matchedStateCode) {
    for (const [code, aliases] of Object.entries(STATE_ALIASES)) {
      if (aliases.some((alias) => containsPhrase(normalized, alias))) {
        matchedStateCode = code;
        break;
      }
    }
  }
  if (matchedStateCode) {
    const stateObj = STATE_POLICIES.find((s) => s.code === matchedStateCode);
    if (stateObj) {
      updated.stateCode = stateObj.code;
      changes.push(`State/UT → ${stateObj.name}`);
    }
  }

  // 9. Applicant Category
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => containsPhrase(normalized, kw))) {
      updated.category = entry.category;
      changes.push(`Category → ${entry.category}`);
      break;
    }
  }

  // 10. Location Zone
  for (const entry of ZONE_KEYWORDS) {
    if (entry.keywords.some((kw) => containsPhrase(normalized, kw))) {
      updated.zone = entry.zone;
      changes.push(`Zone → ${entry.zone}`);
      break;
    }
  }

  return {
    updatedProfile: updated,
    appliedChanges: changes,
    matchedAny: changes.length > 0,
  };
}
