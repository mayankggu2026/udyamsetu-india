import type { LanguageCode } from '../types/msme.ts';

export interface IndianStateEntry {
  code: string;
  name: string;
  isUT: boolean;
  aliases: string[];
}

export const INDIAN_STATE_CATALOG: IndianStateEntry[] = [
  { code: 'AP', name: 'Andhra Pradesh', isUT: false, aliases: ['andhra'] },
  { code: 'AR', name: 'Arunachal Pradesh', isUT: false, aliases: ['arunachal'] },
  { code: 'AS', name: 'Assam', isUT: false, aliases: [] },
  { code: 'BR', name: 'Bihar', isUT: false, aliases: [] },
  { code: 'CG', name: 'Chhattisgarh', isUT: false, aliases: ['chattisgarh'] },
  { code: 'GA', name: 'Goa', isUT: false, aliases: [] },
  { code: 'GJ', name: 'Gujarat', isUT: false, aliases: ['gujrat'] },
  { code: 'HR', name: 'Haryana', isUT: false, aliases: [] },
  { code: 'HP', name: 'Himachal Pradesh', isUT: false, aliases: ['himachal'] },
  { code: 'JH', name: 'Jharkhand', isUT: false, aliases: [] },
  { code: 'KA', name: 'Karnataka', isUT: false, aliases: [] },
  { code: 'KL', name: 'Kerala', isUT: false, aliases: [] },
  { code: 'MP', name: 'Madhya Pradesh', isUT: false, aliases: [] },
  { code: 'MH', name: 'Maharashtra', isUT: false, aliases: ['maharastra'] },
  { code: 'MN', name: 'Manipur', isUT: false, aliases: [] },
  { code: 'ML', name: 'Meghalaya', isUT: false, aliases: [] },
  { code: 'MZ', name: 'Mizoram', isUT: false, aliases: [] },
  { code: 'NL', name: 'Nagaland', isUT: false, aliases: [] },
  { code: 'OD', name: 'Odisha', isUT: false, aliases: ['orissa'] },
  { code: 'PB', name: 'Punjab', isUT: false, aliases: [] },
  { code: 'RJ', name: 'Rajasthan', isUT: false, aliases: [] },
  { code: 'SK', name: 'Sikkim', isUT: false, aliases: [] },
  { code: 'TN', name: 'Tamil Nadu', isUT: false, aliases: ['tamilnadu'] },
  { code: 'TS', name: 'Telangana', isUT: false, aliases: [] },
  { code: 'TR', name: 'Tripura', isUT: false, aliases: [] },
  { code: 'UP', name: 'Uttar Pradesh', isUT: false, aliases: [] },
  { code: 'UK', name: 'Uttarakhand', isUT: false, aliases: ['uttaranchal'] },
  { code: 'WB', name: 'West Bengal', isUT: false, aliases: ['bengal'] },
  {
    code: 'AN',
    name: 'Andaman & Nicobar Islands',
    isUT: true,
    aliases: ['andaman and nicobar islands', 'andaman and nicobar', 'andaman'],
  },
  { code: 'CH', name: 'Chandigarh', isUT: true, aliases: [] },
  {
    code: 'DN',
    name: 'Dadra & Nagar Haveli and Daman & Diu',
    isUT: true,
    aliases: [
      'dadra and nagar haveli and daman and diu',
      'dadra and nagar haveli',
      'daman and diu',
    ],
  },
  {
    code: 'DL',
    name: 'Delhi (NCT)',
    isUT: true,
    aliases: ['delhi', 'new delhi', 'nct of delhi', 'national capital territory of delhi'],
  },
  {
    code: 'JK',
    name: 'Jammu & Kashmir',
    isUT: true,
    aliases: ['jammu and kashmir', 'jammu kashmir', 'kashmir'],
  },
  { code: 'LA', name: 'Ladakh', isUT: true, aliases: ['leh'] },
  { code: 'LD', name: 'Lakshadweep', isUT: true, aliases: [] },
  { code: 'PY', name: 'Puducherry', isUT: true, aliases: ['pondicherry'] },
];

export function matchIndianStateCode(
  rawStateName?: string | null
): { code: string; name: string } | null {
  const clean = String(rawStateName || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\s+/g, ' ');
  if (!clean) return null;

  const isoCodeMatch = clean.match(/^in-([a-z]{2})$/i);
  if (isoCodeMatch) {
    const code = isoCodeMatch[1].toUpperCase();
    const isoMapped = code === 'OR' ? 'OD' : code === 'TG' ? 'TS' : code === 'UT' ? 'UK' : code;
    const found = INDIAN_STATE_CATALOG.find((s) => s.code === isoMapped);
    if (found) return { code: found.code, name: found.name };
  }

  for (const entry of INDIAN_STATE_CATALOG) {
    const normalizedName = entry.name.toLowerCase().replace(/&/g, ' and ').replace(/\s+/g, ' ');
    if (clean === normalizedName || clean === entry.code.toLowerCase()) {
      return { code: entry.code, name: entry.name };
    }
    if (entry.aliases.some((a) => clean === a.toLowerCase() || clean.includes(a.toLowerCase()))) {
      return { code: entry.code, name: entry.name };
    }
    if (clean.includes(normalizedName)) {
      return { code: entry.code, name: entry.name };
    }
  }

  return null;
}

export function cleanDistrictName(
  rawDistrict?: string | null,
  fallbackCity?: string | null
): string {
  const raw = String(rawDistrict || fallbackCity || '').trim();
  if (!raw) return '';

  const stripped = raw
    .replace(/\b(district|division|tehsil|taluka|mandal|sub-district|subdistrict)\b/gi, '')
    .replace(/(ज़िला|जिला|जिल्हा|জেলা|மாவட்டம்|జిల్లా)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) return '';
  return stripped.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

export function extractStateAndDistrictFromAddress(address: {
  country_code?: string;
  countryCode?: string;
  country?: string;
  state?: string;
  principalSubdivision?: string;
  state_district?: string;
  county?: string;
  city?: string;
  town?: string;
  village?: string;
  locality?: string;
  suburb?: string;
}): {
  outsideIndia: boolean;
  countryName?: string;
  stateCode?: string;
  stateName?: string;
  district?: string;
} {
  const cc = (address.country_code || address.countryCode || '').toLowerCase();
  if (cc && cc !== 'in') {
    return {
      outsideIndia: true,
      countryName: address.country || cc.toUpperCase(),
    };
  }

  const stateMatched = matchIndianStateCode(address.state || address.principalSubdivision);
  if (!stateMatched) {
    return {
      outsideIndia: false,
    };
  }

  const districtCandidate = cleanDistrictName(
    address.state_district || address.county || address.city || address.town || address.locality,
    address.village || address.suburb || stateMatched.name
  );

  return {
    outsideIndia: false,
    countryName: 'India',
    stateCode: stateMatched.code,
    stateName: stateMatched.name,
    district: districtCandidate || stateMatched.name,
  };
}

export interface DetectLocationUiCopy {
  buttonLabel: string;
  detectingLabel: string;
  detectedPrefix: string;
  permissionDeniedMsg: string;
  unavailableMsg: string;
  outsideIndiaMsg: string;
}

const DETECT_LOC_COPY: Record<string, DetectLocationUiCopy> = {
  en: {
    buttonLabel: 'Detect My Location',
    detectingLabel: 'Detecting your location...',
    detectedPrefix: 'Location set to',
    permissionDeniedMsg: 'Location permission denied. Tap Speak or select your State & District manually.',
    unavailableMsg: 'Unable to detect GPS location automatically. Please speak or type your State & District.',
    outsideIndiaMsg: 'Your GPS appears outside India. Please select your target Indian State & District.',
  },
  hi: {
    buttonLabel: 'मेरा स्थान स्वतः खोजें (GPS)',
    detectingLabel: 'आपका राज्य और जिला खोज रहे हैं...',
    detectedPrefix: 'स्थान मिल गया:',
    permissionDeniedMsg: 'लोकेशन की अनुमति बंद है। कृपया बोलकर बताएं या सूची से चुनें।',
    unavailableMsg: 'GPS से लोकेशन नहीं मिल सकी। कृपया अपना राज्य व जिला बोलें या लिखें।',
    outsideIndiaMsg: 'आपका स्थान भारत से बाहर दिखा रहा है। कृपया अपना भारतीय राज्य व जिला चुनें।',
  },
  bn: {
    buttonLabel: 'আমার অবস্থান স্বয়ংক্রিয়ভাবে খুঁজুন',
    detectingLabel: 'আপনার রাজ্য ও জেলা খোঁজা হচ্ছে...',
    detectedPrefix: 'অবস্থান পাওয়া গেছে:',
    permissionDeniedMsg: 'লোকেশনের অনুমতি বন্ধ আছে। মুখে বলুন বা তালিকা থেকে বেছে নিন।',
    unavailableMsg: 'GPS থেকে অবস্থান পাওয়া যায়নি। অনুগ্রহ করে রাজ্য ও জেলা বলুন বা লিখুন।',
    outsideIndiaMsg: 'GPS অবস্থান ভারতের বাইরে দেখাচ্ছে। অনুগ্রহ করে ভারতের রাজ্য ও জেলা বেছে নিন।',
  },
  mr: {
    buttonLabel: 'माझे ठिकाण आपोआप शोधा (GPS)',
    detectingLabel: 'तुमचे राज्य व जिल्हा शोधत आहोत...',
    detectedPrefix: 'ठिकाण सापडले:',
    permissionDeniedMsg: 'लोकेशनची परवानगी नाकारली आहे. बोलून सांगा किंवा यादीतून निवडा.',
    unavailableMsg: 'GPS वरून ठिकाण सापडले नाही. कृपया राज्य व जिल्हा बोला किंवा टाइप करा.',
    outsideIndiaMsg: 'GPS ठिकाण भारताबाहेर दिसत आहे. कृपया भारतातील राज्य व जिल्हा निवडा.',
  },
  te: {
    buttonLabel: 'నా ప్రాంతాన్ని గుర్తించు (GPS)',
    detectingLabel: 'మీ రాష్ట్రం & జిల్లాను గుర్తిస్తోంది...',
    detectedPrefix: 'గుర్తించిన ప్రాంతం:',
    permissionDeniedMsg: 'లొకేషన్ అనుమతి నిరాకరించబడింది. దయచేసి మాట్లాడండి లేదా ఎంచుకోండి.',
    unavailableMsg: 'GPS ద్వారా గుర్తించలేకపోయాము. దయచేసి మీ రాష్ట్రం & జిల్లా చెప్పండి.',
    outsideIndiaMsg: 'మీ GPS భారతదేశం వెలుపల ఉంది. దయచేసి భారత రాష్ట్రం & జిల్లాను ఎంచుకోండి.',
  },
  ta: {
    buttonLabel: 'என் இருப்பிடத்தைக் கண்டறி (GPS)',
    detectingLabel: 'உங்கள் மாநிலம் & மாவட்டம் கண்டறியப்படுகிறது...',
    detectedPrefix: 'கண்டறியப்பட்டது:',
    permissionDeniedMsg: 'இருப்பிட அனுமதி மறுக்கப்பட்டது. பேசி அல்லது பட்டியலில் தேர்வு செய்யவும்.',
    unavailableMsg: 'GPS மூலம் கண்டறிய முடியவில்லை. உங்கள் மாநிலம் & மாவட்டத்தைச் சொல்லவும்.',
    outsideIndiaMsg: 'உங்கள் GPS இந்தியாவிற்கு வெளியே உள்ளது. இந்திய மாநிலத்தைத் தேர்வு செய்யவும்.',
  },
  gu: {
    buttonLabel: 'મારું સ્થાન આપોઆપ શોધો (GPS)',
    detectingLabel: 'તમારું રાજ્ય અને જિલ્લો શોધી રહ્યા છીએ...',
    detectedPrefix: 'સ્થાન મળ્યું:',
    permissionDeniedMsg: 'લોકેશન પરવાનગી બંધ છે. કૃપા કરીને બોલો અથવા યાદીમાંથી પસંદ કરો.',
    unavailableMsg: 'GPS થી સ્થાન મળ્યું નહીં. કૃપા કરીને રાજ્ય અને જિલ્લો બોલો અથવા લખો.',
    outsideIndiaMsg: 'તમારું GPS ભારતની બહાર છે. કૃપા કરીને ભારતીય રાજ્ય અને જિલ્લો પસંદ કરો.',
  },
  kn: {
    buttonLabel: 'ನನ್ನ ಸ್ಥಳವನ್ನು ಪತ್ತೆಹಚ್ಚಿ (GPS)',
    detectingLabel: 'ನಿಮ್ಮ ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆಯನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ...',
    detectedPrefix: 'ಪತ್ತೆಯಾದ ಸ್ಥಳ:',
    permissionDeniedMsg: 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಮಾತನಾಡಿ ಅಥವಾ ಆಯ್ಕೆ ಮಾಡಿ.',
    unavailableMsg: 'GPS ಮೂಲಕ ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆಯನ್ನು ಹೇಳಿ.',
    outsideIndiaMsg: 'ನಿಮ್ಮ GPS ಭಾರತದ ಹೊರಗಿದೆ. ದಯವಿಟ್ಟು ಭಾರತೀಯ ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.',
  },
  ml: {
    buttonLabel: 'എന്റെ സ്ഥലം കണ്ടെത്തുക (GPS)',
    detectingLabel: 'നിങ്ങളുടെ സംസ്ഥാനവും ജില്ലയും കണ്ടെത്തുന്നു...',
    detectedPrefix: 'കണ്ടെത്തിയ സ്ഥലം:',
    permissionDeniedMsg: 'ലൊക്കേഷൻ അനുമതി നിരസിച്ചു. ദയവായി സംസാരിക്കുക അല്ലെങ്കിൽ തിരഞ്ഞെടുക്കുക.',
    unavailableMsg: 'GPS വഴി കണ്ടെത്താനായില്ല. ദയവായി സംസ്ഥാനവും ജില്ലയും പറയുക.',
    outsideIndiaMsg: 'നിങ്ങളുടെ GPS ഇന്ത്യയ്ക്ക് പുറത്താണ്. ദയവായി ഇന്ത്യൻ സംസ്ഥാനവും ജില്ലയും തിരഞ്ഞെടുക്കുക.',
  },
  pa: {
    buttonLabel: 'ਮੇਰਾ ਟਿਕਾਣਾ ਆਪਣੇ ਆਪ ਲੱਭੋ (GPS)',
    detectingLabel: 'ਤੁਹਾਡਾ ਰਾਜ ਅਤੇ ਜ਼ਿਲ੍ਹਾ ਲੱਭਿਆ ਜਾ ਰਿਹਾ ਹੈ...',
    detectedPrefix: 'ਟਿਕਾਣਾ ਮਿਲਿਆ:',
    permissionDeniedMsg: 'ਲੋਕੇਸ਼ਨ ਦੀ ਇਜਾਜ਼ਤ ਬੰਦ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਬੋਲੋ ਜਾਂ ਸੂਚੀ ਵਿੱਚੋਂ ਚੁਣੋ।',
    unavailableMsg: 'GPS ਤੋਂ ਟਿਕਾਣਾ ਨਹੀਂ ਮਿਲਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ ਰਾਜ ਤੇ ਜ਼ਿਲ੍ਹਾ ਬੋਲੋ ਜਾਂ ਲਿਖੋ।',
    outsideIndiaMsg: 'ਤੁਹਾਡਾ GPS ਭਾਰਤ ਤੋਂ ਬਾਹਰ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ ਭਾਰਤੀ ਰਾਜ ਅਤੇ ਜ਼ਿਲ੍ਹਾ ਚੁਣੋ।',
  },
  or: {
    buttonLabel: 'ମୋର ସ୍ଥାନ ସ୍ୱୟଂଚାଳିତ ଖୋଜନ୍ତୁ (GPS)',
    detectingLabel: 'ଆପଣଙ୍କ ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ଖୋଜାଯାଉଛି...',
    detectedPrefix: 'ସ୍ଥାନ ମିଳିଲା:',
    permissionDeniedMsg: 'ଲୋକେସନ୍ ଅନୁମତି ବନ୍ଦ ଅଛି। ଦୟାକରି କୁହନ୍ତୁ କିମ୍ବା ତାଲିକାରୁ ବାଛନ୍ତୁ।',
    unavailableMsg: 'GPS ରୁ ସ୍ଥାନ ମିଳିଲା ନାହିଁ। ଦୟାକରି ରାଜ୍ୟ ଓ ଜିଲ୍ଲା କୁହନ୍ତୁ କିମ୍ବା ଲେଖନ୍ତୁ।',
    outsideIndiaMsg: 'ଆପଣଙ୍କ GPS ଭାରତ ବାହାରେ ଅଛି। ଦୟାକରି ଭାରତୀୟ ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ବାଛନ୍ତୁ।',
  },
};

export function getDetectLocationCopy(languageCode?: LanguageCode | string): DetectLocationUiCopy {
  const code = String(languageCode || 'en');
  return DETECT_LOC_COPY[code] ?? DETECT_LOC_COPY.en;
}
