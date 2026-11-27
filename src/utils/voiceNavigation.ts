import { ActiveModule } from '../types/msme';

export interface VoiceNavMatch {
  module: ActiveModule;
  spokenConfirmation: string;
}

const ASCII_INTENT_VERBS =
  /\b(open|go\s+to|show|navigate|switch\s+to|take\s+me\s+to|jump\s+to|start|kholo|dikhao|jao|tira|teruvu|tere|thurakku|khol|khola)\b/i;

const INDIC_INTENT_VERBS = [
  // Hindi / Devanagari & Marathi
  'खोलो', 'खोलिए', 'खोलें', 'दिखाओ', 'दिखाइए', 'जाओ', 'जाइए', 'ले चलो', 'उघडा', 'दाखवा', 'जा',
  // Bengali
  'খোলো', 'খুলুন', 'দেখাও', 'দেখান', 'যাও', 'যান',
  // Telugu
  'తెరువు', 'తెరవండి', 'చూపించు', 'చూపించండి', 'వెళ్ళు', 'వెళ్ళండి',
  // Tamil
  'திற', 'திறக்கவும்', 'காட்டு', 'காட்டுங்கள்', 'செல்', 'செல்லவும்',
  // Gujarati
  'ખોલો', 'બતાવો', 'જાઓ',
  // Kannada
  'ತೆರೆಯಿರಿ', 'ತೆರೆ', 'ತೋರಿಸಿ', 'ಹೋಗಿ',
  // Malayalam
  'തുറക്കൂ', 'തുറക്കുക', 'കാണിക്കൂ', 'പോകൂ',
  // Punjabi
  'ਖੋਲ੍ਹੋ', 'ਖੋਲੋ', 'ਦਿਖਾਓ', 'ਜਾਓ',
  // Odia
  'ଖୋଲନ୍ତୁ', 'ଦେଖାନ୍ତୁ', 'ଯାଆନ୍ତୁ',
];

function containsAnyTerm(text: string, terms: string[]): boolean {
  return terms.some((t) => {
    if (/^[a-z0-9\s-]+$/i.test(t)) {
      const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'i').test(text);
    }
    return text.includes(t.toLowerCase());
  });
}

function hasNavigationIntent(text: string): boolean {
  return (
    ASCII_INTENT_VERBS.test(text) ||
    /\b(step\s*[1-6]|module\s*[0-6]|स्टेप\s*[1-6]|कदम\s*[1-6]|படி\s*[1-6]|ধাপ\s*[1-6])\b/i.test(text) ||
    INDIC_INTENT_VERBS.some((v) => text.includes(v))
  );
}

const MODULE_TRIGGERS: Array<{
  module: ActiveModule;
  stepRegex: RegExp;
  keywords: string[];
  confirmation: string;
}> = [
  {
    module: 'idea',
    stepRegex: /\b(step\s*0?1|step\s*one|स्टेप\s*1|படி\s*1|ধাপ\s*1)\b/i,
    keywords: [
      'idea', 'setup', 'startup', 'registration guide', 'gst guide', 'noc', 'land criteria',
      'विचार', 'शुरुआत', 'स्टार्टअप', 'आईडिया', 'আইডিয়া', 'শুরু', 'कल्पना', 'सुरुवात',
      'ఆలోచన', 'ప్రారంభం', 'யோசனை', 'தொடக்கம்', 'વિચાર', 'શરૂઆત',
      'ಕಲ್ಪನೆ', 'ಆರಂಭ', 'ആശയം', 'തുടക്കം', 'ਵਿਚਾਰ', 'ਸ਼ੁਰੂਆਤ', 'ଆଇଡିଆ', 'ଆରମ୍ଭ',
    ],
    confirmation: 'Opening Step 1: Idea and Setup Launchpad.',
  },
  {
    module: 'stacker',
    stepRegex: /\b(step\s*0?2|step\s*two|स्टेप\s*2|படி\s*2|ধাপ\s*2)\b/i,
    keywords: [
      'subsidy', 'subsidies', 'stacker', 'pmegp', 'incentive', 'subisdy',
      'सब्सिडी', 'अनुदान', 'ভর্তুকি', 'సబ్సిడీ', 'రాయితీ', 'மானியம்', 'સબસિડી',
      'ಸಬ್ಸಿಡಿ', 'സബ്‌സിഡി', 'സബ്സിഡി', 'ਸਬਸਿਡੀ', 'ସବସିଡି', 'ସବ୍‌ସିଡି',
    ],
    confirmation: 'Opening Step 2: Central and State Subsidy Stacker.',
  },
  {
    module: 'dpr',
    stepRegex: /\b(step\s*0?3|step\s*three|स्टेप\s*3|படி\s*3|ধাপ\s*3)\b/i,
    keywords: [
      'dpr', 'project report', 'dscr', 'emi', 'amortization', 'cash flow', 'loan report',
      'डीपीआर', 'प्रोजेक्ट रिपोर्ट', 'ডিপিআর', 'డీపీఆర్', 'பட்டியல்', 'வங்கி dpr',
      'ડીપીઆર', 'ಡಿಪಿಆರ್', 'ഡിപിആർ', 'ਡੀਪੀਆਰ', 'ଡିପିଆର୍',
    ],
    confirmation: 'Opening Step 3: Bankable DPR and EMI Schedule.',
  },
  {
    module: 'compliance',
    stepRegex: /\b(step\s*0?4|step\s*four|स्टेप\s*4|படி\s*4|ধাপ\s*4)\b/i,
    keywords: [
      'compliance', 'audit', 'checklist', 'document verify', 'documents',
      'अनुपालन', 'ऑडिट', 'दस्तावेज़', 'কমপ্লায়েন্স', 'অডিট', 'कागदपत्र',
      'కంప్లయన్స్', 'ఆడిట్', 'இணக்க', 'தணிக்கை', 'અનુપાલન', 'ઓડિટ',
      'ಅನುಸರಣೆ', 'ಆಡಿಟ್', 'കംപ്ലയൻസ്', 'ഓഡിറ്റ്', 'ਪਾਲਣਾ', 'ਆਡਿਟ', 'ଅନୁପାଳନ', 'ଅଡିଟ୍',
    ],
    confirmation: 'Opening Step 4: Compliance Audit and Document Checklist.',
  },
  {
    module: 'legal',
    stepRegex: /\b(step\s*0?5|step\s*five|स्टेप\s*5|படி\s*5|ধাপ\s*5)\b/i,
    keywords: [
      'legal', 'rbi', 'objection', 'letter', 'map', 'maps', 'dic', 'nearby office',
      'कानूनी', 'आरबीआई', 'आपत्ति', 'আইনি', 'কায়দেশীর', 'कायदेशीर', 'న్యాయ',
      'சட்ட', 'வங்கி ஆட்சேபனை', 'કાનૂની', 'ಕಾನೂನು', 'നിയമ', 'ਕਾਨੂੰਨੀ', 'ଆଇନଗତ',
    ],
    confirmation: 'Opening Step 5: Legal Shield and Nearby MSME Offices.',
  },
  {
    module: 'radar',
    stepRegex: /\b(step\s*0?6|step\s*six|स्टेप\s*6|படி\s*6|ধাপ\s*6)\b/i,
    keywords: [
      'radar', 'policy matrix', '36 state', 'all states',
      'रडार', 'नीति', 'রাডার', 'धोरण', 'రాడార్', 'పాలసీ', 'ரேடார்', 'கொள்கை',
      'રડાર', 'નીતિ', 'ರೇಡಾರ್', 'ನೀತಿ', 'റഡാർ', 'നയം', 'ਰਾਡਾਰ', 'ਨੀਤੀ', 'ରାଡାର୍', 'ନୀତି',
    ],
    confirmation: 'Opening Step 6: Live Policy Radar across 36 States and Union Territories.',
  },
];

export function detectVoiceNavigationTarget(rawText: string): VoiceNavMatch | null {
  const text = rawText.trim().toLowerCase();
  if (!text) return null;

  const intentPresent = hasNavigationIntent(text);

  for (const entry of MODULE_TRIGGERS) {
    if (entry.stepRegex.test(text)) {
      return {
        module: entry.module,
        spokenConfirmation: entry.confirmation,
      };
    }
    if (intentPresent && containsAnyTerm(text, entry.keywords)) {
      return {
        module: entry.module,
        spokenConfirmation: entry.confirmation,
      };
    }
  }

  return null;
}

const CONFIRM_YES_TERMS = [
  'yes', 'yeah', 'yep', 'ok', 'okay', 'confirm', 'correct', 'right', 'sure', 'proceed', 'next',
  'haan', 'han', 'ha', 'hanji', 'sahi', 'theek', 'thik', 'aage',
  'हाँ', 'हां', 'हांजी', 'जी हाँ', 'सही', 'ठीक', 'ठीक है', 'आगे',
  'होय', 'बरोबर',
  'হ্যাঁ', 'ঠিক আছে', 'সঠিক',
  'હા', 'બરાબર', 'સાચું',
  'ஆமாம்', 'ஆம்', 'சரி', 'ஓகே',
  'అవును', 'సరే',
  'ಹೌದು', 'ಸರಿ',
  'അതെ', 'ശരി',
  'ਹਾਂ', 'ਹਾਂਜੀ', 'ਠੀਕ', 'ਸਹੀ',
  'ହଁ', 'ଠିକ୍', 'ଠିକ୍ ଅଛି',
];

const CONFIRM_NO_TERMS = [
  'no', 'nope', 'nah', 'wrong', 'change', 'edit', 'retry', 'again', 'repeat', 'cancel', 'incorrect',
  'nahi', 'nahin', 'na', 'galat', 'badlo', 'dobara',
  'नहीं', 'ना', 'गलत', 'बदलो', 'दोबारा', 'फिर से',
  'नाही', 'चूक',
  'না', 'ভুল', 'আবার',
  'ના', 'ખોટું', 'બદલો',
  'இல்லை', 'தவறு', 'மாற்று', 'மீண்டும்',
  'కాదు', 'తప్పు', 'మార్చు',
  'ಇಲ್ಲ', 'ತಪ್ಪು', 'ಬದಲಿಸಿ',
  'ഇല്ല', 'തെറ്റ്', 'മാറ്റുക',
  'ਨਹੀਂ', 'ਗਲਤ', 'ਬਦਲੋ',
  'ନାହିଁ', 'ଭୁଲ୍', 'ବଦଳାନ୍ତୁ',
];

export function detectVoiceConfirmation(rawText: string): 'confirm' | 'reject' | null {
  const text = rawText.trim().toLowerCase();
  if (!text) return null;

  const matchesTerm = (term: string) => {
    if (/^[a-z0-9\s-]+$/i.test(term)) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, 'i').test(text);
    }
    return text.includes(term);
  };

  if (CONFIRM_NO_TERMS.some(matchesTerm)) return 'reject';
  if (CONFIRM_YES_TERMS.some(matchesTerm)) return 'confirm';
  return null;
}
