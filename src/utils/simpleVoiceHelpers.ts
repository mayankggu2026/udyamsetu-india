import { CoreUiStrings } from '../data/languages';
import { EnterpriseProfile, LanguageCode, MsmeSector } from '../types/msme';
import { parseProfileVoiceCommand } from './voiceProfileParser';

export type SimpleQuestionId = 'idea' | 'location' | 'investment' | 'turnover' | 'support';

export interface SimpleVoiceLocalizedCopy {
  lakhUnit: string;
  croreUnit: string;
  perYearUnit: string;
  micBlockedMsg: string;
  noSpeechMsg: string;
  captureFailedMsg: string;
  confirmRetryHint: string;
  aiFallbackLabel: string;
  openMapsLabel: string;
  ttsPackNote: string;
  voiceEntryBannerTitle: string;
  voiceEntryBannerSub: string;
  startVoiceSetupBtn: string;
  sectorLabels: Record<MsmeSector, string>;
  supportOptions: {
    bankReady: { tapLabel: string; voiceValue: string; readback: string };
    cscAdvisor: { tapLabel: string; voiceValue: string; readback: string };
    needHelp: { tapLabel: string; voiceValue: string; readback: string };
  };
}

const DEFAULT_SECTOR_LABELS: Record<MsmeSector, string> = {
  'Agri & Food Processing': 'Agri & Food Processing',
  Manufacturing: 'Manufacturing',
  'Textiles & Apparel': 'Textiles & Apparel',
  Services: 'Services',
  'Trading / Retail': 'Trading / Retail',
  'EV & Green Energy': 'EV & Green Energy',
  'IT & Electronics': 'IT & Electronics',
  'Handicrafts & Khadi': 'Handicrafts & Khadi',
};

const SIMPLE_VOICE_COPY: Record<string, SimpleVoiceLocalizedCopy> = {
  en: {
    lakhUnit: 'Lakh',
    croreUnit: 'Crore',
    perYearUnit: 'per year',
    micBlockedMsg: 'Microphone permission is blocked. Tap below to type or pick an option.',
    noSpeechMsg: 'No clear speech detected (silence trimmed). Tap Speak and try again.',
    captureFailedMsg: 'Could not hear clearly. Tap Speak again or choose an option below.',
    confirmRetryHint: 'Please say "Yes" to continue or "No" to speak again.',
    aiFallbackLabel: 'AI Voice Fallback',
    openMapsLabel: 'Open DIC Location in Google Maps',
    ttsPackNote: 'Voice audio uses browser speech; clear on-screen text is always active.',
    voiceEntryBannerTitle: 'Prefer speaking in your language instead of filling forms?',
    voiceEntryBannerSub: 'Answer 5 simple spoken questions to hear your eligible subsidy & nearest DIC office.',
    startVoiceSetupBtn: 'Start 5-Step Voice Setup',
    sectorLabels: DEFAULT_SECTOR_LABELS,
    supportOptions: {
      bankReady: {
        tapLabel: 'I have Bank Account',
        voiceValue: 'I have Bank Account',
        readback: 'Bank Contact Ready',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE Advisor',
        voiceValue: 'CSC VLE Advisor',
        readback: 'CSC / VLE Assisted',
      },
      needHelp: {
        tapLabel: 'Need Bank Account Help',
        voiceValue: 'Need Help Opening Account',
        readback: 'Need New Bank Account & DIC Help',
      },
    },
  },
  hi: {
    lakhUnit: 'लाख रुपये',
    croreUnit: 'करोड़',
    perYearUnit: 'सालाना',
    micBlockedMsg: 'माइक की अनुमति बंद है। नीचे से विकल्प चुनें या लिखें।',
    noSpeechMsg: 'स्पष्ट आवाज़ नहीं सुनाई दी। फिर से "बोलने के लिए दबाएं" पर टैप करें।',
    captureFailedMsg: 'आवाज़ स्पष्ट नहीं थी। कृपया फिर से बोलें या नीचे से चुनें।',
    confirmRetryHint: 'कृपया आगे बढ़ने के लिए "हाँ" या बदलने के लिए "नहीं" बोलें।',
    aiFallbackLabel: 'AI वॉइस फ़ॉलबैक',
    openMapsLabel: 'Google Maps पर नज़दीकी DIC देखें',
    ttsPackNote: 'बोलने की आवाज़ ब्राउज़र के वॉइस पैक पर निर्भर करती है; स्क्रीन पर हिन्दी पाठ सक्रिय है।',
    voiceEntryBannerTitle: 'फॉर्म भरने के बजाय बोलकर सब्सिडी जानना चाहते हैं?',
    voiceEntryBannerSub: 'बस 5 आसान सवालों के जवाब बोलें और अपनी कुल सब्सिडी व नज़दीकी DIC पता सुनें।',
    startVoiceSetupBtn: '5-सवाल वॉइस गाइड शुरू करें',
    sectorLabels: {
      'Agri & Food Processing': 'कृषि और खाद्य प्रसंस्करण',
      Manufacturing: 'विनिर्माण / फैक्ट्री',
      'Textiles & Apparel': 'कपड़ा और सिलाई',
      Services: 'सेवा व्यवसाय',
      'Trading / Retail': 'व्यापार / दुकान',
      'EV & Green Energy': 'ईवी और हरित ऊर्जा',
      'IT & Electronics': 'आईटी और इलेक्ट्रॉनिक्स',
      'Handicrafts & Khadi': 'हस्तशिल्प और खादी',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'मेरा बैंक खाता है',
        voiceValue: 'बैंक खाता है',
        readback: 'बैंक खाता तैयार है',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE से मदद',
        voiceValue: 'CSC VLE मदद',
        readback: 'CSC / VLE सहायता सक्रिय',
      },
      needHelp: {
        tapLabel: 'नया बैंक खाता चाहिए',
        voiceValue: 'नया खाता खुलवाना है',
        readback: 'नए बैंक खाते और DIC मदद की ज़रूरत',
      },
    },
  },
  bn: {
    lakhUnit: 'লক্ষ টাকা',
    croreUnit: 'কোটি',
    perYearUnit: 'বার্ষিক',
    micBlockedMsg: 'মাইক্রোফোনের অনুমতি বন্ধ আছে। নিচে থেকে বেছে নিন বা লিখুন।',
    noSpeechMsg: 'পরিষ্কার কথা শোনা যায়নি। আবার "বলতে ট্যাপ করুন" চাপুন।',
    captureFailedMsg: 'কথা পরিষ্কার আসেনি। আবার বলুন বা নিচে থেকে বেছে নিন।',
    confirmRetryHint: 'এগিয়ে যেতে "হ্যাঁ" বলুন অথবা বদলাতে "না" বলুন।',
    aiFallbackLabel: 'AI ভয়েস ফলব্যাক',
    openMapsLabel: 'Google Maps-এ নিকটস্থ DIC দেখুন',
    ttsPackNote: 'স্পিচ অডিও ব্রাউজারের ভয়েস প্যাকের উপর নির্ভর করে; বাংলা লেখা স্ক্রিনে দেখা যাচ্ছে।',
    voiceEntryBannerTitle: 'ফর্ম না ভরে বাংলায় বলে ব্যবসা ও ভর্তুকি জানতে চান?',
    voiceEntryBannerSub: 'মাত্র ৫টি সহজ প্রশ্নের উত্তর বলুন আর আপনার মোট ভর্তুকি ও নিকটস্থ DIC ঠিকানা শুনুন।',
    startVoiceSetupBtn: '৫-ধাপের ভয়েস গাইড শুরু করুন',
    sectorLabels: {
      'Agri & Food Processing': 'কৃষি ও খাদ্য প্রক্রিয়াকরণ',
      Manufacturing: 'উৎপাদন / কারখানা',
      'Textiles & Apparel': 'বস্ত্র ও সেলাই',
      Services: 'পরিষেবা ব্যবসা',
      'Trading / Retail': 'ব্যবসা / দোকান',
      'EV & Green Energy': 'ইভি ও সবুজ শক্তি',
      'IT & Electronics': 'আইটি ও ইলেকট্রনিক্স',
      'Handicrafts & Khadi': 'হস্তশিল্প ও খাদি',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'ব্যাংক অ্যাকাউন্ট আছে',
        voiceValue: 'ব্যাংক অ্যাকাউন্ট আছে',
        readback: 'ব্যাংক অ্যাকাউন্ট প্রস্তুত',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE সাহায্য',
        voiceValue: 'CSC VLE সাহায্য',
        readback: 'CSC / VLE সহায়তা যুক্ত',
      },
      needHelp: {
        tapLabel: 'নতুন অ্যাকাউন্ট খুলতে সাহায্য',
        voiceValue: 'অ্যাকাউন্ট খুলতে সাহায্য চাই',
        readback: 'নতুন ব্যাংক অ্যাকাউন্ট ও DIC সাহায্য প্রয়োজন',
      },
    },
  },
  mr: {
    lakhUnit: 'लाख रुपये',
    croreUnit: 'कोटी',
    perYearUnit: 'वार्षिक',
    micBlockedMsg: 'मायक्रोफोनची परवानगी बंद आहे. खालील पर्याय निवडा किंवा टाइप करा.',
    noSpeechMsg: 'स्पष्ट आवाज ऐकू आला नाही. पुन्हा "बोलण्यासाठी दाबा" वर टॅप करा.',
    captureFailedMsg: 'आवाज स्पष्ट नव्हता. पुन्हा बोला किंवा खालील पर्याय निवडा.',
    confirmRetryHint: 'पुढे जाण्यासाठी "होय" म्हणा किंवा बदलण्यासाठी "नाही" म्हणा.',
    aiFallbackLabel: 'AI व्हॉइस पर्याय',
    openMapsLabel: 'Google Maps वर जवळचे DIC केंद्र पहा',
    ttsPackNote: 'आवाज ब्राउझरच्या व्हॉइस पॅकवर अवलंबून आहे; मराठी मजकूर स्क्रीनवर उपलब्ध आहे.',
    voiceEntryBannerTitle: 'फॉर्म भरण्याऐवजी बोलून तुमचे अनुदान तपासायचे आहे का?',
    voiceEntryBannerSub: 'फक्त ५ सोप्या प्रश्नांची उत्तरे बोला आणि एकूण अनुदान व जवळचे DIC कार्यालय ऐका.',
    startVoiceSetupBtn: '५-टप्प्यांचे व्हॉइस मार्गदर्शन सुरू करा',
    sectorLabels: {
      'Agri & Food Processing': 'कृषी व अन्न प्रक्रिया',
      Manufacturing: 'उत्पादन / कारखाना',
      'Textiles & Apparel': 'वस्त्र व शिवणकाम',
      Services: 'सेवा व्यवसाय',
      'Trading / Retail': 'व्यापार / दुकान',
      'EV & Green Energy': 'ईव्ही व हरित ऊर्जा',
      'IT & Electronics': 'आयटी व इलेक्ट्रॉनिक्स',
      'Handicrafts & Khadi': 'हस्तकला व खादी',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'बँक खाते आहे',
        voiceValue: 'बँक खाते आहे',
        readback: 'बँक खाते तयार आहे',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE मदत',
        voiceValue: 'CSC VLE मदत',
        readback: 'CSC / VLE मदत सक्रिय',
      },
      needHelp: {
        tapLabel: 'नवीन बँक खाते हवे',
        voiceValue: 'नवीन खाते उघडायचे आहे',
        readback: 'नवीन बँक खाते व DIC मदतीची गरज',
      },
    },
  },
  te: {
    lakhUnit: 'లక్షల రూపాయలు',
    croreUnit: 'కోట్ల',
    perYearUnit: 'సంవత్సరానికి',
    micBlockedMsg: 'మైక్రోఫోన్ అనుమతి ఆపబడింది. క్రింద ఉన్న ఎంపికను నొక్కండి లేదా టైప్ చేయండి.',
    noSpeechMsg: 'స్పష్టమైన మాట వినిపించలేదు. మళ్ళీ "మాట్లాడటానికి నొక్కండి"పై నొక్కండి.',
    captureFailedMsg: 'స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ మాట్లాడండి లేదా క్రింద ఎంచుకోండి.',
    confirmRetryHint: 'దయచేసి కొనసాగడానికి "అవును" అని లేదా మార్చడానికి "కాదు" అని చెప్పండి.',
    aiFallbackLabel: 'AI వాయిస్ ఫాల్‌బ్యాక్',
    openMapsLabel: 'Google Mapsలో సమీప DIC చూడండి',
    ttsPackNote: 'వాయిస్ ఆడియో బ్రౌజర్ వాయిస్ ప్యాక్‌పై ఆధారపడుతుంది; తెలుగు పాఠం స్క్రీన్‌పై కనిపిస్తుంది.',
    voiceEntryBannerTitle: 'ఫారమ్‌లు నింపకుండా మీ భాషలో మాట్లాడి సబ్సిడీ తెలుసుకోవాలనుకుంటున్నారా?',
    voiceEntryBannerSub: '5 సులభమైన ప్రశ్నలకు సమాధానం చెప్పండి — మొత్తం సబ్సిడీ & సమీప DIC వివరాలు వినండి.',
    startVoiceSetupBtn: '5-ప్రశ్నల వాయిస్ గైడ్ ప్రారంభించండి',
    sectorLabels: {
      'Agri & Food Processing': 'వ్యవసాయ & ఆహార శుద్ధి',
      Manufacturing: 'తయారీ / పరిశ్రమ',
      'Textiles & Apparel': 'వస్త్ర & కుట్టు పరిశ్రమ',
      Services: 'సేవా రంగం',
      'Trading / Retail': 'వ్యాపారం / దుకాణం',
      'EV & Green Energy': 'ఈవీ & హరిత శక్తి',
      'IT & Electronics': 'ఐటీ & ఎలక్ట్రానిక్స్',
      'Handicrafts & Khadi': 'హస్తకళలు & ఖాదీ',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'బ్యాంక్ ఖాతా ఉంది',
        voiceValue: 'బ్యాంక్ ఖాతా ఉంది',
        readback: 'బ్యాంక్ ఖాతా సిద్ధంగా ఉంది',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE సహాయం',
        voiceValue: 'CSC VLE సహాయం',
        readback: 'CSC / VLE సహాయం చేర్చబడింది',
      },
      needHelp: {
        tapLabel: 'కొత్త బ్యాంక్ ఖాతా కావాలి',
        voiceValue: 'కొత్త ఖాతా తెరవాలి',
        readback: 'కొత్త బ్యాంక్ ఖాతా & DIC సహాయం అవసరం',
      },
    },
  },
  ta: {
    lakhUnit: 'லட்சம் ரூபாய்',
    croreUnit: 'கோடி',
    perYearUnit: 'ஆண்டுக்கு',
    micBlockedMsg: 'மைக்ரோஃபோன் அனுமதி தடுக்கப்பட்டுள்ளது. கீழே தட்டவும் அல்லது தட்டச்சு செய்யவும்.',
    noSpeechMsg: 'தெளிவான குரல் கேட்கவில்லை. மீண்டும் "பேச தட்டவும்" அழுத்தவும்.',
    captureFailedMsg: 'தெளிவாகக் கேட்கவில்லை. மீண்டும் பேசவும் அல்லது கீழே தேர்வு செய்யவும்.',
    confirmRetryHint: 'தொடர "ஆமாம்" அல்லது மாற்ற "இல்லை" என்று கூறவும்.',
    aiFallbackLabel: 'AI குரல் மாற்று',
    openMapsLabel: 'Google Maps-இல் அருகிலுள்ள DIC பார்க்கவும்',
    ttsPackNote: 'குரல் ஒலி உலாவியின் தமிழ் குரலைப் பொறுத்தது; திரையில் தமிழ் உரை உள்ளது.',
    voiceEntryBannerTitle: 'படிவம் நிரப்பாமல் தமிழில் பேசியே மானியம் தெரிந்துகொள்ள வேண்டுமா?',
    voiceEntryBannerSub: '5 எளிய கேள்விகளுக்குப் பேசுங்கள் — மொத்த மானியம் & அருகிலுள்ள DIC முகவரியைக் கேளுங்கள்.',
    startVoiceSetupBtn: '5-படி குரல் வழிகாட்டியைத் தொடங்கு',
    sectorLabels: {
      'Agri & Food Processing': 'வேளாண் & உணவு பதப்படுத்துதல்',
      Manufacturing: 'உற்பத்தி / தொழிற்சாலை',
      'Textiles & Apparel': 'ஜவுளி & தையல்',
      Services: 'சேவைத் தொழில்',
      'Trading / Retail': 'வர்த்தகம் / கடை',
      'EV & Green Energy': 'மின்வாகனம் & பசுமை ஆற்றல்',
      'IT & Electronics': 'ஐடி & மின்னணுவியல்',
      'Handicrafts & Khadi': 'கைவினை & கதர்',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'வங்கி கணக்கு உள்ளது',
        voiceValue: 'வங்கி கணக்கு உள்ளது',
        readback: 'வங்கி கணக்கு தயாராக உள்ளது',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE உதவி',
        voiceValue: 'CSC VLE உதவி',
        readback: 'CSC / VLE உதவி இணைக்கப்பட்டது',
      },
      needHelp: {
        tapLabel: 'புதிய வங்கி கணக்கு உதவி',
        voiceValue: 'புதிய கணக்கு தொடங்க வேண்டும்',
        readback: 'புதிய வங்கி கணக்கு & DIC உதவி தேவை',
      },
    },
  },
  gu: {
    lakhUnit: 'લાખ રૂપિયા',
    croreUnit: 'કરોડ',
    perYearUnit: 'વાર્ષિક',
    micBlockedMsg: 'માઇક્રોફોનની પરવાનગી બંધ છે. નીચેથી પસંદ કરો અથવા ટાઇપ કરો.',
    noSpeechMsg: 'સ્પષ્ટ અવાજ સંભળાયો નહીં. ફરીથી "બોલવા માટે દબાવો" દબાવો.',
    captureFailedMsg: 'સ્પષ્ટ સંભળાયું નહીં. ફરી બોલો અથવા નીચેથી વિકલ્પ પસંદ કરો.',
    confirmRetryHint: 'આગળ વધવા "હા" બોલો અથવા બદલવા "ના" બોલો.',
    aiFallbackLabel: 'AI વોઇસ ફોલબેક',
    openMapsLabel: 'Google Maps પર નજીકનું DIC જુઓ',
    ttsPackNote: 'વોઇસ ઓડિયો બ્રાઉઝરના વોઇસ પેક પર આધાર રાખે છે; ગુજરાતી લખાણ સ્ક્રીન પર ઉપલબ્ધ છે.',
    voiceEntryBannerTitle: 'ફોર્મ ભરવાને બદલે ગુજરાતીમાં બોલીને સબસિડી જાણવી છે?',
    voiceEntryBannerSub: 'ફક્ત 5 સરળ સવાલોના જવાબ બોલો અને કુલ સબસિડી તથા નજીકનું DIC સરનામું સાંભળો.',
    startVoiceSetupBtn: '5-પગલાંનું વોઇસ માર્ગદર્શન શરૂ કરો',
    sectorLabels: {
      'Agri & Food Processing': 'કૃષિ અને ફૂડ પ્રોસેસિંગ',
      Manufacturing: 'ઉત્પાદન / ફેક્ટરી',
      'Textiles & Apparel': 'કાપડ અને સિલાઈ',
      Services: 'સેવા વ્યવસાય',
      'Trading / Retail': 'વેપાર / દુકાન',
      'EV & Green Energy': 'EV અને ગ્રીન એનર્જી',
      'IT & Electronics': 'IT અને ઇલેક્ટ્રોનિક્સ',
      'Handicrafts & Khadi': 'હસ્તકલા અને ખાદી',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'મારું બેંક ખાતું છે',
        voiceValue: 'બેંક ખાતું છે',
        readback: 'બેંક ખાતું તૈયાર છે',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE મદદ',
        voiceValue: 'CSC VLE મદદ',
        readback: 'CSC / VLE સહાય સક્રિય',
      },
      needHelp: {
        tapLabel: 'નવું બેંક ખાતું ખોલાવવું છે',
        voiceValue: 'નવું ખાતું ખોલવા મદદ જોઈએ',
        readback: 'નવા બેંક ખાતા અને DIC મદદની જરૂર છે',
      },
    },
  },
  kn: {
    lakhUnit: 'ಲಕ್ಷ ರೂಪಾಯಿ',
    croreUnit: 'ಕೋಟಿ',
    perYearUnit: 'ವಾರ್ಷಿಕ',
    micBlockedMsg: 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ. ಕೆಳಗೆ ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    noSpeechMsg: 'ಸ್ಪಷ್ಟ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ "ಮಾತನಾಡಲು ಒತ್ತಿ" ಟ್ಯಾಪ್ ಮಾಡಿ.',
    captureFailedMsg: 'ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗಿನ ಆಯ್ಕೆಯನ್ನು ಒತ್ತಿ.',
    confirmRetryHint: 'ಮುಂದುವರಿಸಲು "ಹೌದು" ಅಥವಾ ಬದಲಾಯಿಸಲು "ಇಲ್ಲ" ಎಂದು ಹೇಳಿ.',
    aiFallbackLabel: 'AI ಧ್ವನಿ ಪರ್ಯಾಯ',
    openMapsLabel: 'Google Maps ನಲ್ಲಿ ಹತ್ತಿರದ DIC ನೋಡಿ',
    ttsPackNote: 'ಧ್ವನಿ ಬ್ರೌಸರ್ ವಾಯ್ಸ್ ಪ್ಯಾಕ್ ಅವಲಂಬಿಸಿದೆ; ಕನ್ನಡ ಪಠ್ಯ ಪರದೆಯಲ್ಲಿದೆ.',
    voiceEntryBannerTitle: 'ಫಾರ್ಮ್ ತುಂಬುವ ಬದಲು ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ ಸಬ್ಸಿಡಿ ತಿಳಿಯಬೇಕೇ?',
    voiceEntryBannerSub: '5 ಸುಲಭ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ — ಒಟ್ಟು ಸಬ್ಸಿಡಿ ಮತ್ತು ಹತ್ತಿರದ DIC ವಿಳಾಸ ಕೇಳಿ.',
    startVoiceSetupBtn: '5-ಹಂತದ ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಪ್ರಾರಂಭಿಸಿ',
    sectorLabels: {
      'Agri & Food Processing': 'ಕೃಷಿ ಮತ್ತು ಆಹಾರ ಸಂಸ್ಕರಣೆ',
      Manufacturing: 'ತಯಾರಿಕೆ / ಕಾರ್ಖಾನೆ',
      'Textiles & Apparel': 'ಜವಳಿ ಮತ್ತು ಹೊಲಿಗೆ',
      Services: 'ಸೇವಾ ಉದ್ಯಮ',
      'Trading / Retail': 'ವ್ಯಾಪಾರ / ಅಂಗಡಿ',
      'EV & Green Energy': 'ಇವಿ ಮತ್ತು ಹಸಿರು ಶಕ್ತಿ',
      'IT & Electronics': 'ಐಟಿ ಮತ್ತು ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್',
      'Handicrafts & Khadi': 'ಕರಕುಶಲ ಮತ್ತು ಖಾದಿ',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆ',
        voiceValue: 'ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆ',
        readback: 'ಬ್ಯಾಂಕ್ ಖಾತೆ ಸಿದ್ಧವಾಗಿದೆ',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE ಸಹಾಯ',
        voiceValue: 'CSC VLE ಸಹಾಯ',
        readback: 'CSC / VLE ಸಹಾಯ ಸಕ್ರಿಯ',
      },
      needHelp: {
        tapLabel: 'ಹೊಸ ಬ್ಯಾಂಕ್ ಖಾತೆ ಬೇಕು',
        voiceValue: 'ಹೊಸ ಖಾತೆ ತೆರೆಯಲು ಸಹಾಯ',
        readback: 'ಹೊಸ ಬ್ಯಾಂಕ್ ಖಾತೆ ಮತ್ತು DIC ಸಹಾಯ ಅಗತ್ಯವಿದೆ',
      },
    },
  },
  ml: {
    lakhUnit: 'ലക്ഷം രൂപ',
    croreUnit: 'കോടി',
    perYearUnit: 'വാർഷിക',
    micBlockedMsg: 'മൈക്രോഫോൺ അനുമതി തടഞ്ഞിരിക്കുന്നു. താഴെ തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
    noSpeechMsg: 'വ്യക്തമായ ശബ്ദം കേട്ടില്ല. വീണ്ടും "സംസാരിക്കാൻ അമർത്തുക" ടാപ്പ് ചെയ്യുക.',
    captureFailedMsg: 'വ്യക്തമായില്ല. ദയവായി വീണ്ടും പറയുക അല്ലെങ്കിൽ താഴെ തിരഞ്ഞെടുക്കുക.',
    confirmRetryHint: 'തുടരാൻ "അതെ" അല്ലെങ്കിൽ മാറ്റാൻ "ഇല്ല" എന്ന് പറയുക.',
    aiFallbackLabel: 'AI വോയ്‌സ് ഫോൾബാക്ക്',
    openMapsLabel: 'Google Maps-ൽ അടുത്തുള്ള DIC കാണുക',
    ttsPackNote: 'വോയ്‌സ് ഓഡിയോ ബ്രൗസർ പാക്കിനെ ആശ്രയിച്ചിരിക്കുന്നു; മലയാളം ടെക്സ്റ്റ് സ്ക്രീനിലുണ്ട്.',
    voiceEntryBannerTitle: 'ഫോമുകൾ പൂരിപ്പിക്കുന്നതിന് പകരം മലയാളത്തിൽ സംസാരിച്ച് സബ്സിഡി അറിയണോ?',
    voiceEntryBannerSub: '5 ലളിതമായ ചോദ്യങ്ങൾക്ക് ഉത്തരം പറയൂ — ആകെ സബ്സിഡിയും അടുത്തുള്ള DIC വിലാസവും കേൾക്കാം.',
    startVoiceSetupBtn: '5-ഘട്ട വോയ്‌സ് ഗൈഡ് തുടങ്ങുക',
    sectorLabels: {
      'Agri & Food Processing': 'കൃഷി & ഭക്ഷ്യ സംസ്കരണം',
      Manufacturing: 'നിർമ്മാണം / ഫാക്ടറി',
      'Textiles & Apparel': 'വസ്ത്രം & തയ്യൽ',
      Services: 'സേവന സംരംഭം',
      'Trading / Retail': 'വ്യാപാരം / കട',
      'EV & Green Energy': 'ഇവി & ഹരിത ഊർജ്ജം',
      'IT & Electronics': 'ഐടി & ഇലക്ട്രോണിക്സ്',
      'Handicrafts & Khadi': 'കരകൗശലവും ഖാദിയും',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'ബാങ്ക് അക്കൗണ്ട് ഉണ്ട്',
        voiceValue: 'ബാങ്ക് അക്കൗണ്ട് ഉണ്ട്',
        readback: 'ബാങ്ക് അക്കൗണ്ട് തയ്യാറാണ്',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE സഹായം',
        voiceValue: 'CSC VLE സഹായം',
        readback: 'CSC / VLE സഹായം സജ്ജമാക്കി',
      },
      needHelp: {
        tapLabel: 'പുതിയ അക്കൗണ്ട് തുടങ്ങണം',
        voiceValue: 'പുതിയ ബാങ്ക് അക്കൗണ്ട് വേണം',
        readback: 'പുതിയ ബാങ്ക് അക്കൗണ്ടും DIC സഹായവും ആവശ്യമാണ്',
      },
    },
  },
  pa: {
    lakhUnit: 'ਲੱਖ ਰੁਪਏ',
    croreUnit: 'ਕਰੋੜ',
    perYearUnit: 'ਸਾਲਾਨਾ',
    micBlockedMsg: 'ਮਾਈਕ੍ਰੋਫੋਨ ਦੀ ਇਜਾਜ਼ਤ ਬੰਦ ਹੈ। ਹੇਠਾਂ ਤੋਂ ਚੁਣੋ ਜਾਂ ਟਾਈਪ ਕਰੋ।',
    noSpeechMsg: 'ਸਾਫ਼ ਆਵਾਜ਼ ਨਹੀਂ ਸੁਣੀ। ਦੁਬਾਰਾ "ਬੋਲਣ ਲਈ ਦਬਾਓ" ਤੇ ਟੈਪ ਕਰੋ।',
    captureFailedMsg: 'ਸਾਫ਼ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤਾ। ਦੁਬਾਰਾ ਬੋਲੋ ਜਾਂ ਹੇਠਾਂ ਤੋਂ ਚੁਣੋ।',
    confirmRetryHint: 'ਅੱਗੇ ਵਧਣ ਲਈ "ਹਾਂ" ਜਾਂ ਬਦਲਣ ਲਈ "ਨਹੀਂ" ਬੋਲੋ।',
    aiFallbackLabel: 'AI ਵੌਇਸ ਫਾਲਬੈਕ',
    openMapsLabel: 'Google Maps ਤੇ ਨੇੜਲਾ DIC ਦੇਖੋ',
    ttsPackNote: 'ਆਵਾਜ਼ ਬ੍ਰਾਊਜ਼ਰ ਦੇ ਵੌਇਸ ਪੈਕ ਤੇ ਨਿਰਭਰ ਹੈ; ਪੰਜਾਬੀ ਲਿਖਤ ਸਕ੍ਰੀਨ ਤੇ ਮੌਜੂਦ ਹੈ।',
    voiceEntryBannerTitle: 'ਫਾਰਮ ਭਰਨ ਦੀ ਬਜਾਏ ਪੰਜਾਬੀ ਵਿੱਚ ਬੋਲ ਕੇ ਸਬਸਿਡੀ ਜਾਣਨੀ ਹੈ?',
    voiceEntryBannerSub: '5 ਆਸਾਨ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ ਬੋਲੋ ਅਤੇ ਕੁੱਲ ਸਬਸਿਡੀ ਤੇ ਨੇੜਲਾ DIC ਪਤਾ ਸੁਣੋ।',
    startVoiceSetupBtn: '5-ਕਦਮ ਵੌਇਸ ਗਾਈਡ ਸ਼ੁਰੂ ਕਰੋ',
    sectorLabels: {
      'Agri & Food Processing': 'ਖੇਤੀ ਅਤੇ ਫੂਡ ਪ੍ਰੋਸੈਸਿੰਗ',
      Manufacturing: 'ਨਿਰਮਾਣ / ਫੈਕਟਰੀ',
      'Textiles & Apparel': 'ਕੱਪੜਾ ਅਤੇ ਸਿਲਾਈ',
      Services: 'ਸੇਵਾ ਕਾਰੋਬਾਰ',
      'Trading / Retail': 'ਵਪਾਰ / ਦੁਕਾਨ',
      'EV & Green Energy': 'ਈਵੀ ਅਤੇ ਹਰੀ ਊਰਜਾ',
      'IT & Electronics': 'ਆਈਟੀ ਅਤੇ ਇਲੈਕਟ੍ਰਾਨਿਕਸ',
      'Handicrafts & Khadi': 'ਦਸਤਕਾਰੀ ਅਤੇ ਖਾਦੀ',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'ਬੈਂਕ ਖਾਤਾ ਹੈ',
        voiceValue: 'ਬੈਂਕ ਖਾਤਾ ਹੈ',
        readback: 'ਬੈਂਕ ਖਾਤਾ ਤਿਆਰ ਹੈ',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE ਮਦਦ',
        voiceValue: 'CSC VLE ਮਦਦ',
        readback: 'CSC / VLE ਸਹਾਇਤਾ ਜੁੜੀ',
      },
      needHelp: {
        tapLabel: 'ਨਵਾਂ ਬੈਂਕ ਖਾਤਾ ਚਾਹੀਦਾ ਹੈ',
        voiceValue: 'ਨਵਾਂ ਖਾਤਾ ਖੁਲ੍ਹਵਾਉਣਾ ਹੈ',
        readback: 'ਨਵੇਂ ਬੈਂਕ ਖਾਤੇ ਅਤੇ DIC ਮਦਦ ਦੀ ਲੋੜ ਹੈ',
      },
    },
  },
  or: {
    lakhUnit: 'ଲକ୍ଷ ଟଙ୍କା',
    croreUnit: 'କୋଟି',
    perYearUnit: 'ବାର୍ଷିକ',
    micBlockedMsg: 'ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ବନ୍ଦ ଅଛି। ତଳୁ ବାଛନ୍ତୁ କିମ୍ବା ଟାଇପ୍ କରନ୍ତୁ।',
    noSpeechMsg: 'ସ୍ପଷ୍ଟ କଥା ଶୁଣାଗଲା ନାହିଁ। ପୁଣି "କହିବାକୁ ଦବାନ୍ତୁ" ଟ୍ୟାପ୍ କରନ୍ତୁ।',
    captureFailedMsg: 'ସ୍ପଷ୍ଟ ଶୁଣାଗଲା ନାହିଁ। ପୁଣି କୁହନ୍ତୁ କିମ୍ବା ତଳୁ ବାଛନ୍ତୁ।',
    confirmRetryHint: 'ଆଗକୁ ବଢ଼ିବାକୁ "ହଁ" କିମ୍ବା ବଦଳାଇବାକୁ "ନାହିଁ" କୁହନ୍ତୁ।',
    aiFallbackLabel: 'AI ଭଏସ୍ ଫଲବ୍ୟାକ୍',
    openMapsLabel: 'Google Maps ରେ ନିକଟସ୍ଥ DIC ଦେଖନ୍ତୁ',
    ttsPackNote: 'ଭଏସ୍ ଅଡିଓ ବ୍ରାଉଜର୍ ପ୍ୟାକ୍ ଉପରେ ନିର୍ଭର କରେ; ଓଡ଼ିଆ ଲେଖା ସ୍କ୍ରିନ୍‌ରେ ଅଛି।',
    voiceEntryBannerTitle: 'ଫର୍ମ ନ ଭରି ଓଡ଼ିଆରେ କହି ସବସିଡି ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି କି?',
    voiceEntryBannerSub: '୫ଟି ସହଜ ପ୍ରଶ୍নের ଉତ୍ତର କୁହନ୍ତୁ — ମୋଟ ସବସିଡି ଓ ନିକଟସ୍ଥ DIC ଠିକଣା ଶୁଣନ୍ତୁ।',
    startVoiceSetupBtn: '୫-ସୋପାନ ଭଏସ୍ ଗାଇଡ୍ ଆରମ୍ଭ କରନ୍ତୁ',
    sectorLabels: {
      'Agri & Food Processing': 'କୃଷି ଓ ଖାଦ୍ୟ ପ୍ରକ୍ରିୟାକରଣ',
      Manufacturing: 'ଉତ୍ପାଦନ / କାରଖାନା',
      'Textiles & Apparel': 'ବସ୍ତ୍ର ଓ ସିଲਾਈ',
      Services: 'ସେବା ବ୍ୟବସାୟ',
      'Trading / Retail': 'ବ୍ୟବସାୟ / ଦୋକାନ',
      'EV & Green Energy': 'ଇଭି ଓ ସବୁଜ ଶକ୍ତି',
      'IT & Electronics': 'ଆଇଟି ଓ ଇଲେକ୍ଟ୍ରୋନିକ୍ସ',
      'Handicrafts & Khadi': 'ହସ୍ତଶିଳ୍ପ ଓ ଖଦି',
    },
    supportOptions: {
      bankReady: {
        tapLabel: 'ବ୍ୟାଙ୍କ ଖାତା ଅଛି',
        voiceValue: 'ବ୍ୟାଙ୍କ ଖାତା ଅଛି',
        readback: 'ବ୍ୟାଙ୍କ ଖାତା ପ୍ରସ୍ତୁତ ଅଛି',
      },
      cscAdvisor: {
        tapLabel: 'CSC / VLE ସାହାଯ୍ୟ',
        voiceValue: 'CSC VLE ସାହାଯ୍ୟ',
        readback: 'CSC / VLE ସହାୟତା ସକ୍ରିୟ',
      },
      needHelp: {
        tapLabel: 'ନୂଆ ବ୍ୟାଙ୍କ ଖାତା ଦରକାର',
        voiceValue: 'ନୂଆ ଖାତା ଖୋଲିବାକୁ ସାହାଯ୍ୟ',
        readback: 'ନୂଆ ବ୍ୟାଙ୍କ ଖାତା ଓ DIC ସାହାଯ୍ୟ ଆବଶ୍ୟକ',
      },
    },
  },
};

export function getSimpleVoiceLocalizedCopy(effLang: LanguageCode): SimpleVoiceLocalizedCopy {
  return SIMPLE_VOICE_COPY[effLang] ?? SIMPLE_VOICE_COPY.en;
}

export function formatLocalizedLakhsReadback(lakhs: number, effLang: LanguageCode): string {
  const copy = getSimpleVoiceLocalizedCopy(effLang);
  if (effLang === 'en') {
    const crore = lakhs >= 100 ? ` (${(lakhs / 100).toFixed(2)} ${copy.croreUnit})` : '';
    return `₹${lakhs} ${copy.lakhUnit}${crore}`;
  }
  const crore = lakhs >= 100 ? ` (${(lakhs / 100).toFixed(2)} ${copy.croreUnit})` : '';
  return `${lakhs} ${copy.lakhUnit}${crore}`;
}

export function buildLocalizedConfirmSpeech(
  effLang: LanguageCode,
  valueLabel: string,
  confirmPrompt: string
): string {
  const templates: Partial<Record<LanguageCode, string>> = {
    hi: `मैंने समझा: ${valueLabel}। ${confirmPrompt}`,
    bn: `আমি বুঝেছি: ${valueLabel}। ${confirmPrompt}`,
    mr: `मी समजलो: ${valueLabel}. ${confirmPrompt}`,
    te: `నేను అర్థం చేసుకున్నాను: ${valueLabel}. ${confirmPrompt}`,
    ta: `நான் புரிந்துகொண்டது: ${valueLabel}. ${confirmPrompt}`,
    gu: `મેં સમજ્યું: ${valueLabel}. ${confirmPrompt}`,
    kn: `ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡೆ: ${valueLabel}. ${confirmPrompt}`,
    ml: `ഞാൻ മനസ്സിലാക്കി: ${valueLabel}. ${confirmPrompt}`,
    pa: `ਮੈਂ ਸਮਝਿਆ: ${valueLabel}। ${confirmPrompt}`,
    or: `ମୁଁ ବୁଝିଲି: ${valueLabel}। ${confirmPrompt}`,
  };
  return templates[effLang] ?? `${valueLabel}. ${confirmPrompt}`;
}

export function buildLocalizedSummarySpeech(
  effLang: LanguageCode,
  params: {
    districtLabel: string;
    stateName: string;
    sector: MsmeSector;
    totalBenefitLakhs: number;
    capitalGrantLakhs: number;
    dicAddress: string;
    ui: CoreUiStrings;
  }
): string {
  const { districtLabel, stateName, sector, totalBenefitLakhs, capitalGrantLakhs, dicAddress, ui } =
    params;
  const copy = getSimpleVoiceLocalizedCopy(effLang);
  const sectorLabel = copy.sectorLabels[sector] ?? sector;
  const totalStr = totalBenefitLakhs.toFixed(2);
  const capStr = capitalGrantLakhs.toFixed(2);

  switch (effLang) {
    case 'hi':
      return `${districtLabel} में आपके ${sectorLabel} व्यवसाय के लिए कुल संभावित सरकारी लाभ ${totalStr} ${copy.lakhUnit} है, जिसमें ${capStr} ${copy.lakhUnit} कैपिटल सब्सिडी शामिल है। आपका नज़दीकी जिला उद्योग केंद्र है: ${dicAddress}। आप इसे प्रिंट या शेयर कर सकते हैं।`;
    case 'bn':
      return `${districtLabel}-এ আপনার ${sectorLabel} ব্যবসার জন্য মোট সম্ভাব্য সরকারি সুবিধা ${totalStr} ${copy.lakhUnit}, যার মধ্যে মূলধন ভর্তুকি ${capStr} ${copy.lakhUnit}। আপনার নিকটতম জেলা শিল্প কেন্দ্র: ${dicAddress}। আপনি এটি প্রিন্ট বা শেয়ার করতে পারেন।`;
    case 'mr':
      return `${districtLabel} मधील तुमच्या ${sectorLabel} व्यवसायासाठी एकूण संभाव्य सरकारी लाभ ${totalStr} ${copy.lakhUnit} आहे, ज्यात भांडवली अनुदान ${capStr} ${copy.lakhUnit} समाविष्ट आहे. तुमचे जवळचे जिल्हा उद्योग केंद्र: ${dicAddress}. तुम्ही हे प्रिंट किंवा शेअर करू शकता.`;
    case 'te':
      return `${districtLabel} లో మీ ${sectorLabel} వ్యాపారానికి మొత్తం ప్రభుత్వ ప్రయోజనం ${totalStr} ${copy.lakhUnit}, ఇందులో మూలధన సబ్సిడీ ${capStr} ${copy.lakhUnit} ఉంది. మీ సమీప జిల్లా పరిశ్రమల కేంద్రం: ${dicAddress}. మీరు దీనిని ప్రింట్ లేదా షేర్ చేయవచ్చు.`;
    case 'ta':
      return `${districtLabel} மாவட்டத்தில் உங்கள் ${sectorLabel} தொழிலுக்கு மொத்த மானியப் பலன் ${totalStr} ${copy.lakhUnit}, இதில் மூலதன மானியம் ${capStr} ${copy.lakhUnit}. அருகிலுள்ள மாவட்ட தொழில் மையம்: ${dicAddress}.`;
    case 'gu':
      return `${districtLabel} માં તમારા ${sectorLabel} વ્યવસાય માટે કુલ સંભવિત સરકારી લાભ ${totalStr} ${copy.lakhUnit} છે, જેમાં ${capStr} ${copy.lakhUnit} મૂડી સબસિડી સામેલ છે. તમારું નજીકનું જિલ્લા ઉદ્યોગ કેન્દ્ર: ${dicAddress}. તમે આ પ્રિન્ટ અથવા શેર કરી શકો છો.`;
    case 'kn':
      return `${districtLabel} ನಲ್ಲಿ ನಿಮ್ಮ ${sectorLabel} ವ್ಯವಹಾರಕ್ಕೆ ಒಟ್ಟು ಸರ್ಕಾರಿ ಪ್ರಯೋಜನ ${totalStr} ${copy.lakhUnit}, ಇದರಲ್ಲಿ ಬಂಡವಾಳ ಸಬ್ಸಿಡಿ ${capStr} ${copy.lakhUnit} ಸೇರಿದೆ. ಹತ್ತಿರದ ಜಿಲ್ಲಾ ಕೈಗಾರಿಕಾ ಕೇಂದ್ರ: ${dicAddress}. ನೀವು ಇದನ್ನು ಪ್ರಿಂಟ್ ಅಥವಾ ಹಂಚಿಕೊಳ್ಳಬಹುದು.`;
    case 'ml':
      return `${districtLabel} ജില്ലയിലെ നിങ്ങളുടെ ${sectorLabel} സംരംഭത്തിന് ആകെ സർക്കാർ ആനുകൂല്യം ${totalStr} ${copy.lakhUnit} ആണ്, ഇതിൽ മൂലധന സബ്സിഡി ${capStr} ${copy.lakhUnit} ഉൾപ്പെടുന്നു. അടുത്തുള്ള ജില്ലാ വ്യവസായ കേന്ദ്രം: ${dicAddress}.`;
    case 'pa':
      return `${districtLabel} ਵਿੱਚ ਤੁਹਾਡੇ ${sectorLabel} ਕਾਰੋਬਾਰ ਲਈ ਕੁੱਲ ਸੰਭਾਵੀ ਸਰਕਾਰੀ ਲਾਭ ${totalStr} ${copy.lakhUnit} ਹੈ, ਜਿਸ ਵਿੱਚ ${capStr} ${copy.lakhUnit} ਪੂੰਜੀ ਸਬਸਿਡੀ ਸ਼ਾਮਲ ਹੈ। ਤੁਹਾਡਾ ਨੇੜਲਾ ਜ਼ਿਲ੍ਹਾ ਉਦਯੋਗ ਕੇਂਦਰ: ${dicAddress}।`;
    case 'or':
      return `${districtLabel} ରେ ଆପଣଙ୍କ ${sectorLabel} ବ୍ୟବସାୟ ପାଇଁ ମୋଟ ସରକାରୀ ଲାଭ ${totalStr} ${copy.lakhUnit}, ଯେଉଁଥିରେ ପୁଞ୍ଜି ସବସିଡି ${capStr} ${copy.lakhUnit} ଅନ୍ତର୍ଭୁକ୍ତ। ଆପଣଙ୍କ ନିକଟସ୍ଥ ଜିଲ୍ଲା ଶିଳ୍ପ କେନ୍ଦ୍ର: ${dicAddress}।`;
    default:
      return `${ui.simpleSummaryTitle}: ${sectorLabel}, ${districtLabel}, ${stateName}. ${ui.simpleTotalSubsidy}: ₹${totalStr} Lakh. ${ui.simpleCapitalGrant}: ₹${capStr} Lakh. ${ui.simpleNearestDic}: ${dicAddress}.`;
  }
}

/**
 * Prevents unclear confirmation phrases (e.g. "ruko ek minute", "what?") from accidentally
 * overwriting captured enterpriseName or district during confirmation mode.
 * Only numeric steps, matched State/District edits, or explicit support keywords re-enter parsing.
 */
export function shouldAllowConfirmPhaseReentry(
  questionId: SimpleQuestionId,
  rawText: string,
  currentProfile: EnterpriseProfile
): boolean {
  const text = rawText.trim();
  if (!text) return false;

  if (questionId === 'investment') {
    let parsed = parseProfileVoiceCommand(text, currentProfile);
    if (!parsed.appliedChanges.some((c) => c.startsWith('Fixed Capex'))) {
      parsed = parseProfileVoiceCommand(`investment ${text}`, currentProfile);
    }
    return parsed.appliedChanges.some((c) => c.startsWith('Fixed Capex'));
  }

  if (questionId === 'turnover') {
    let parsed = parseProfileVoiceCommand(text, currentProfile);
    if (!parsed.appliedChanges.some((c) => c.startsWith('Annual Turnover'))) {
      parsed = parseProfileVoiceCommand(`turnover ${text}`, currentProfile);
    }
    return parsed.appliedChanges.some((c) => c.startsWith('Annual Turnover'));
  }

  if (questionId === 'location') {
    const parsed = parseProfileVoiceCommand(text, currentProfile);
    return parsed.appliedChanges.some(
      (c) => c.startsWith('State') || c.startsWith('District')
    );
  }

  if (questionId === 'support') {
    return /(bank|account|csc|vle|advisor|agent|खाता|बैंक|सीएससी|वीएलई|ব্যাংক|খাতা|வங்கி|கணக்கு|ಬ್ಯಾಂಕ್|ಖಾತೆ|ബാങ്ക്|അക്കൗണ്ട്|ਬੈਂਕ|ਖਾਤਾ|ବ୍ୟାଙ୍କ|ଖାତା|बँक|खाते|బ్యాంక్|ఖాతా|બેંક|ખાતું)/i.test(
      text
    );
  }

  return false;
}

export interface TopHeroPositioningCopy {
  headline: string;
  voiceLanguagesLine: string;
  subline: string;
  listenLabel: string;
  stopLabel: string;
  ctaLabel: string;
}

export const WORKING_VOICE_LANGUAGES_LIST =
  'English · Hindi (हिन्दी) · Bengali (বাংলা) · Marathi (मराठी) · Telugu (తెలుగు) · Tamil (தமிழ்) · Gujarati (ગુજરાતી) · Kannada (ಕನ್ನಡ) · Malayalam (മലയാളം) · Punjabi (ਪੰਜਾਬੀ) · Odia (ଓଡ଼ିଆ)';

const TOP_HERO_COPY: Record<string, TopHeroPositioningCopy> = {
  en: {
    headline: 'Speak your business idea. Get your complete setup roadmap, from Udyam to bank loan.',
    voiceLanguagesLine: `Working voice input & output (11 languages): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'Business Idea · Stacked Subsidies · Bankable DPR · Mandatory Documents · Nearest DIC Office · Human Expert Help',
    listenLabel: 'Listen Intro',
    stopLabel: 'Stop Audio',
    ctaLabel: 'Start End-to-End Voice Guide',
  },
  hi: {
    headline: 'अपना बिज़नेस आइडिया बोलें। उद्यम से बैंक लोन तक पूरा सेटअप रोडमैप पाएँ।',
    voiceLanguagesLine: `कार्यशील वॉइस इनपुट व आउटपुट (11 भाषाएँ): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'व्यवसाय आइडिया · सरकारी सब्सिडी · बैंक DPR · ज़रूरी कागज़ात मैप · नज़दीकी DIC ऑफिस व विशेषज्ञ सहायता',
    listenLabel: 'परिचय सुनें',
    stopLabel: 'रोकें',
    ctaLabel: 'वॉइस गाइड शुरू करें',
  },
  bn: {
    headline: 'আপনার ব্যবসার ধারণা বলুন। উদ্যম থেকে ব্যাংক ঋণ পর্যন্ত সম্পূর্ণ সেটআপ রোডম্যাপ পান।',
    voiceLanguagesLine: `কার্যকর ভয়েস ইনপুট ও আউটপুট (১১টি ভাষা): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'ব্যবসার ধারণা · সরকারি ভর্তুকি · ব্যাংক DPR · প্রয়োজনীয় কাগজপত্র ও নিকটস্থ DIC অফিসের ঠিকানা',
    listenLabel: 'পরিচিতি শুনুন',
    stopLabel: 'থামান',
    ctaLabel: 'ভয়েস গাইড শুরু করুন',
  },
  mr: {
    headline: 'तुमची व्यवसाय कल्पना बोला. उद्यमपासून बँक कर्जापर्यंत संपूर्ण सेटअप रोडमॅप मिळवा.',
    voiceLanguagesLine: `कार्यरत व्हॉइस इनपुट व आउटपुट (११ भाषा): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'व्यवसाय कल्पना · सरकारी अनुदान · बँक DPR · आवश्यक कागदपत्रे व जवळचे DIC कार्यालय',
    listenLabel: 'माहिती ऐका',
    stopLabel: 'थांबवा',
    ctaLabel: 'व्हॉइस गाईड सुरू करा',
  },
  te: {
    headline: 'మీ వ్యాపార ఆలోచనను చెప్పండి. ఉద్యమ్ నుండి బ్యాంక్ లోన్ వరకు పూర్తి సెటప్ రోడ్‌మ్యాప్ పొందండి.',
    voiceLanguagesLine: `పనిచేసే వాయిస్ ఇన్‌పుట్ & అవుట్‌పుట్ (11 భాషలు): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'వ్యాపార ఆలోచన · ప్రభుత్వ సబ్సిడీలు · బ్యాంక్ DPR · తప్పనిసరి పత్రాలు & సమీప DIC కార్యాలయం',
    listenLabel: 'పరిచయం వినండి',
    stopLabel: 'ఆపండి',
    ctaLabel: 'వాయిస్ గైడ్ ప్రారంభించండి',
  },
  ta: {
    headline: 'உங்கள் தொழில் யோசனையைச் சொல்லுங்கள். உத்யம் முதல் வங்கிக் கடன் வரை முழுமையான அமைப்பு வழிகாட்டியைப் பெறுங்கள்.',
    voiceLanguagesLine: `செயல்படும் குரல் உள்ளீடு & வெளியீடு (11 மொழிகள்): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'தொழில் யோசனை · அரசு மானியம் · வங்கி DPR · கட்டாய ஆவணங்கள் & அருகிலுள்ள DIC அலுவலகம்',
    listenLabel: 'விளக்கம் கேட்க',
    stopLabel: 'நிறுத்து',
    ctaLabel: 'குரல் வழிகாட்டியைத் தொடங்கு',
  },
  gu: {
    headline: 'તમારો બિઝનેસ આઇડિયા બોલો. ઉદ્યમથી બેંક લોન સુધીનો સંપૂર્ણ સેટઅપ રોડમેપ મેળવો.',
    voiceLanguagesLine: `કાર્યરત વોઇસ ઇનપુટ અને આઉટપુટ (૧૧ ભાષાઓ): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'બિઝનેસ આઇડિયા · સરકારી સબસિડી · બેંક DPR · જરૂરી દસ્તાવેજો અને નજીકની DIC કચેરી',
    listenLabel: 'પરિચય સાંભળો',
    stopLabel: 'રોકો',
    ctaLabel: 'વોઇસ ગાઇડ શરૂ કરો',
  },
  kn: {
    headline: 'ನಿಮ್ಮ ವ್ಯಾಪಾರದ ಕಲ್ಪನೆಯನ್ನು ಹೇಳಿ. ಉದ್ಯಮ್‌ನಿಂದ ಬ್ಯಾಂಕ್ ಸಾಲದವರೆಗೆ ಸಂಪೂರ್ಣ ಸೆಟಪ್ ಮಾರ್ಗಸೂಚಿ ಪಡೆಯಿರಿ.',
    voiceLanguagesLine: `ಕಾರ್ಯನಿರ್ವಹಿಸುವ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಮತ್ತು ಔಟ್‌ಪುಟ್ (11 ಭಾಷೆಗಳು): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'ವ್ಯವಹಾರ ಕಲ್ಪನೆ · ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ · ಬ್ಯಾಂಕ್ DPR · ಅಗತ್ಯ ದಾಖಲೆಗಳು ಮತ್ತು ಹತ್ತಿರದ DIC ಕಚೇರಿ',
    listenLabel: 'ಪರಿಚಯ ಕೇಳಿ',
    stopLabel: 'ನಿಲ್ಲಿಸಿ',
    ctaLabel: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಪ್ರಾರಂಭಿಸಿ',
  },
  ml: {
    headline: 'നിങ്ങളുടെ ബിസിനസ്സ് ആശയം പറയൂ. ഉദ്യം മുതൽ ബാങ്ക് വായ്പ വരെ സമ്പൂർണ്ണ സെറ്റപ്പ് റോഡ്‌മാപ്പ് നേടൂ.',
    voiceLanguagesLine: `പ്രവർത്തിക്കുന്ന വോയ്‌സ് ഇൻപുട്ടും ഔട്ട്പുട്ടും (11 ഭാഷകൾ): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'സംരംഭ ആശയം · സർക്കാർ സബ്‌സിഡി · ബാങ്ക് DPR · രേഖകളുടെ മാപ്പ് · അടുത്തുള്ള DIC ഓഫീസ്',
    listenLabel: 'വിവരണം കേൾക്കുക',
    stopLabel: 'നിർത്തുക',
    ctaLabel: 'വോയ്‌സ് ഗൈഡ് തുടങ്ങുക',
  },
  pa: {
    headline: 'ਆਪਣਾ ਕਾਰੋਬਾਰ ਵਿਚਾਰ ਬੋਲੋ। ਉੱਦਮ ਤੋਂ ਬੈਂਕ ਕਰਜ਼ੇ ਤੱਕ ਪੂਰਾ ਸੈੱਟਅੱਪ ਰੋਡਮੈਪ ਪ੍ਰਾਪਤ ਕਰੋ।',
    voiceLanguagesLine: `ਕੰਮ ਕਰਨ ਵਾਲਾ ਵੌਇਸ ਇਨਪੁੱਟ ਅਤੇ ਆਊਟਪੁੱਟ (11 ਭਾਸ਼ਾਵਾਂ): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'ਕਾਰੋਬਾਰ ਵਿਚਾਰ · ਸਰਕਾਰੀ ਸਬਸਿਡੀ · ਬੈਂਕ DPR · ਜ਼ਰੂਰੀ ਕਾਗਜ਼ਾਤ ਅਤੇ ਨੇੜਲਾ DIC ਦਫ਼ਤਰ',
    listenLabel: 'ਜਾਣ-ਪਛਾਣ ਸੁਣੋ',
    stopLabel: 'ਰੋਕੋ',
    ctaLabel: 'ਵੌਇਸ ਗਾਈਡ ਸ਼ੁਰੂ ਕਰੋ',
  },
  or: {
    headline: 'ଆପଣଙ୍କ ବ୍ୟବସାୟ ଚିନ୍ତାଧାରା କୁହନ୍ତୁ। ଉଦ୍ୟମରୁ ବ୍ୟାଙ୍କ ଋଣ ପର୍ଯ୍ୟନ୍ତ ସମ୍ପୂର୍ଣ୍ଣ ସେଟଅପ୍ ରୋଡମ୍ୟାପ୍ ପାଆନ୍ତୁ।',
    voiceLanguagesLine: `କାର୍ଯ୍ୟକ୍ଷମ ଭଏସ୍ ଇନପୁଟ୍ ଓ ଆଉଟପୁଟ୍ (୧୧ଟି ଭାଷା): ${WORKING_VOICE_LANGUAGES_LIST}`,
    subline:
      'ବ୍ୟବସାୟ ଚିନ୍ତାଧାରା · ସରକାରୀ ସବସିଡି · ବ୍ୟାଙ୍କ DPR · ଆବଶ୍ୟକ କାଗଜପତ୍ର ଓ ନିକଟସ୍ଥ DIC କାର୍ଯ୍ୟାଳୟ',
    listenLabel: 'ପରିଚୟ ଶୁଣନ୍ତୁ',
    stopLabel: 'ବନ୍ଦ କରନ୍ତୁ',
    ctaLabel: 'ଭଏସ୍ ଗାଇଡ୍ ଆରମ୍ଭ କରନ୍ତୁ',
  },
};

export function getTopHeroPositioningCopy(effLang: LanguageCode): TopHeroPositioningCopy {
  return TOP_HERO_COPY[effLang] ?? TOP_HERO_COPY.en;
}

