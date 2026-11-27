import { resolveLanguageSupport } from '../data/languages';
import { ActiveModule, LanguageCode } from '../types/msme';

export interface VoiceAdvisorStrings {
  title: string;
  idleSubtitlePrefix: string;
  idleSubtitleSuffix: string;
  autoVoiceOn: string;
  autoVoiceOff: string;
  connectingAudio: string;
  listeningLabel: (nativeName: string) => string;
  liveActiveLabel: string;
  navHeading: string;
  quickTopicsHeading: string;
  quickPrompts: (sector: string, stateName: string) => string[];
  stepClickCommand: (num: string, label: string) => string;
  inputPlaceholder: string;
  speakBtn: string;
  stopBtn: string;
  askBtn: string;
  muteMic: string;
  unmuteMic: string;
  endLiveCall: string;
  startLiveCall: (nativeName: string) => string;
  speakerYou: string;
  speakerAdvisor: string;
  preparingGuidance: (nativeName: string) => string;
  defaultFallbackReply: string;
  advisoryServiceError: string;
  speechUnavailableError: string;
  micDeniedError: string;
  socketDisconnectedError: string;
  profileUpdatedPrefix: string;
  navConfirmations: Record<ActiveModule, string>;
}

const EN_STRINGS: VoiceAdvisorStrings = {
  title: 'Voice Assistant & Navigation',
  idleSubtitlePrefix: 'Speak navigation, profile updates ("Set capex 40 lakhs"), or questions in',
  idleSubtitleSuffix: '.',
  autoVoiceOn: 'Auto-Voice ON',
  autoVoiceOff: 'Auto-Voice OFF',
  connectingAudio: 'Connecting real-time audio...',
  listeningLabel: (n) => `Listening (${n})...`,
  liveActiveLabel: 'Live Two-Way Voice Call Active — Speak commands or questions',
  navHeading: 'Voice Navigate Across Modules (Say "Open Step 3" or Tap)',
  quickTopicsHeading: 'Tap Any Topic to Ask & Hear Spoken Answer',
  quickPrompts: (sector, stateName) => [
    `What documents & NOCs do I need to start a ${sector} business from scratch?`,
    `What are land, NA/CLU conversion, and pollution NOC rules in ${stateName}?`,
    `How do I take free Udyam and GST registration step by step?`,
    `How much PMEGP, CGTMSE & ${stateName} subsidy can I stack?`,
  ],
  stepClickCommand: (num, label) => `Open Step ${num}: ${label}`,
  inputPlaceholder: 'Say or type: "Open Bankable DPR" or ask about NOCs, GST...',
  speakBtn: 'Speak',
  stopBtn: 'Stop',
  askBtn: 'Go / Ask',
  muteMic: 'Mute Mic',
  unmuteMic: 'Unmute Mic',
  endLiveCall: 'End Live Voice Call',
  startLiveCall: (n) => `Start Two-Way Live Voice Call (${n})`,
  speakerYou: 'You',
  speakerAdvisor: 'Advisor',
  preparingGuidance: (n) => `Preparing spoken guidance in ${n}...`,
  defaultFallbackReply: 'Please check Step 01 Idea & Setup for your full checklist.',
  advisoryServiceError: 'Unable to reach advisory service.',
  speechUnavailableError: 'Browser speech recognition unavailable. Type a command or start Live Voice Call.',
  micDeniedError: 'Microphone permission denied. Allow mic access or type below.',
  socketDisconnectedError: 'Live audio socket disconnected. You can use voice-read quick ask below.',
  profileUpdatedPrefix: 'Updated your MSME profile:',
  navConfirmations: {
    idea: 'Opening Step 1: Idea and Setup Launchpad.',
    stacker: 'Opening Step 2: Central and State Subsidy Stacker.',
    dpr: 'Opening Step 3: Bankable DPR and EMI Schedule.',
    compliance: 'Opening Step 4: Compliance Audit and Document Checklist.',
    legal: 'Opening Step 5: Legal Shield and Nearby MSME Offices.',
    radar: 'Opening Step 6: Live Policy Radar across 36 States and Union Territories.',
  },
};

const HI_STRINGS: VoiceAdvisorStrings = {
  title: 'वॉइस सहायक और नेविगेशन',
  idleSubtitlePrefix: 'बोलकर मॉड्यूल खोलें, प्रोफ़ाइल बदलें (“कैपेक्स 40 लाख करें”), या सवाल पूछें — भाषा:',
  idleSubtitleSuffix: '।',
  autoVoiceOn: 'ऑटो-वॉइस चालू',
  autoVoiceOff: 'ऑटो-वॉइस बंद',
  connectingAudio: 'रीयल-टाइम ऑडियो जुड़ रहा है...',
  listeningLabel: (n) => `सुन रहे हैं (${n})...`,
  liveActiveLabel: 'लाइव दो-तरफ़ा वॉइस कॉल चालू है — सवाल या आदेश बोलें',
  navHeading: 'बोलकर मॉड्यूल खोलें (“स्टेप 3 खोलो” बोलें या टैप करें)',
  quickTopicsHeading: 'किसी भी विषय पर दबाएँ — बोलकर पूरा उत्तर सुनें',
  quickPrompts: (sector, stateName) => [
    `${sector} का नया बिज़नेस शुरू करने के लिए कौन-से दस्तावेज़ और NOC चाहिए?`,
    `${stateName} में ज़मीन, NA/CLU बदलाव और प्रदूषण (SPCB) NOC के नियम क्या हैं?`,
    `मुफ़्त Udyam और GST रजिस्ट्रेशन स्टेप-बाय-स्टेप कैसे करें?`,
    `PMEGP, CGTMSE और ${stateName} की कुल कितनी सब्सिडी मिल सकती है?`,
  ],
  stepClickCommand: (num, label) => `स्टेप ${num} खोलें: ${label}`,
  inputPlaceholder: 'बोलें या लिखें: "बैंकेबल डीपीआर खोलो" या NOC, GST, सब्सिडी पूछें...',
  speakBtn: 'बोलें',
  stopBtn: 'रोकें',
  askBtn: 'पूछें',
  muteMic: 'माइक म्यूट',
  unmuteMic: 'माइक चालू',
  endLiveCall: 'लाइव वॉइस कॉल बंद करें',
  startLiveCall: (n) => `लाइव दो-तरफ़ा वॉइस कॉल शुरू करें (${n})`,
  speakerYou: 'आप',
  speakerAdvisor: 'सलाहकार',
  preparingGuidance: (n) => `${n} में बोलकर सलाह तैयार की जा रही है...`,
  defaultFallbackReply: 'कृपया पूरी चेकलिस्ट के लिए स्टेप 01 विचार और शुरुआत देखें।',
  advisoryServiceError: 'सलाहकार सेवा से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।',
  speechUnavailableError: 'ब्राउज़र स्पीच उपलब्ध नहीं है। नीचे टाइप करें या लाइव वॉइस कॉल शुरू करें।',
  micDeniedError: 'माइक्रोफ़ोन की अनुमति बंद है। ब्राउज़र में अनुमति दें या नीचे टाइप करें।',
  socketDisconnectedError: 'लाइव ऑडियो कॉल टूट गई। आप नीचे "बोलें" या टाइप करके पूछ सकते हैं।',
  profileUpdatedPrefix: 'आपकी MSME प्रोफ़ाइल अपडेट हो गई:',
  navConfirmations: {
    idea: 'स्टेप 1 खुल रहा है: विचार और बिज़नेस शुरुआत गाइड।',
    stacker: 'स्टेप 2 खुल रहा है: केंद्र व राज्य सब्सिडी स्टैकर।',
    dpr: 'स्टेप 3 खुल रहा है: बैंकेबल DPR और EMI तालिका।',
    compliance: 'स्टेप 4 खुल रहा है: अनुपालन ऑडिट और दस्तावेज़ सूची।',
    legal: 'स्टेप 5 खुल रहा है: RBI कानूनी सुरक्षा और नज़दीकी DIC केंद्र।',
    radar: 'स्टेप 6 खुल रहा है: सभी 36 राज्यों की लाइव नीति रडार।',
  },
};

const BN_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'ভয়েস সহায়ক ও নেভিগেশন',
  idleSubtitlePrefix: 'বলে মডিউল খুলুন, প্রোফাইল আপডেট করুন, বা প্রশ্ন জিজ্ঞাসা করুন — ভাষা:',
  idleSubtitleSuffix: '।',
  autoVoiceOn: 'অটো-ভয়েস চালু',
  autoVoiceOff: 'অটো-ভয়েস বন্ধ',
  connectingAudio: 'রিয়েল-টাইম অডিও সংযুক্ত হচ্ছে...',
  listeningLabel: (n) => `শুনছি (${n})...`,
  liveActiveLabel: 'লাইভ দ্বিমুখী ভয়েস কল চালু — আদেশ বা প্রশ্ন বলুন',
  navHeading: 'বলে মডিউল খুলুন (“ধাপ ৩ খুলুন” বলুন বা চাপুন)',
  quickTopicsHeading: 'যেকোনো বিষয়ে চাপুন ও উত্তর শুনুন',
  quickPrompts: (sector, stateName) => [
    `নতুন ${sector} ব্যবসা শুরু করতে কী কী নথি ও NOC প্রয়োজন?`,
    `${stateName}-এ জমি, NA/CLU এবং দূষণ (SPCB) NOC নিয়ম কী?`,
    `বিনামূল্যে Udyam ও GST নিবন্ধন ধাপে ধাপে কীভাবে করবেন?`,
    `PMEGP, CGTMSE এবং ${stateName} থেকে মোট কত ভর্তুকি পাওয়া যাবে?`,
  ],
  stepClickCommand: (num, label) => `ধাপ ${num} খুলুন: ${label}`,
  inputPlaceholder: 'বলুন বা লিখুন: "ব্যাংকযোগ্য DPR খুলুন" বা NOC, GST জিজ্ঞাসা করুন...',
  speakBtn: 'বলুন',
  stopBtn: 'থামান',
  askBtn: 'জিজ্ঞাসা করুন',
  startLiveCall: (n) => `লাইভ দ্বিমুখী ভয়েস কল শুরু করুন (${n})`,
  speakerYou: 'আপনি',
  speakerAdvisor: 'পরামর্শদাতা',
  preparingGuidance: (n) => `${n} ভাষায় উত্তর তৈরি হচ্ছে...`,
  profileUpdatedPrefix: 'আপনার MSME প্রোফাইল আপডেট হয়েছে:',
  navConfirmations: {
    idea: 'ধাপ ১ খোলা হচ্ছে: আইডিয়া ও ব্যবসা শুরু।',
    stacker: 'ধাপ ২ খোলা হচ্ছে: কেন্দ্রীয় ও রাজ্য ভর্তুকি স্ট্যাকার।',
    dpr: 'ধাপ ৩ খোলা হচ্ছে: ব্যাংকযোগ্য DPR ও EMI সূচি।',
    compliance: 'ধাপ ৪ খোলা হচ্ছে: কমপ্লায়েন্স অডিট ও নথি তালিকা।',
    legal: 'ধাপ ৫ খোলা হচ্ছে: RBI আইনি সুরক্ষা ও নিকটবর্তী DIC কেন্দ্র।',
    radar: 'ধাপ ৬ খোলা হচ্ছে: ৩৬টি রাজ্যের লাইভ নীতি রাডার।',
  },
};

const MR_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'व्हॉइस सहाय्यक आणि नेव्हिगेशन',
  idleSubtitlePrefix: 'बोलून विभाग उघडा, माहिती बदला किंवा प्रश्न विचारा — भाषा:',
  idleSubtitleSuffix: '.',
  autoVoiceOn: 'ऑटो-व्हॉइस सुरू',
  autoVoiceOff: 'ऑटो-व्हॉइस बंद',
  connectingAudio: 'थेट ऑडिओ जोडला जात आहे...',
  listeningLabel: (n) => `ऐकत आहे (${n})...`,
  liveActiveLabel: 'थेट दुहेरी व्हॉइस कॉल सुरू आहे — प्रश्न विचारा',
  navHeading: 'बोलून विभाग उघडा (“स्टेप ३ उघडा” बोला किंवा दाबा)',
  quickTopicsHeading: 'कोणत्याही विषयावर दाबा आणि उत्तर ऐका',
  quickPrompts: (sector, stateName) => [
    `नवीन ${sector} व्यवसाय सुरू करण्यासाठी कोणती कागदपत्रे व NOC लागतात?`,
    `${stateName} मध्ये जमीन, NA/CLU आणि प्रदूषण (SPCB) NOC नियम काय आहेत?`,
    `मोफत Udyam आणि GST नोंदणी टप्प्याटप्प्याने कशी करावी?`,
    `PMEGP, CGTMSE आणि ${stateName} मधून एकूण किती अनुदान मिळू शकते?`,
  ],
  stepClickCommand: (num, label) => `टप्पा ${num} उघडा: ${label}`,
  inputPlaceholder: 'बोला किंवा टाइप करा: "बँकयोग्य DPR उघडा" किंवा NOC, GST विचारा...',
  speakBtn: 'बोला',
  stopBtn: 'थांबवा',
  askBtn: 'विचारा',
  startLiveCall: (n) => `थेट दुहेरी व्हॉइस कॉल सुरू करा (${n})`,
  speakerYou: 'तुम्ही',
  speakerAdvisor: 'सल्लागार',
  preparingGuidance: (n) => `${n} मध्ये उत्तर तयार होत आहे...`,
  profileUpdatedPrefix: 'तुमची MSME माहिती अद्यतनित झाली:',
  navConfirmations: {
    idea: 'टप्पा १ उघडत आहे: व्यवसाय कल्पना व सुरुवात.',
    stacker: 'टप्पा २ उघडत आहे: केंद्र व राज्य अनुदान स्टॅकर.',
    dpr: 'टप्पा ३ उघडत आहे: बँकयोग्य DPR व EMI वेळापत्रक.',
    compliance: 'टप्पा ४ उघडत आहे: अनुपालन ऑडिट व कागदपत्र यादी.',
    legal: 'टप्पा ५ उघडत आहे: RBI कायदेशीर संरक्षण व जवळचे DIC केंद्र.',
    radar: 'टप्पा ६ उघडत आहे: ३६ राज्यांचे थेट धोरण रडार.',
  },
};

const TE_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'వాయిస్ సహాయకుడు & నావిగేషన్',
  autoVoiceOn: 'ఆటో-వాయిస్ ఆన్',
  autoVoiceOff: 'ఆటో-వాయిస్ ఆఫ్',
  quickTopicsHeading: 'ఏదైనా అంశాన్ని నొక్కి సమాధానం వినండి',
  quickPrompts: (sector, stateName) => [
    `కొత్తగా ${sector} వ్యాపారం ప్రారంభించడానికి ఏ పత్రాలు & NOCలు కావాలి?`,
    `${stateName} లో భూమి, NA/CLU మరియు కాలుష్య (SPCB) NOC నియమాలు ఏమిటి?`,
    `ఉచిత Udyam మరియు GST రిజిస్ట్రేషన్ దశల వారీగా ఎలా చేయాలి?`,
    `PMEGP, CGTMSE & ${stateName} సబ్సిడీ మొత్తం ఎంత లభిస్తుంది?`,
  ],
  speakBtn: 'మాట్లాడండి',
  stopBtn: 'ఆపండి',
  askBtn: 'అడగండి',
  startLiveCall: (n) => `లైవ్ వాయిస్ కాల్ ప్రారంభించండి (${n})`,
  speakerYou: 'మీరు',
  speakerAdvisor: 'సలహాదారు',
};

const TA_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'குரல் உதவியாளர் & வழிசெலுத்தல்',
  autoVoiceOn: 'தானியங்கி குரல் ON',
  autoVoiceOff: 'தானியங்கி குரல் OFF',
  quickTopicsHeading: 'எந்தத் தலைப்பையும் தட்டி பதிலைக் கேளுங்கள்',
  quickPrompts: (sector, stateName) => [
    `புதிய ${sector} தொழில் தொடங்க என்ன ஆவணங்கள் மற்றும் NOCகள் தேவை?`,
    `${stateName} மாநிலத்தில் நிலம், NA/CLU மற்றும் மாசு கட்டுப்பாட்டு NOC விதிகள் என்ன?`,
    `இலவச Udyam மற்றும் GST பதிவை படிப்படியாக எப்படி எடுப்பது?`,
    `PMEGP, CGTMSE மற்றும் ${stateName} மானியம் எவ்வளவு பெறலாம்?`,
  ],
  speakBtn: 'பேசுங்கள்',
  stopBtn: 'நிறுத்து',
  askBtn: 'கேளுங்கள்',
  startLiveCall: (n) => `நேரடி குரல் அழைப்பைத் தொடங்கு (${n})`,
  speakerYou: 'நீங்கள்',
  speakerAdvisor: 'ஆலோசகர்',
};

const GU_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'વોઇસ સહાયક અને નેવિગેશન',
  autoVoiceOn: 'ઓટો-વોઇસ ચાલુ',
  autoVoiceOff: 'ઓટો-વોઇસ બંધ',
  quickTopicsHeading: 'કોઈપણ વિષય પર દબાવો અને જવાબ સાંભળો',
  quickPrompts: (sector, stateName) => [
    `નવો ${sector} વ્યવસાય શરૂ કરવા માટે કયા દસ્તાવેજો અને NOC જોઈએ?`,
    `${stateName} માં જમીન, NA/CLU અને પ્રદૂષણ (SPCB) NOC નિયમો શું છે?`,
    `મફત Udyam અને GST રજીસ્ટ્રેશન સ્ટેપ-બાય-સ્ટેપ કેવી રીતે કરવું?`,
    `PMEGP, CGTMSE અને ${stateName} ની કુલ કેટલી સબસિડી મળી શકે?`,
  ],
  speakBtn: 'બોલો',
  stopBtn: 'રોકો',
  askBtn: 'પૂછો',
  startLiveCall: (n) => `લાઇવ ટુ-વે વોઇસ કોલ શરૂ કરો (${n})`,
  speakerYou: 'તમે',
  speakerAdvisor: 'સલાહકાર',
};

const KN_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'ಧ್ವನಿ ಸಹಾಯಕ ಮತ್ತು ನ್ಯಾವಿಗೇಷನ್',
  autoVoiceOn: 'ಆಟೋ-ಧ್ವನಿ ಆನ್',
  autoVoiceOff: 'ಆಟೋ-ಧ್ವನಿ ಆಫ್',
  quickTopicsHeading: 'ಯಾವುದೇ ವಿಷಯವನ್ನು ಒತ್ತಿ ಉತ್ತರ ಕೇಳಿ',
  quickPrompts: (sector, stateName) => [
    `ಹೊಸ ${sector} ಉದ್ಯಮ ಪ್ರಾರಂಭಿಸಲು ಯಾವ ದಾಖಲೆಗಳು ಮತ್ತು NOCಗಳು ಬೇಕು?`,
    `${stateName} ನಲ್ಲಿ ಭೂಮಿ, NA/CLU ಮತ್ತು ಮಾಲಿನ್ಯ (SPCB) NOC ನಿಯಮಗಳೇನು?`,
    `ಉಚಿತ Udyam ಮತ್ತು GST ನೋಂದಣಿ ಹಂತ ಹಂತವಾಗಿ ಹೇಗೆ ಮಾಡುವುದು?`,
    `PMEGP, CGTMSE ಮತ್ತು ${stateName} ಸಬ್ಸಿಡಿ ಎಷ್ಟು ಸಿಗುತ್ತದೆ?`,
  ],
  speakBtn: 'ಮಾತನಾಡಿ',
  stopBtn: 'ನಿಲ್ಲಿಸಿ',
  askBtn: 'ಕೇಳಿ',
  startLiveCall: (n) => `ಲೈವ್ ಧ್ವನಿ ಕರೆ ಪ್ರಾರಂಭಿಸಿ (${n})`,
  speakerYou: 'ನೀವು',
  speakerAdvisor: 'ಸಲಹೆಗಾರರು',
};

const ML_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'വോയ്‌സ് സഹായിയും നാവിഗേഷനും',
  autoVoiceOn: 'ഓട്ടോ-വോയ്‌സ് ഓൺ',
  autoVoiceOff: 'ഓട്ടോ-വോയ്‌സ് ഓഫ്',
  quickTopicsHeading: 'ഏതെങ്കിലും വിഷയം തിരഞ്ഞെടുത്ത് ഉത്തരം കേൾക്കൂ',
  quickPrompts: (sector, stateName) => [
    `പുതിയ ${sector} ബിസിനസ്സ് തുടങ്ങാൻ എന്തൊക്കെ രേഖകളും NOC-കളും വേണം?`,
    `${stateName}-ൽ ഭൂമി, NA/CLU, മലിനീകരണ (SPCB) NOC നിയമങ്ങൾ എന്തൊക്കെയാണ്?`,
    `സൗജന്യ Udyam, GST രജിസ്ട്രേഷൻ ഘട്ടം ഘട്ടമായി എങ്ങനെ എടുക്കാം?`,
    `PMEGP, CGTMSE, ${stateName} സബ്‌സിഡി ആകെ എത്ര ലഭിക്കും?`,
  ],
  speakBtn: 'സംസാരിക്കൂ',
  stopBtn: 'നിർത്തുക',
  askBtn: 'ചോദിക്കൂ',
  startLiveCall: (n) => `ലൈവ് വോയ്‌സ് കോൾ തുടങ്ങുക (${n})`,
  speakerYou: 'നിങ്ങൾ',
  speakerAdvisor: 'ഉപദേശകൻ',
};

const PA_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'ਵੌਇਸ ਸਹਾਇਕ ਅਤੇ ਨੈਵੀਗੇਸ਼ਨ',
  autoVoiceOn: 'ਆਟੋ-ਵੌਇਸ ਚਾਲੂ',
  autoVoiceOff: 'ਆਟੋ-ਵੌਇਸ ਬੰਦ',
  quickTopicsHeading: 'ਕਿਸੇ ਵੀ ਵਿਸ਼ੇ ’ਤੇ ਦਬਾਓ ਅਤੇ ਜਵਾਬ ਸੁਣੋ',
  quickPrompts: (sector, stateName) => [
    `ਨਵਾਂ ${sector} ਕਾਰੋਬਾਰ ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਕਿਹੜੇ ਦਸਤਾਵੇਜ਼ ਅਤੇ NOC ਚਾਹੀਦੇ ਹਨ?`,
    `${stateName} ਵਿੱਚ ਜ਼ਮੀਨ, NA/CLU ਅਤੇ ਪ੍ਰਦੂਸ਼ਣ (SPCB) NOC ਨਿਯਮ ਕੀ ਹਨ?`,
    `ਮੁਫ਼ਤ Udyam ਅਤੇ GST ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਸਟੈਪ-ਬਾਏ-ਸਟੈਪ ਕਿਵੇਂ ਕਰੀਏ?`,
    `PMEGP, CGTMSE ਅਤੇ ${stateName} ਤੋਂ ਕੁੱਲ ਕਿੰਨੀ ਸਬਸਿਡੀ ਮਿਲ ਸਕਦੀ ਹੈ?`,
  ],
  speakBtn: 'ਬੋਲੋ',
  stopBtn: 'ਰੋਕੋ',
  askBtn: 'ਪੁੱਛੋ',
  startLiveCall: (n) => `ਲਾਈਵ ਵੌਇਸ ਕਾਲ ਸ਼ੁਰੂ ਕਰੋ (${n})`,
  speakerYou: 'ਤੁਸੀਂ',
  speakerAdvisor: 'ਸਲਾਹਕਾਰ',
};

const OR_STRINGS: VoiceAdvisorStrings = {
  ...EN_STRINGS,
  title: 'ଭଏସ୍ ସହାୟକ ଏବଂ ନେଭିଗେସନ୍',
  autoVoiceOn: 'ଅଟୋ-ଭଏସ୍ ଚାଲୁ',
  autoVoiceOff: 'ଅଟୋ-ଭଏସ୍ ବନ୍ଦ',
  quickTopicsHeading: 'ଯେକୌଣସି ବିଷୟ ଦବାନ୍ତୁ ଏବଂ ଉତ୍ତର ଶୁଣନ୍ତୁ',
  quickPrompts: (sector, stateName) => [
    `ନୂଆ ${sector} ବ୍ୟବସାୟ ଆରମ୍ଭ କରିବାକୁ କେଉଁ ଦସ୍ତାବିଜ୍ ଓ NOC ଦରକାର?`,
    `${stateName} ରେ ଜମି, NA/CLU ଏବଂ ପ୍ରଦୂଷଣ (SPCB) NOC ନିୟମ କ’ଣ?`,
    `ମାଗଣା Udyam ଏବଂ GST ପଞ୍ଜୀକରଣ କିପରି କରିବେ?`,
    `PMEGP, CGTMSE ଏବଂ ${stateName} ରୁ ମୋଟ କେତେ ସବସିଡି ମିଳିବ?`,
  ],
  speakBtn: 'କୁହନ୍ତୁ',
  stopBtn: 'ରୋକନ୍ତୁ',
  askBtn: 'ପଚାରନ୍ତୁ',
  startLiveCall: (n) => `ଲାଇଭ୍ ଭଏସ୍ କଲ୍ ଆରମ୍ଭ କରନ୍ତୁ (${n})`,
  speakerYou: 'ଆପଣ',
  speakerAdvisor: 'ପରାମର୍ଶଦାତା',
};

const STRINGS_BY_LANG: Record<string, VoiceAdvisorStrings> = {
  en: EN_STRINGS,
  hi: HI_STRINGS,
  bn: BN_STRINGS,
  mr: MR_STRINGS,
  te: TE_STRINGS,
  ta: TA_STRINGS,
  gu: GU_STRINGS,
  kn: KN_STRINGS,
  ml: ML_STRINGS,
  pa: PA_STRINGS,
  or: OR_STRINGS,
};

export function getVoiceAdvisorStrings(language: LanguageCode): VoiceAdvisorStrings {
  const { effective } = resolveLanguageSupport(language);
  return STRINGS_BY_LANG[effective.code] ?? EN_STRINGS;
}
