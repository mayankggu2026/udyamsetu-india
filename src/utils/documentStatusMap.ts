import { resolveLanguageSupport } from '../data/languages';
import {
  CoreUiLanguageCode,
  EnterpriseProfile,
  LanguageCode,
  StatePolicyRecord,
} from '../types/msme';
import { buildLaymanEndToEndHandbook, DocFolderId } from './laymanEndToEndGuide';
import { generateDprProjections, calculatePolicyStack } from './calculations';

export type DocApprovalStatus = 'pending' | 'submitted' | 'approved';

export type DocIconKey =
  | 'aadhaar'
  | 'pan'
  | 'bankPassbook'
  | 'categoryCert'
  | 'placeProof'
  | 'electricityBill'
  | 'udyam'
  | 'shopAct'
  | 'fssai'
  | 'spcb'
  | 'gstin'
  | 'machineryQuote'
  | 'dprFile';

export interface VisualDocNode {
  id: DocIconKey;
  stage: DocFolderId;
  stageOrder: number;
  iconKey: DocIconKey;
  shortLabel: string;
  fullTitle: string;
  nextStepHint: string;
  whereToSubmit: string;
  feeHint: string;
  portalUrl?: string;
  linkedComplianceId?: string;
  autoApprovedByProfile?: boolean;
}

export interface DocStatusCounts {
  total: number;
  approved: number;
  submitted: number;
  pending: number;
  readinessPercent: number;
}

export interface DocStatusLocalizedCopy {
  mapTitle: string;
  mapSubtitle: string;
  tapTileHint: string;
  listenSummaryBtn: string;
  stopAudioBtn: string;
  allFilter: string;
  statuses: Record<DocApprovalStatus, string>;
  statusDescriptions: Record<DocApprovalStatus, string>;
  stageTitles: Record<DocFolderId, string>;
  wherePrefix: string;
  portalLabel: string;
  tapToChangeStatusLabel: string;
  listenDocLabel: string;
  emptyFilterMessage: string;
  showAllBtn: string;
  speechSummaryPrefix: string;
}

export const DOC_STATUS_STORAGE_KEY = 'udyamsetu_doc_status_map_v1';
export const LEGACY_DOCS_STORAGE_KEY = 'udyamsetu_simple_docs_v1';
export const DOC_STATUS_SYNC_EVENT = 'udyamsetu:doc-status-updated';

export const NEXT_DOC_STATUS: Record<DocApprovalStatus, DocApprovalStatus> = {
  pending: 'submitted',
  submitted: 'approved',
  approved: 'pending',
};

export const DOC_LINKED_COMPLIANCE_ID: Partial<Record<DocIconKey, string>> = {
  udyam: 'udyam',
  gstin: 'gstin',
  bankPassbook: 'npci-aadhaar',
  spcb: 'pollution-noc',
  fssai: 'sector-license',
  shopAct: 'sector-license',
  dprFile: 'cgtmse-cibil',
};

export const COMPLIANCE_TO_DOC_IDS: Record<string, DocIconKey[]> = {
  udyam: ['udyam'],
  gstin: ['gstin'],
  'npci-aadhaar': ['bankPassbook'],
  'pollution-noc': ['spcb'],
  'sector-license': ['fssai', 'shopAct'],
  'cgtmse-cibil': ['dprFile'],
};

const SHORT_LABELS_BY_LANG: Record<CoreUiLanguageCode, Record<DocIconKey, string>> = {
  en: {
    aadhaar: 'Aadhaar + Mobile OTP',
    pan: 'PAN + 4 Photos',
    bankPassbook: 'Bank Account & Cheque',
    categoryCert: 'Caste / Women / PwD Cert',
    placeProof: 'Rent NOC / Land Paper',
    electricityBill: 'Shop Electricity Bill',
    udyam: 'Free Udyam Certificate',
    shopAct: 'Shop / Panchayat License',
    fssai: 'FSSAI Food License',
    spcb: 'Pollution NOC (SPCB)',
    gstin: 'GST Number (GSTIN)',
    machineryQuote: 'Machine GST Quote',
    dprFile: '5-Yr Project Report (DPR)',
  },
  hi: {
    aadhaar: 'आधार + मोबाइल OTP',
    pan: 'पैन कार्ड + 4 फोटो',
    bankPassbook: 'बैंक पासबुक + चेक',
    categoryCert: 'जाति / महिला प्रमाण',
    placeProof: 'किराया NOC / जमीन कागज़',
    electricityBill: 'दुकान का बिजली बिल',
    udyam: 'मुफ़्त Udyam सर्टिफिकेट',
    shopAct: 'दुकान / पंचायत लाइसेंस',
    fssai: 'FSSAI फूड लाइसेंस',
    spcb: 'प्रदूषण बोर्ड NOC',
    gstin: 'GST नंबर (GSTIN)',
    machineryQuote: 'मशीन GST कोटेशन',
    dprFile: '5-साल प्रोजेक्ट रिपोर्ट',
  },
  bn: {
    aadhaar: 'আধার + মোবাইল OTP',
    pan: 'প্যান কার্ড + ৪ ছবি',
    bankPassbook: 'ব্যাংক খাতা ও চেক',
    categoryCert: 'জাতি / মহিলা শংসাপত্র',
    placeProof: 'ভাড়া NOC / জমির দলিল',
    electricityBill: 'দোকানের বিদ্যুৎ বিল',
    udyam: 'বিনামূল্যে উদ্যম শংসাপত্র',
    shopAct: 'ট্রেড / পঞ্চায়েত লাইসেন্স',
    fssai: 'FSSAI ফুড লাইসেন্স',
    spcb: 'দূষণ পর্ষদ NOC (SPCB)',
    gstin: 'GST নম্বর (GSTIN)',
    machineryQuote: 'মেশিন GST কোটেশন',
    dprFile: '৫-বছরের প্রকল্প রিপোর্ট',
  },
  mr: {
    aadhaar: 'आधार + मोबाईल OTP',
    pan: 'पॅन कार्ड + ४ फोटो',
    bankPassbook: 'बँक खाते व चेक',
    categoryCert: 'जात / महिला प्रमाणपत्र',
    placeProof: 'भाडे करार NOC / ७/१२',
    electricityBill: 'दुकानाचे वीज बिल',
    udyam: 'मोफत उद्यम प्रमाणपत्र',
    shopAct: 'शॉप अ‍ॅक्ट / ग्रामपंचायत',
    fssai: 'FSSAI अन्न परवाना',
    spcb: 'प्रदूषण मंडळ NOC (SPCB)',
    gstin: 'GST नंबर (GSTIN)',
    machineryQuote: 'मशीन GST कोटेशन',
    dprFile: '५-वर्षीय प्रकल्प अहवाल',
  },
  te: {
    aadhaar: 'ఆధార్ + మొబైల్ OTP',
    pan: 'పాన్ కార్డ్ + 4 ఫోటోలు',
    bankPassbook: 'బ్యాంక్ పాస్‌బుక్ & చెక్',
    categoryCert: 'కులం / మహిళా సర్టిఫికెట్',
    placeProof: 'అద్దె NOC / భూమి పత్రం',
    electricityBill: 'దుకాణం కరెంట్ బిల్లు',
    udyam: 'ఉచిత ఉద్యమ్ సర్టిఫికెట్',
    shopAct: 'షాప్ / పంచాయతీ లైసెన్స్',
    fssai: 'FSSAI ఫుడ్ లైసెన్స్',
    spcb: 'కాలుష్య బోర్డు NOC',
    gstin: 'GST నంబర్ (GSTIN)',
    machineryQuote: 'మెషీన్ GST కొటేషన్',
    dprFile: '5-సం. ప్రాజెక్ట్ రిపోర్ట్',
  },
  ta: {
    aadhaar: 'ஆதார் + மொபைல் OTP',
    pan: 'பான் கார்டு + 4 புகைப்படம்',
    bankPassbook: 'வங்கி கணக்கு & காசோலை',
    categoryCert: 'சாதி / மகளிர் சான்றிதழ்',
    placeProof: 'வாடகை NOC / நிலப் பத்திரம்',
    electricityBill: 'கடை மின் கட்டண பில்',
    udyam: 'இலவச உதயம் சான்றிதழ்',
    shopAct: 'கடை / பஞ்சாயத்து உரிமம்',
    fssai: 'FSSAI உணவு உரிமம்',
    spcb: 'மாசு கட்டுப்பாடு NOC',
    gstin: 'GST எண் (GSTIN)',
    machineryQuote: 'இயந்திர GST விலைப்பட்டியல்',
    dprFile: '5-ஆண்டு திட்ட அறிக்கை',
  },
  gu: {
    aadhaar: 'આધાર + મોબાઇલ OTP',
    pan: 'પાન કાર્ડ + ૪ ફોટા',
    bankPassbook: 'બેંક ખાતું અને ચેક',
    categoryCert: 'જાતિ / મહિલા પ્રમાણપત્ર',
    placeProof: 'ભાડા NOC / જમીન દસ્તાવેજ',
    electricityBill: 'દુકાનનું વીજળી બિલ',
    udyam: 'મફત ઉદ્યમ પ્રમાણપત્ર',
    shopAct: 'ગુમાસ્તા / પંચાયત પરવાનો',
    fssai: 'FSSAI ફૂડ લાઇસન્સ',
    spcb: 'પ્રદૂષણ બોર્ડ NOC',
    gstin: 'GST નંબર (GSTIN)',
    machineryQuote: 'મશીન GST ક્વોટેશન',
    dprFile: '૫-વર્ષનો પ્રોજેક્ટ રિપોર્ટ',
  },
  kn: {
    aadhaar: 'ಆಧಾರ್ + ಮೊಬೈಲ್ OTP',
    pan: 'ಪ್ಯಾನ್ ಕಾರ್ಡ್ + 4 ಫೋಟೋ',
    bankPassbook: 'ಬ್ಯಾಂಕ್ ಖಾತೆ ಮತ್ತು ಚೆಕ್',
    categoryCert: 'ಜಾತಿ / ಮಹಿಳಾ ಪ್ರಮಾಣಪತ್ರ',
    placeProof: 'ಬಾಡಿಗೆ NOC / ಜಮೀನು ಪತ್ರ',
    electricityBill: 'ಅಂಗಡಿ ವಿದ್ಯುತ್ ಬಿಲ್',
    udyam: 'ಉಚಿತ ಉದ್ಯಮ್ ಪ್ರಮಾಣಪತ್ರ',
    shopAct: 'ಅಂಗಡಿ / ಪಂಚಾಯತ್ ಪರವಾನಗಿ',
    fssai: 'FSSAI ಆಹಾರ ಪರವಾನಗಿ',
    spcb: 'ಮಾಲಿನ್ಯ ಮಂಡಳಿ NOC',
    gstin: 'GST ಸಂಖ್ಯೆ (GSTIN)',
    machineryQuote: 'ಯಂತ್ರ GST ಕೊಟೇಶನ್',
    dprFile: '5-ವರ್ಷದ ಯೋಜನಾ ವರದಿ',
  },
  ml: {
    aadhaar: 'ആധാർ + മൊബൈൽ OTP',
    pan: 'പാൻ കാർഡ് + 4 ഫോട്ടോ',
    bankPassbook: 'ബാങ്ക് പാസ്ബുക്ക് & ചെക്ക്',
    categoryCert: 'ജാതി / വനിതാ സർട്ടിഫിക്കറ്റ്',
    placeProof: 'വാടക NOC / ഭൂമി രേഖ',
    electricityBill: 'കടയിലെ കറന്റ് ബിൽ',
    udyam: 'സൗജന്യ ഉദ്യം സർട്ടിഫിക്കറ്റ്',
    shopAct: 'ഷോപ്പ് / പഞ്ചായത്ത് ലൈസൻസ്',
    fssai: 'FSSAI ഭക്ഷ്യ ലൈസൻസ്',
    spcb: 'മലിനീകരണ ബോർഡ് NOC',
    gstin: 'GST നമ്പർ (GSTIN)',
    machineryQuote: 'മെഷീൻ GST ക്വട്ടേഷൻ',
    dprFile: '5-വർഷ പ്രോജക്ട് റിപ്പോർട്ട്',
  },
  pa: {
    aadhaar: 'ਆਧਾਰ + ਮੋਬਾਈਲ OTP',
    pan: 'ਪੈਨ ਕਾਰਡ + 4 ਫੋਟੋਆਂ',
    bankPassbook: 'ਬੈਂਕ ਖਾਤਾ ਤੇ ਚੈੱਕ',
    categoryCert: 'ਜਾਤੀ / ਮਹਿਲਾ ਸਰਟੀਫਿਕੇਟ',
    placeProof: 'ਕਿਰਾਇਆ NOC / ਜ਼ਮੀਨ ਕਾਗਜ਼',
    electricityBill: 'ਦੁਕਾਨ ਦਾ ਬਿਜਲੀ ਬਿੱਲ',
    udyam: 'ਮੁਫ਼ਤ ਉਦਯਮ ਸਰਟੀਫਿਕੇਟ',
    shopAct: 'ਦੁਕਾਨ / ਪੰਚਾਇਤ ਲਾਈਸੈਂਸ',
    fssai: 'FSSAI ਫੂਡ ਲਾਈਸੈਂਸ',
    spcb: 'ਪ੍ਰਦੂਸ਼ਣ ਬੋਰਡ NOC',
    gstin: 'GST ਨੰਬਰ (GSTIN)',
    machineryQuote: 'ਮਸ਼ੀਨ GST ਕੋਟੇਸ਼ਨ',
    dprFile: '5-ਸਾਲਾ ਪ੍ਰੋਜੈਕਟ ਰਿਪੋਰਟ',
  },
  or: {
    aadhaar: 'ଆଧାର + ମୋବାଇଲ୍ OTP',
    pan: 'ପ୍ୟାନ୍ କାର୍ଡ + ୪ ଫଟୋ',
    bankPassbook: 'ବ୍ୟାଙ୍କ ଖାତା ଓ ଚେକ୍',
    categoryCert: 'ଜାତି / ମହିଳା ପ୍ରମାଣପତ୍ର',
    placeProof: 'ଭଡ଼ା NOC / ଜମି କାଗଜ',
    electricityBill: 'ଦୋକାନ ବିଜୁଳି ବିଲ୍',
    udyam: 'ମାଗଣା ଉଦ୍ୟମ ସାର୍ଟିଫିକେଟ୍',
    shopAct: 'ଦୋକାନ / ପଞ୍ଚାୟତ ଲାଇସେନ୍ସ',
    fssai: 'FSSAI ଖାଦ୍ୟ ଲାଇସେନ୍ସ',
    spcb: 'ପ୍ରଦୂଷଣ ବୋର୍ଡ NOC',
    gstin: 'GST ନମ୍ବର (GSTIN)',
    machineryQuote: 'ମେସିନ୍ GST କୋଟେସନ୍',
    dprFile: '୫-ବର୍ଷ ପ୍ରକଳ୍ପ ରିପୋର୍ଟ',
  },
};

const DOC_PORTAL_URLS: Partial<Record<DocIconKey, string>> = {
  aadhaar: 'https://myaadhaar.uidai.gov.in/',
  udyam: 'https://udyamregistration.gov.in/',
  fssai: 'https://foscos.fssai.gov.in/',
  gstin: 'https://www.gst.gov.in/',
  dprFile: 'https://www.jansamarth.in/',
};

const STAGE_ORDER: Record<DocFolderId, number> = {
  kyc: 1,
  place: 2,
  license: 3,
  loan: 4,
};

const DOC_STATUS_COPY_BY_LANG: Record<CoreUiLanguageCode, DocStatusLocalizedCopy> = {
  en: {
    mapTitle: 'Visual Document Status Map',
    mapSubtitle: 'Color-coded approval roadmap tailored for your business and state.',
    tapTileHint: 'Tap any document status button to switch: Amber (Pending) -> Blue (Submitted) -> Green (Approved).',
    listenSummaryBtn: 'Listen Status Summary',
    stopAudioBtn: 'Stop Audio',
    allFilter: 'All Papers',
    statuses: { pending: 'Pending', submitted: 'Submitted', approved: 'Approved' },
    statusDescriptions: {
      pending: 'Action needed next',
      submitted: 'Filed — awaiting approval',
      approved: 'Ready in file folder',
    },
    stageTitles: {
      kyc: '1. Personal ID & Bank',
      place: '2. Shop / Land / Shed',
      license: '3. Licenses & State NOCs',
      loan: '4. Loan & Subsidy File',
    },
    wherePrefix: 'Submit / Get at:',
    portalLabel: 'Govt Portal',
    tapToChangeStatusLabel: 'Tap to change status',
    listenDocLabel: 'Listen details',
    emptyFilterMessage: 'No documents match this filter yet.',
    showAllBtn: 'Show All Documents',
    speechSummaryPrefix: 'Your visual document status for',
  },
  hi: {
    mapTitle: 'कागज़ात स्टेटस मैप (रंग और आइकन से देखें)',
    mapSubtitle: 'आपके व्यवसाय और राज्य के हिसाब से हर कागज़ की स्थिति एक नज़र में।',
    tapTileHint: 'बटन दबाकर स्थिति बदलें: पीला (बाकी है) -> नीला (जमा हो गया) -> हरा (मंज़ूर व तैयार)।',
    listenSummaryBtn: 'पूरा स्टेटस सुनें',
    stopAudioBtn: 'आवाज़ रोकें',
    allFilter: 'सभी कागज़',
    statuses: { pending: 'बाकी है', submitted: 'जमा किया गया', approved: 'मंज़ूर / तैयार' },
    statusDescriptions: {
      pending: 'अभी बनवाना/जमा करना बाकी',
      submitted: 'ऑफिस/पोर्टल पर जमा, मंज़ूरी बाकी',
      approved: 'सर्टिफिकेट मिल गया, फाइल में तैयार',
    },
    stageTitles: {
      kyc: '1. पहचान व बैंक खाता',
      place: '2. दुकान / ज़मीन / शेड',
      license: '3. लाइसेंस व सरकारी NOC',
      loan: '4. लोन व सब्सिडी फाइल',
    },
    wherePrefix: 'कहाँ जमा/प्राप्त करें:',
    portalLabel: 'सरकारी पोर्टल',
    tapToChangeStatusLabel: 'स्टेटस बदलने के लिए दबाएं',
    listenDocLabel: 'जानकारी सुनें',
    emptyFilterMessage: 'इस श्रेणी में अभी कोई कागज़ नहीं है।',
    showAllBtn: 'सभी कागज़ दिखाएं',
    speechSummaryPrefix: 'आपकी फाइल का स्टेटस:',
  },
  bn: {
    mapTitle: 'ডকুমেন্ট স্ট্যাটাস ম্যাপ',
    mapSubtitle: 'আপনার ব্যবসা এবং রাজ্যের জন্য রঙ ও আইকন-ভিত্তিক নথির অবস্থান।',
    tapTileHint: 'স্ট্যাটাস বদলাতে বোতাম চাপুন: হলুদ (বাকি) -> নীল (জমা) -> সবুজ (অনুমোদিত ও প্রস্তুত)।',
    listenSummaryBtn: 'স্ট্যাটাস শুনুন',
    stopAudioBtn: 'অডিও থামান',
    allFilter: 'সব কাগজ',
    statuses: { pending: 'বাকি আছে', submitted: 'জমা দেওয়া হয়েছে', approved: 'অনুমোদিত' },
    statusDescriptions: {
      pending: 'এখনো সংগ্রহ/জমা বাকি',
      submitted: 'অফিস/পোর্টালে জমা, অনুমোদনের অপেক্ষায়',
      approved: 'সার্টিফিকেট প্রাপ্ত ও ফাইলে প্রস্তুত',
    },
    stageTitles: {
      kyc: '১. পরিচয়পত্র ও ব্যাংক খাতা',
      place: '২. দোকান / জমি / শেড',
      license: '৩. লাইসেন্স ও সরকারি NOC',
      loan: '৪. ঋণ ও ভর্তুকি ফাইল',
    },
    wherePrefix: 'কোথায় জমা/পাবেন:',
    portalLabel: 'সরকারি পোর্টাল',
    tapToChangeStatusLabel: 'স্ট্যাটাস বদলাতে চাপুন',
    listenDocLabel: 'বিস্তারিত শুনুন',
    emptyFilterMessage: 'এই বিভাগে এখনো কোনো কাগজ নেই।',
    showAllBtn: 'সব কাগজ দেখান',
    speechSummaryPrefix: 'আপনার ফাইলের ডকুমেন্ট স্ট্যাটাস:',
  },
  mr: {
    mapTitle: 'कागदपत्र स्थिती नकाशा',
    mapSubtitle: 'तुमच्या व्यवसाय व राज्यानुसार प्रत्येक कागदपत्राची रंगीत स्थिती.',
    tapTileHint: 'स्थिती बदलण्यासाठी बटण दाबा: पिवळा (प्रलंबित) -> निळा (सादर) -> हिरवा (मंजूर).',
    listenSummaryBtn: 'स्थिती ऐका',
    stopAudioBtn: 'आवाज थांबवा',
    allFilter: 'सर्व कागदपत्रे',
    statuses: { pending: 'प्रलंबित', submitted: 'सादर केले', approved: 'मंजूर' },
    statusDescriptions: {
      pending: 'पुढील कार्यवाही बाकी',
      submitted: 'कार्यालय/पोर्टलवर सादर — मंजुरी प्रतीक्षेत',
      approved: 'प्रमाणपत्र प्राप्त व फाइलमध्ये तयार',
    },
    stageTitles: {
      kyc: '१. वैयक्तिक ओळख व बँक',
      place: '२. दुकान / जमीन / शेड',
      license: '३. परवाने व राज्य NOC',
      loan: '४. कर्ज व अनुदान फाइल',
    },
    wherePrefix: 'कोठे सादर/मिळवावे:',
    portalLabel: 'सरकारी पोर्टल',
    tapToChangeStatusLabel: 'स्थिती बदलण्यासाठी दाबा',
    listenDocLabel: 'माहिती ऐका',
    emptyFilterMessage: 'या विभागात सध्या कोणतेही कागदपत्र नाही.',
    showAllBtn: 'सर्व कागदपत्रे दाखवा',
    speechSummaryPrefix: 'तुमच्या व्यवसायाची कागदपत्र स्थिती:',
  },
  te: {
    mapTitle: 'డాక్యుమెంట్ స్టేటస్ మ్యాప్',
    mapSubtitle: 'మీ వ్యాపారం మరియు రాష్ట్రం ప్రకారం ప్రతి పత్రం స్థితి రంగుల రూపంలో.',
    tapTileHint: 'స్థితిని మార్చడానికి నొక్కండి: పసుపు (పెండింగ్) -> నీలం (సమర్పించింది) -> ఆకుపచ్చ (ఆమోదం).',
    listenSummaryBtn: 'స్టేటస్ వినండి',
    stopAudioBtn: 'ఆడియో ఆపండి',
    allFilter: 'అన్ని పత్రాలు',
    statuses: { pending: 'పెండింగ్', submitted: 'సమర్పించబడింది', approved: 'ఆమోదించబడింది' },
    statusDescriptions: {
      pending: 'తదుపరి చర్య అవసరం',
      submitted: 'దరఖాస్తు చేయబడింది — ఆమోదం కోసం వేచి ఉంది',
      approved: 'ఫైల్‌లో సిద్ధంగా ఉంది',
    },
    stageTitles: {
      kyc: '1. వ్యక్తిగత ID & బ్యాంక్',
      place: '2. దుకాణం / భూమి / షెడ్',
      license: '3. లైసెన్స్‌లు & రాష్ట్ర NOCలు',
      loan: '4. లోన్ & సబ్సిడీ ఫైల్',
    },
    wherePrefix: 'ఎక్కడ సమర్పించాలి:',
    portalLabel: 'ప్రభుత్వ పోర్టల్',
    tapToChangeStatusLabel: 'స్థితి మార్చడానికి నొక్కండి',
    listenDocLabel: 'వివరాలు వినండి',
    emptyFilterMessage: 'ఈ ఫిల్టర్‌లో పత్రాలు లేవు.',
    showAllBtn: 'అన్ని పత్రాలు చూపించు',
    speechSummaryPrefix: 'మీ వ్యాపార పత్రాల స్థితి:',
  },
  ta: {
    mapTitle: 'ஆவண நிலை வரைபடம்',
    mapSubtitle: 'உங்கள் தொழில் மற்றும் மாநிலத்திற்கான ஆவணங்களின் வண்ண நிலை வரைபடம்.',
    tapTileHint: 'நிலையை மாற்ற தட்டவும்: மஞ்சள் (நிலுவை) -> நீலம் (சமர்ப்பிக்கப்பட்டது) -> பச்சை (அங்கீகாரம்).',
    listenSummaryBtn: 'நிலையைக் கேளுங்கள்',
    stopAudioBtn: 'ஒலியை நிறுத்து',
    allFilter: 'அனைத்தும்',
    statuses: { pending: 'நிலுவையில்', submitted: 'சமர்ப்பிக்கப்பட்டது', approved: 'அங்கீகரிக்கப்பட்டது' },
    statusDescriptions: {
      pending: 'அடுத்த நடவடிக்கை தேவை',
      submitted: 'சமர்ப்பிக்கப்பட்டது — ஒப்புதல் நிலுவையில்',
      approved: 'கோப்பில் தயாராக உள்ளது',
    },
    stageTitles: {
      kyc: '1. தனிநபர் அடையாளம் & வங்கி',
      place: '2. கடை / நிலம் / கொட்டகை',
      license: '3. உரிமங்கள் & மாநில NOC',
      loan: '4. கடன் & மானியக் கோப்பு',
    },
    wherePrefix: 'எங்கு சமர்ப்பிக்க / பெற:',
    portalLabel: 'அரசு போர்டல்',
    tapToChangeStatusLabel: 'நிலையை மாற்ற தட்டவும்',
    listenDocLabel: 'விவரம் கேட்க',
    emptyFilterMessage: 'இந்தப் பிரிவில் ஆவணங்கள் இல்லை.',
    showAllBtn: 'அனைத்து ஆவணங்களையும் காட்டு',
    speechSummaryPrefix: 'உங்கள் ஆவண நிலை சுருக்கம்:',
  },
  gu: {
    mapTitle: 'દસ્તાવેજ સ્ટેટસ મેપ',
    mapSubtitle: 'તમારા વ્યવસાય અને રાજ્ય મુજબ દરેક દસ્તાવેજની રંગીન સ્થિતિ.',
    tapTileHint: 'સ્થિતિ બદલવા બટન દબાવો: પીળો (બાકી) -> વાદળી (જમા) -> લીલો (મંજૂર).',
    listenSummaryBtn: 'સ્ટેટસ સાંભળો',
    stopAudioBtn: 'અવાજ બંધ કરો',
    allFilter: 'બધા કાગળો',
    statuses: { pending: 'બાકી છે', submitted: 'જમા કરાવ્યું', approved: 'મંજૂર' },
    statusDescriptions: {
      pending: 'આગળની કાર્યવાહી બાકી',
      submitted: 'અરજી જમા — મંજૂરીની રાહ',
      approved: 'ફાઇલમાં તૈયાર',
    },
    stageTitles: {
      kyc: '૧. ઓળખ અને બેંક ખાતું',
      place: '૨. દુકાન / જમીન / શેડ',
      license: '૩. લાઇસન્સ અને રાજ્ય NOC',
      loan: '૪. લોન અને સબસિડી ફાઇલ',
    },
    wherePrefix: 'ક્યાં જમા/મેળવવું:',
    portalLabel: 'સરકારી પોર્ટલ',
    tapToChangeStatusLabel: 'સ્થિતિ બદલવા ટેપ કરો',
    listenDocLabel: 'વિગત સાંભળો',
    emptyFilterMessage: 'આ ફિલ્ટરમાં કોઈ દસ્તાવેજ નથી.',
    showAllBtn: 'બધા દસ્તાવેજો બતાવો',
    speechSummaryPrefix: 'તમારા દસ્તાવેજોનું સ્ટેટસ:',
  },
  kn: {
    mapTitle: 'ದಾಖಲೆ ಸ್ಥಿತಿ ನಕ್ಷೆ',
    mapSubtitle: 'ನಿಮ್ಮ ಉದ್ಯಮ ಮತ್ತು ರಾಜ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ಪ್ರತಿ ದಾಖಲೆಯ ಬಣ್ಣದ ಸ್ಥಿತಿ.',
    tapTileHint: 'ಸ್ಥಿತಿ ಬದಲಾಯಿಸಲು ಒತ್ತಿ: ಹಳದಿ (ಬಾಕಿ) -> ನೀಲಿ (ಸಲ್ಲಿಸಲಾಗಿದೆ) -> ಹಸಿರು (ಅನುಮೋದಿತ).',
    listenSummaryBtn: 'ಸ್ಥಿತಿ ಕೇಳಿ',
    stopAudioBtn: 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ',
    allFilter: 'ಎಲ್ಲಾ ದಾಖಲೆಗಳು',
    statuses: { pending: 'ಬಾಕಿ ಇದೆ', submitted: 'ಸಲ್ಲಿಸಲಾಗಿದೆ', approved: 'ಅನುಮೋದಿತ' },
    statusDescriptions: {
      pending: 'ಮುಂದಿನ ಕ್ರಮ ಬಾಕಿ ಇದೆ',
      submitted: 'ಸಲ್ಲಿಸಲಾಗಿದೆ — ಅನುಮೋದನೆಗೆ ಕಾಯುತ್ತಿದೆ',
      approved: 'ಫೈಲ್‌ನಲ್ಲಿ ಸಿದ್ಧವಾಗಿದೆ',
    },
    stageTitles: {
      kyc: '1. ವೈಯಕ್ತಿಕ ಗುರುತು & ಬ್ಯಾಂಕ್',
      place: '2. ಅಂಗಡಿ / ಜಮೀನು / ಶೆಡ್',
      license: '3. ಪರವಾನಗಿ & ರಾಜ್ಯ NOC',
      loan: '4. ಸಾಲ & ಸಬ್ಸಿಡಿ ಫೈಲ್',
    },
    wherePrefix: 'ಎಲ್ಲಿ ಸಲ್ಲಿಸಬೇಕು / ಪಡೆಯಬೇಕು:',
    portalLabel: 'ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್',
    tapToChangeStatusLabel: 'ಸ್ಥಿತಿ ಬದಲಾಯಿಸಲು ಒತ್ತಿ',
    listenDocLabel: 'ವಿವರ ಕೇಳಿ',
    emptyFilterMessage: 'ಈ ಫಿಲ್ಟರ್‌ನಲ್ಲಿ ಯಾವುದೇ ದಾಖಲೆ ಇಲ್ಲ.',
    showAllBtn: 'ಎಲ್ಲಾ ದಾಖಲೆಗಳನ್ನು ತೋರಿಸಿ',
    speechSummaryPrefix: 'ನಿಮ್ಮ ದಾಖಲೆಗಳ ಸ್ಥಿತಿ ಸಾರಾಂಶ:',
  },
  ml: {
    mapTitle: 'രേഖകളുടെ സ്റ്റാറ്റസ് മാപ്പ്',
    mapSubtitle: 'നിങ്ങളുടെ സംരംഭത്തിനും സംസ്ഥാനത്തിനും അനുസരിച്ചുള്ള രേഖകളുടെ നിലവിലെ അവസ്ഥ.',
    tapTileHint: 'മാറ്റാൻ ടാപ്പ് ചെയ്യുക: മഞ്ഞ (ബാക്കി) -> നീല (സമർപ്പിച്ചു) -> പച്ച (അംഗീകരിച്ചു).',
    listenSummaryBtn: 'സ്റ്റാറ്റസ് കേൾക്കുക',
    stopAudioBtn: 'ശബ്ദം നിർത്തുക',
    allFilter: 'എല്ലാ രേഖകളും',
    statuses: { pending: 'ബാക്കിയുണ്ട്', submitted: 'സമർപ്പിച്ചു', approved: 'അംഗീകരിച്ചു' },
    statusDescriptions: {
      pending: 'അടുത്ത നടപടി ആവശ്യമാണ്',
      submitted: 'സമർപ്പിച്ചു — അംഗീകാരത്തിനായി കാത്തിരിക്കുന്നു',
      approved: 'ഫയലിൽ തയ്യാറാണ്',
    },
    stageTitles: {
      kyc: '1. വ്യക്തിഗത രേഖയും ബാങ്കും',
      place: '2. കട / ഭൂമി / ഷെഡ്',
      license: '3. ലൈസൻസുകളും സംസ്ഥാന NOC-യും',
      loan: '4. വായ്പയും സബ്സിഡി ഫയലും',
    },
    wherePrefix: 'എവിടെ നൽകണം / ലഭിക്കും:',
    portalLabel: 'സർക്കാർ പോർട്ടൽ',
    tapToChangeStatusLabel: 'സ്റ്റാറ്റസ് മാറ്റാൻ ടാപ്പ് ചെയ്യുക',
    listenDocLabel: 'വിവരം കേൾക്കുക',
    emptyFilterMessage: 'ഈ ഫിൽട്ടറിൽ രേഖകളൊന്നുമില്ല.',
    showAllBtn: 'എല്ലാ രേഖകളും കാണിക്കുക',
    speechSummaryPrefix: 'നിങ്ങളുടെ രേഖകളുടെ നിലവിലെ സ്റ്റാറ്റസ്:',
  },
  pa: {
    mapTitle: 'ਦਸਤਾਵੇਜ਼ ਸਟੇਟਸ ਮੈਪ',
    mapSubtitle: 'ਤੁਹਾਡੇ ਕਾਰੋਬਾਰ ਅਤੇ ਰਾਜ ਦੇ ਅਨੁਸਾਰ ਹਰ ਕਾਗਜ਼ ਦੀ ਰੰਗ-ਅਧਾਰਤ ਸਥਿਤੀ।',
    tapTileHint: 'ਸਥਿਤੀ ਬਦਲਣ ਲਈ ਦਬਾਓ: ਪੀਲਾ (ਬਾਕੀ) -> ਨੀਲਾ (ਜਮ੍ਹਾਂ) -> ਹਰਾ (ਮਨਜ਼ੂਰ)।',
    listenSummaryBtn: 'ਸਟੇਟਸ ਸੁਣੋ',
    stopAudioBtn: 'ਆਵਾਜ਼ ਬੰਦ ਕਰੋ',
    allFilter: 'ਸਾਰੇ ਕਾਗਜ਼',
    statuses: { pending: 'ਬਾਕੀ ਹੈ', submitted: 'ਜਮ੍ਹਾਂ ਹੋਇਆ', approved: 'ਮਨਜ਼ੂਰ' },
    statusDescriptions: {
      pending: 'ਅਗਲੀ ਕਾਰਵਾਈ ਬਾਕੀ ਹੈ',
      submitted: 'ਜਮ੍ਹਾਂ ਕਰਵਾਇਆ — ਮਨਜ਼ੂਰੀ ਦੀ ਉਡੀਕ',
      approved: 'ਫਾਈਲ ਵਿੱਚ ਤਿਆਰ ਹੈ',
    },
    stageTitles: {
      kyc: '1. ਨਿੱਜੀ ਪਛਾਣ ਤੇ ਬੈਂਕ',
      place: '2. ਦੁਕਾਨ / ਜ਼ਮੀਨ / ਸ਼ੈੱਡ',
      license: '3. ਲਾਈਸੈਂਸ ਤੇ ਰਾਜ NOC',
      loan: '4. ਕਰਜ਼ਾ ਤੇ ਸਬਸਿਡੀ ਫਾਈਲ',
    },
    wherePrefix: 'ਕਿੱਥੇ ਜਮ੍ਹਾਂ/ਪ੍ਰਾਪਤ ਕਰੋ:',
    portalLabel: 'ਸਰਕਾਰੀ ਪੋਰਟਲ',
    tapToChangeStatusLabel: 'ਸਟੇਟਸ ਬਦਲਣ ਲਈ ਦਬਾਓ',
    listenDocLabel: 'ਵੇਰਵਾ ਸੁਣੋ',
    emptyFilterMessage: 'ਇਸ ਸ਼੍ਰੇਣੀ ਵਿੱਚ ਕੋਈ ਕਾਗਜ਼ ਨਹੀਂ ਹੈ।',
    showAllBtn: 'ਸਾਰੇ ਕਾਗਜ਼ ਦਿਖਾਓ',
    speechSummaryPrefix: 'ਤੁਹਾਡੇ ਦਸਤਾਵੇਜ਼ਾਂ ਦਾ ਸਟੇਟਸ:',
  },
  or: {
    mapTitle: 'ଡକୁମେଣ୍ଟ ଷ୍ଟାଟସ୍ ମ୍ୟାପ୍',
    mapSubtitle: 'ଆପଣଙ୍କ ବ୍ୟବସାୟ ଓ ରାଜ୍ୟ ଅନୁସାରେ ପ୍ରତିଟି କାଗଜର ରଙ୍ଗ-ଆଧାରିତ ସ୍ଥିତି।',
    tapTileHint: 'ସ୍ଥିତି ବଦଳାଇବାକୁ ଦବାନ୍ତୁ: ହଳଦିଆ (ବାକି) -> ନୀଳ (ଦାଖଲ) -> ସବୁଜ (ଅନୁମୋଦିତ)।',
    listenSummaryBtn: 'ଷ୍ଟାଟସ୍ ଶୁଣନ୍ତୁ',
    stopAudioBtn: 'ଅଡିଓ ବନ୍ଦ କରନ୍ତୁ',
    allFilter: 'ସମସ୍ତ କାଗଜ',
    statuses: { pending: 'ବାକି ଅଛି', submitted: 'ଦାଖଲ ହୋଇଛି', approved: 'ଅନୁମୋଦିତ' },
    statusDescriptions: {
      pending: 'ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ ବାକି ଅଛି',
      submitted: 'ଦାଖଲ ହୋଇଛି — ଅନୁମୋଦନ ଅପେକ୍ଷାରେ',
      approved: 'ଫାଇଲ୍‌ରେ ପ୍ରସ୍ତୁତ ଅଛି',
    },
    stageTitles: {
      kyc: '୧. ପରିଚୟପତ୍ର ଓ ବ୍ୟାଙ୍କ',
      place: '୨. ଦୋକାନ / ଜମି / ସେଡ୍',
      license: '୩. ଲାଇସେନ୍ସ ଓ ରାଜ୍ୟ NOC',
      loan: '୪. ଋଣ ଓ ସବସିଡି ଫାଇଲ୍',
    },
    wherePrefix: 'କେଉଁଠି ଦାଖଲ/ମିଳିବ:',
    portalLabel: 'ସରକାରୀ ପୋର୍ଟାଲ୍',
    tapToChangeStatusLabel: 'ସ୍ଥିତି ବଦଳାଇବାକୁ ଦବାନ୍ତୁ',
    listenDocLabel: 'ବିବରଣୀ ଶୁଣନ୍ତୁ',
    emptyFilterMessage: 'ଏହି ବିଭାଗରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କାଗଜ ନାହିଁ।',
    showAllBtn: 'ସମସ୍ତ କାଗଜ ଦେଖାନ୍ତୁ',
    speechSummaryPrefix: 'ଆପଣଙ୍କ ଫାଇଲ୍‌ର କାଗଜପତ୍ର ସ୍ଥିତି:',
  },
};

export function getDocStatusLocalizedCopy(language: LanguageCode): DocStatusLocalizedCopy {
  const { effective } = resolveLanguageSupport(language);
  const code = (effective.code in DOC_STATUS_COPY_BY_LANG ? effective.code : 'en') as CoreUiLanguageCode;
  return DOC_STATUS_COPY_BY_LANG[code];
}

export function buildVisualDocumentStatusNodes(params: {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language: LanguageCode;
}): VisualDocNode[] {
  const { profile, statePolicy, language } = params;
  const { effective } = resolveLanguageSupport(language);
  const code = (effective.code in SHORT_LABELS_BY_LANG ? effective.code : 'en') as CoreUiLanguageCode;
  const shortMap = SHORT_LABELS_BY_LANG[code];

  const stacking = calculatePolicyStack(profile, statePolicy);
  const dpr = generateDprProjections(profile, stacking, statePolicy);
  const handbook = buildLaymanEndToEndHandbook({
    profile,
    statePolicy,
    stacking,
    dpr,
    language,
  });

  const hasUdyam = Boolean(profile.existingUdyamNumber?.trim());
  const hasGstin = Boolean(profile.existingGstin?.trim());

  return handbook.documentsBag.map((item) => {
    const id = item.id as DocIconKey;
    const stateLocalizedSubmit =
      id === 'spcb' || id === 'udyam'
        ? `${item.whereToGet} (${statePolicy.name})`
        : item.whereToGet;

    return {
      id,
      stage: item.folder,
      stageOrder: STAGE_ORDER[item.folder] ?? 4,
      iconKey: id,
      shortLabel: shortMap[id] ?? item.title,
      fullTitle: item.title,
      nextStepHint: item.whyNeeded,
      whereToSubmit: stateLocalizedSubmit,
      feeHint: item.feeHint,
      portalUrl: DOC_PORTAL_URLS[id] ?? (id === 'dprFile' ? statePolicy.nodalPortal : undefined),
      linkedComplianceId: DOC_LINKED_COMPLIANCE_ID[id],
      autoApprovedByProfile: (id === 'udyam' && hasUdyam) || (id === 'gstin' && hasGstin),
    };
  });
}

export function deriveInitialDocStatusMap(
  profile: EnterpriseProfile,
  savedMap: Record<string, DocApprovalStatus> = {},
  legacyCheckedMap: Record<string, boolean> = {}
): Record<string, DocApprovalStatus> {
  const next: Record<string, DocApprovalStatus> = { ...savedMap };

  // Migrate any legacy simple-mode checked flags into approved
  for (const [docId, isDone] of Object.entries(legacyCheckedMap)) {
    if (isDone && !next[docId]) {
      next[docId] = 'approved';
    }
  }

  if (profile.existingUdyamNumber?.trim()) {
    next.udyam = 'approved';
  }
  if (profile.existingGstin?.trim()) {
    next.gstin = 'approved';
  }

  return next;
}

export function getEffectiveNodeStatus(
  node: VisualDocNode,
  statusMap: Record<string, DocApprovalStatus>
): DocApprovalStatus {
  const stored = statusMap[node.id];
  if (stored === 'approved' || stored === 'submitted' || stored === 'pending') {
    return stored;
  }
  return node.autoApprovedByProfile ? 'approved' : 'pending';
}

export function summarizeDocStatusCounts(
  nodes: VisualDocNode[],
  statusMap: Record<string, DocApprovalStatus>
): DocStatusCounts {
  let approved = 0;
  let submitted = 0;
  let pending = 0;

  for (const node of nodes) {
    const st = getEffectiveNodeStatus(node, statusMap);
    if (st === 'approved') approved += 1;
    else if (st === 'submitted') submitted += 1;
    else pending += 1;
  }

  const total = nodes.length;
  // Approved counts full 100% weight, submitted counts 50% progress toward readiness
  const weighted = approved + submitted * 0.5;
  const readinessPercent = total > 0 ? Math.round((weighted / total) * 100) : 0;

  return {
    total,
    approved,
    submitted,
    pending,
    readinessPercent,
  };
}

export function buildDocStatusSpeechSummary(params: {
  nodes: VisualDocNode[];
  statusMap: Record<string, DocApprovalStatus>;
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language: LanguageCode;
}): string {
  const { nodes, statusMap, profile, statePolicy, language } = params;
  const copy = getDocStatusLocalizedCopy(language);
  const { effective } = resolveLanguageSupport(language);
  const counts = summarizeDocStatusCounts(nodes, statusMap);

  const pendingNodes = nodes.filter((n) => getEffectiveNodeStatus(n, statusMap) === 'pending');
  const submittedNodes = nodes.filter((n) => getEffectiveNodeStatus(n, statusMap) === 'submitted');
  const pendingNames = pendingNodes.slice(0, 4).map((n) => n.shortLabel).join(', ');
  const submittedNames = submittedNodes.map((n) => n.shortLabel).join(', ');

  switch (effective.code) {
    case 'hi':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}। कुल ${counts.total} में से ${counts.approved} मंज़ूर, ${counts.submitted} जमा, और ${counts.pending} अभी बाकी हैं। ${
        submittedNodes.length ? `जमा किए गए कागज़: ${submittedNames}। ` : ''
      }${pendingNodes.length ? `बाकी कागज़ात: ${pendingNames}।` : 'सभी ज़रूरी कागज़ात बन चुके हैं या जमा हैं।'}`.trim();
    case 'bn':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}। মোট ${counts.total}টি নথির মধ্যে ${counts.approved}টি অনুমোদিত, ${counts.submitted}টি জমা, এবং ${counts.pending}টি বাকি আছে। ${
        submittedNodes.length ? `জমা নথি: ${submittedNames}। ` : ''
      }${pendingNodes.length ? `বাকি নথি: ${pendingNames}।` : 'সব প্রয়োজনীয় নথি প্রস্তুত বা জমা আছে।'}`.trim();
    case 'mr':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. एकूण ${counts.total} पैकी ${counts.approved} मंजूर, ${counts.submitted} सादर, आणि ${counts.pending} प्रलंबित आहेत. ${
        submittedNodes.length ? `सादर कागदपत्रे: ${submittedNames}. ` : ''
      }${pendingNodes.length ? `बाकी कागदपत्रे: ${pendingNames}.` : 'सर्व आवश्यक कागदपत्रे तयार किंवा सादर आहेत.'}`.trim();
    case 'te':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. మొత్తం ${counts.total} పత్రాలలో ${counts.approved} ఆమోదించబడ్డాయి, ${counts.submitted} సమర్పించబడ్డాయి, ${counts.pending} పెండింగ్‌లో ఉన్నాయి. ${
        pendingNodes.length ? `తదుపరి పత్రాలు: ${pendingNames}.` : 'అన్ని పత్రాలు సిద్ధంగా ఉన్నాయి.'
      }`.trim();
    case 'ta':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. மொத்தம் ${counts.total} ஆவணங்களில் ${counts.approved} அங்கீகரிக்கப்பட்டது, ${counts.submitted} சமர்ப்பிக்கப்பட்டது, ${counts.pending} நிலுவையில் உள்ளன. ${
        pendingNodes.length ? `மீதமுள்ள ஆவணங்கள்: ${pendingNames}.` : 'அனைத்து ஆவணங்களும் தயார்.'
      }`.trim();
    case 'gu':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. કુલ ${counts.total} માંથી ${counts.approved} મંજૂર, ${counts.submitted} જમા, અને ${counts.pending} બાકી છે. ${
        pendingNodes.length ? `બાકી દસ્તાવેજો: ${pendingNames}.` : 'બધા દસ્તાવેજો તૈયાર છે.'
      }`.trim();
    case 'kn':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. ಒಟ್ಟು ${counts.total} ದಾಖಲೆಗಳಲ್ಲಿ ${counts.approved} ಅನುಮೋದಿತ, ${counts.submitted} ಸಲ್ಲಿಸಲಾಗಿದೆ, ಮತ್ತು ${counts.pending} ಬಾಕಿ ಇವೆ. ${
        pendingNodes.length ? `ಬಾಕಿ ದಾಖಲೆಗಳು: ${pendingNames}.` : 'ಎಲ್ಲಾ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ.'
      }`.trim();
    case 'ml':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. ആകെ ${counts.total} രേഖകളിൽ ${counts.approved} അംഗീകരിച്ചു, ${counts.submitted} സമർപ്പിച്ചു, ${counts.pending} ബാക്കിയുണ്ട്. ${
        pendingNodes.length ? `ബാക്കിയുള്ള രേഖകൾ: ${pendingNames}.` : 'എല്ലാ രേഖകളും തയ്യാറാണ്.'
      }`.trim();
    case 'pa':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}. ਕੁੱਲ ${counts.total} ਵਿੱਚੋਂ ${counts.approved} ਮਨਜ਼ੂਰ, ${counts.submitted} ਜਮ੍ਹਾਂ, ਅਤੇ ${counts.pending} ਬਾਕੀ ਹਨ। ${
        pendingNodes.length ? `ਬਾਕੀ ਕਾਗਜ਼: ${pendingNames}।` : 'ਸਾਰੇ ਜ਼ਰੂਰੀ ਕਾਗਜ਼ ਤਿਆਰ ਹਨ।'
      }`.trim();
    case 'or':
      return `${copy.speechSummaryPrefix} ${profile.sector}, ${statePolicy.name}। ମୋଟ ${counts.total} ମଧ୍ୟରୁ ${counts.approved} ଅନୁମୋଦିତ, ${counts.submitted} ଦାଖଲ, ଏବଂ ${counts.pending} ବାକି ଅଛି। ${
        pendingNodes.length ? `ବାକି କାଗଜପତ୍ର: ${pendingNames}।` : 'ସମସ୍ତ କାଗଜପତ୍ର ପ୍ରସ୍ତୁତ ଅଛି।'
      }`.trim();
    default: {
      const pendingList =
        pendingNodes.length > 0
          ? `Next pending papers: ${pendingNames}.`
          : 'All required papers are either submitted or approved.';
      const submittedList =
        submittedNodes.length > 0
          ? `Waiting for approval on: ${submittedNames}.`
          : '';
      return `${copy.speechSummaryPrefix} ${profile.sector} in ${statePolicy.name}. Out of ${counts.total} documents: ${counts.approved} approved, ${counts.submitted} submitted, and ${counts.pending} pending. ${submittedList} ${pendingList}`.trim();
    }
  }
}
