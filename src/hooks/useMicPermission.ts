import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveLanguageSupport } from '../data/languages';
import { LanguageCode } from '../types/msme';

export type MicPermissionStatus =
  | 'checking'
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unsupported';

export type MicToastVariant = 'denied' | 'no-microphone' | 'unsupported';

export interface MicToastCopy {
  title: string;
  message: string;
  actionLabel: string;
}

export interface MicToastState extends MicToastCopy {
  visible: boolean;
  variant: MicToastVariant;
}

const TOAST_COPY_BY_LANG: Record<string, Record<MicToastVariant, MicToastCopy>> = {
  en: {
    denied: {
      title: 'Microphone access is turned off',
      message:
        'Click the Lock or Mic icon in your browser address bar to select "Allow", then tap Retry Mic below.',
      actionLabel: 'Retry Mic',
    },
    'no-microphone': {
      title: 'No microphone detected',
      message:
        'Connect a microphone or headset and tap Retry Mic, or continue using quick tap buttons.',
      actionLabel: 'Retry Mic',
    },
    unsupported: {
      title: 'Voice capture unavailable here',
      message:
        'This browser frame cannot open audio capture. Open the shared link in Chrome or use tap/text options.',
      actionLabel: 'Try Again',
    },
  },
  hi: {
    denied: {
      title: 'माइक्रोफ़ोन की अनुमति बंद है',
      message:
        'ब्राउज़र के एड्रेस बार में ताले या माइक के आइकन को दबाकर माइक की "अनुमति दें" चुनें, फिर "फिर कोशिश करें" दबाएं।',
      actionLabel: 'फिर कोशिश करें',
    },
    'no-microphone': {
      title: 'माइक्रोफ़ोन नहीं मिला',
      message:
        'कृपया माइक या हेडसेट जोड़कर दोबारा प्रयास करें, या नीचे दिए बटन चुनें।',
      actionLabel: 'फिर कोशिश करें',
    },
    unsupported: {
      title: 'यहाँ वॉइस रिकॉर्डिंग उपलब्ध नहीं है',
      message:
        'यह ब्राउज़र विंडो माइक नहीं खोल पा रही है। कृपया Chrome में खोलें या टाइप करें।',
      actionLabel: 'फिर कोशिश करें',
    },
  },
  bn: {
    denied: {
      title: 'মাইক্রোফোন অনুমতি বন্ধ আছে',
      message:
        'ব্রাউজারের অ্যাড্রেস বারে Lock বা Mic আইকনে ক্লিক করে "Allow" নির্বাচন করুন, তারপর আবার চেষ্টা করুন।',
      actionLabel: 'আবার চেষ্টা করুন',
    },
    'no-microphone': {
      title: 'কোনো মাইক্রোফোন পাওয়া যায়নি',
      message: 'মাইক বা হেডসেট যুক্ত করে আবার চেষ্টা করুন বা নিচের বোতাম ব্যবহার করুন।',
      actionLabel: 'আবার চেষ্টা করুন',
    },
    unsupported: {
      title: 'এখানে ভয়েস ক্যাপচার চালু নেই',
      message: 'এই ব্রাউজারে অডিও চালু করা যাচ্ছে না। Chrome-এ খুলুন বা টাইপ করুন।',
      actionLabel: 'আবার চেষ্টা করুন',
    },
  },
  mr: {
    denied: {
      title: 'मायक्रोफोन परवानगी बंद आहे',
      message:
        'ब्राउझरच्या अ‍ॅड्रेस बारमधील कुलूप किंवा माइकच्या आयकॉनवर क्लिक करून "परवानगी द्या" निवडा आणि पुन्हा प्रयत्न करा.',
      actionLabel: 'पुन्हा प्रयत्न करा',
    },
    'no-microphone': {
      title: 'मायक्रोफोन सापडला नाही',
      message: 'मायक्रोफोन जोडून पुन्हा प्रयत्न करा किंवा खालील पर्याय वापरा.',
      actionLabel: 'पुन्हा प्रयत्न करा',
    },
    unsupported: {
      title: 'येथे व्हॉइस सुविधा उपलब्ध नाही',
      message: 'हा ब्राउझर मायक्रोफोन सुरू करू शकत नाही. कृपया Chrome मध्ये उघडा.',
      actionLabel: 'पुन्हा प्रयत्न करा',
    },
  },
  te: {
    denied: {
      title: 'మైక్రోఫోన్ అనుమతి నిలిపివేయబడింది',
      message:
        'బ్రౌజర్ అడ్రస్ బార్‌లోని Lock లేదా Mic చిహ్నంపై క్లిక్ చేసి "Allow" ఎంచుకోండి, తర్వాత మళ్ళీ ప్రయత్నించండి.',
      actionLabel: 'మళ్ళీ ప్రయత్నించండి',
    },
    'no-microphone': {
      title: 'మైక్రోఫోన్ కనపడలేదు',
      message: 'దయచేసి మైక్రోఫోన్ కనెక్ట్ చేసి మళ్ళీ ప్రయత్నించండి లేదా క్రింది ఎంపికలను వాడండి.',
      actionLabel: 'మళ్ళీ ప్రయత్నించండి',
    },
    unsupported: {
      title: 'ఇక్కడ వాయిస్ రికార్డింగ్ అందుబాటులో లేదు',
      message: 'ఈ బ్రౌజర్ మైక్ తెరవలేకపోతోంది. దయచేసి Chrome లో తెరవండి.',
      actionLabel: 'మళ్ళీ ప్రయత్నించండి',
    },
  },
  ta: {
    denied: {
      title: 'மைக்ரோஃபோன் அனுமதி நிறுத்தப்பட்டுள்ளது',
      message:
        'உலாவியின் முகவரிப் பட்டையில் உள்ள Lock அல்லது Mic ஐகானை அழுத்தி "Allow" தேர்ந்தெடுத்து மீண்டும் முயற்சிக்கவும்.',
      actionLabel: 'மீண்டும் முயற்சிக்கவும்',
    },
    'no-microphone': {
      title: 'மைக்ரோஃபோன் கண்டறியப்படவில்லை',
      message: 'மைக்ரோஃபோனை இணைத்து மீண்டும் முயற்சிக்கவும் அல்லது கீழே உள்ள பொத்தான்களைப் பயன்படுத்தவும்.',
      actionLabel: 'மீண்டும் முயற்சிக்கவும்',
    },
    unsupported: {
      title: 'இங்கே குரல் பதிவு கிடைக்கவில்லை',
      message: 'இந்த உலாவி சாளரத்தில் மைக் திறக்க முடியவில்லை. Chrome-இல் திறக்கவும்.',
      actionLabel: 'மீண்டும் முயற்சிக்கவும்',
    },
  },
  gu: {
    denied: {
      title: 'માઇક્રોફોન પરવાનગી બંધ છે',
      message:
        'બ્રાઉઝરના એડ્રેસ બારમાં Lock અથવા Mic આઇકન પર ક્લિક કરી "Allow" પસંદ કરો અને ફરી પ્રયાસ કરો.',
      actionLabel: 'ફરી પ્રયાસ કરો',
    },
    'no-microphone': {
      title: 'માઇક્રોફોન મળ્યો નથી',
      message: 'માઇક્રોફોન જોડીને ફરી પ્રયાસ કરો અથવા નીચેના બટનનો ઉપયોગ કરો.',
      actionLabel: 'ફરી પ્રયાસ કરો',
    },
    unsupported: {
      title: 'અહીં વોઇસ કેપ્ચર ઉપલબ્ધ નથી',
      message: 'આ બ્રાઉઝર માઇક્રોફોન ખોલી શકતું નથી. કૃપા કરીને Chrome માં ખોલો.',
      actionLabel: 'ફરી પ્રયાસ કરો',
    },
  },
  kn: {
    denied: {
      title: 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ಸ್ಥಗಿತಗೊಂಡಿದೆ',
      message:
        'ಬ್ರೌಸರ್ ವಿಳಾಸ ಪಟ್ಟಿಯಲ್ಲಿ Lock ಅಥವಾ Mic ಐಕಾನ್ ಒತ್ತಿ "Allow" ಆಯ್ಕೆಮಾಡಿ, ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      actionLabel: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    },
    'no-microphone': {
      title: 'ಮೈಕ್ರೊಫೋನ್ ಪತ್ತೆಯಾಗಿಲ್ಲ',
      message: 'ಮೈಕ್ರೊಫೋನ್ ಸಂಪರ್ಕಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಆಯ್ಕೆಗಳನ್ನು ಬಳಸಿ.',
      actionLabel: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    },
    unsupported: {
      title: 'ಇಲ್ಲಿ ಧ್ವನಿ ಗ್ರಹಿಕೆ ಲಭ್ಯವಿಲ್ಲ',
      message: 'ಈ ಬ್ರೌಸರ್ ಮೈಕ್ ತೆರೆಯಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. Chrome ನಲ್ಲಿ ತೆರೆಯಿರಿ.',
      actionLabel: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    },
  },
  ml: {
    denied: {
      title: 'മൈക്രോഫോൺ അനുമതി തടഞ്ഞിരിക്കുന്നു',
      message:
        'ബ്രൗസർ അഡ്രസ് ബാറിലെ Lock അല്ലെങ്കിൽ Mic ഐക്കണിൽ ക്ലിക്ക് ചെയ്ത് "Allow" തിരഞ്ഞെടുത്ത് വീണ്ടും ശ്രമിക്കുക.',
      actionLabel: 'വീണ്ടും ശ്രമിക്കുക',
    },
    'no-microphone': {
      title: 'മൈക്രോഫോൺ കണ്ടെത്തിയില്ല',
      message: 'മൈക്രോഫോൺ ബന്ധിപ്പിച്ച് വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ താഴെയുള്ള ബട്ടണുകൾ ഉപയോഗിക്കുക.',
      actionLabel: 'വീണ്ടും ശ്രമിക്കുക',
    },
    unsupported: {
      title: 'ഇവിടെ വോയ്‌സ് ക്യാപ്‌ചർ ലഭ്യമല്ല',
      message: 'ഈ ബ്രൗസർ വിൻഡോയിൽ മൈക്ക് തുറക്കാൻ കഴിയുന്നില്ല. Chrome-ൽ തുറക്കുക.',
      actionLabel: 'വീണ്ടും ശ്രമിക്കുക',
    },
  },
  pa: {
    denied: {
      title: 'ਮਾਈਕ੍ਰੋਫੋਨ ਦੀ ਇਜਾਜ਼ਤ ਬੰਦ ਹੈ',
      message:
        'ਬ੍ਰਾਊਜ਼ਰ ਦੇ ਐਡਰੈੱਸ ਬਾਰ ਵਿੱਚ Lock ਜਾਂ Mic ਆਈਕਨ ਦਬਾ ਕੇ "Allow" ਚੁਣੋ ਅਤੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।',
      actionLabel: 'ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ',
    },
    'no-microphone': {
      title: 'ਮਾਈਕ੍ਰੋਫੋਨ ਨਹੀਂ ਮਿਲਿਆ',
      message: 'ਮਾਈਕ੍ਰੋਫੋਨ ਜੋੜ ਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਹੇਠਲੇ ਬਟਨ ਵਰਤੋ।',
      actionLabel: 'ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ',
    },
    unsupported: {
      title: 'ਇੱਥੇ ਵੌਇਸ ਰਿਕਾਰਡਿੰਗ ਉਪਲਬਧ ਨਹੀਂ ਹੈ',
      message: 'ਇਹ ਬ੍ਰਾਊਜ਼ਰ ਮਾਈਕ ਨਹੀਂ ਖੋਲ੍ਹ ਸਕਦਾ। ਕਿਰਪਾ ਕਰਕੇ Chrome ਵਿੱਚ ਖੋਲ੍ਹੋ।',
      actionLabel: 'ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ',
    },
  },
  or: {
    denied: {
      title: 'ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ବନ୍ଦ ଅଛି',
      message:
        'ବ୍ରାଉଜର୍ ଆଡ୍ରେସ୍ ବାର୍‌ରେ Lock କିମ୍ବା Mic ଆଇକନ୍ ଦବାଇ "Allow" ବାଛନ୍ତୁ ଏବଂ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
      actionLabel: 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ',
    },
    'no-microphone': {
      title: 'ମାଇକ୍ରୋଫୋନ୍ ମିଳିଲା ନାହିଁ',
      message: 'ମାଇକ୍ରୋଫୋନ୍ ସଂଯୋଗ କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ତଳ ବଟନ୍ ବ୍ୟବହାର କରନ୍ତୁ।',
      actionLabel: 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ',
    },
    unsupported: {
      title: 'ଏଠାରେ ଭଏସ୍ ରେକର୍ଡିଂ ଉପଲବ୍ଧ ନାହିଁ',
      message: 'ଏହି ବ୍ରାଉଜର୍ ମାଇକ୍ ଖୋଲିପାରୁ ନାହିଁ। ଦୟାକରି Chrome ରେ ଖୋଲନ୍ତୁ।',
      actionLabel: 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ',
    },
  },
};

export function classifyMicPermissionError(err: unknown): MicToastVariant {
  const errName =
    err && typeof err === 'object' && 'name' in err
      ? String((err as { name: string }).name).toLowerCase()
      : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err ?? '').toLowerCase();

  if (
    errName.includes('notfound') ||
    errName.includes('devicesnotfound') ||
    msg.includes('requested device not found')
  ) {
    return 'no-microphone';
  }
  if (
    errName.includes('notallowed') ||
    errName.includes('permissiondenied') ||
    errName.includes('security') ||
    msg.includes('permission') ||
    msg.includes('denied') ||
    msg.includes('dismissed')
  ) {
    return 'denied';
  }
  if (msg.includes('unavailable') || msg.includes('not supported')) {
    return 'unsupported';
  }
  return 'denied';
}

export function getMicPermissionToastCopy(
  language: LanguageCode,
  variant: MicToastVariant
): MicToastCopy {
  const { effective } = resolveLanguageSupport(language);
  const langTable = TOAST_COPY_BY_LANG[effective.code] ?? TOAST_COPY_BY_LANG.en;
  return langTable[variant] ?? TOAST_COPY_BY_LANG.en[variant];
}

/**
 * Turns the short error word from the voice session into a message the person can act on.
 * "not-allowed" -> how to switch the microphone on; "no-microphone" -> connect one;
 * "unavailable in this browser" -> open the page in Chrome. Anything else (for example
 * "no-speech") returns the caller's gentle "could not hear clearly, tap again" text.
 */
export function describeVoiceError(
  language: LanguageCode,
  errorText: string | undefined,
  fallbackText: string
): string {
  const text = (errorText || '').toLowerCase();
  let variant: MicToastVariant | null = null;
  if (text === 'not-allowed' || text === 'service-not-allowed') variant = 'denied';
  else if (text === 'no-microphone') variant = 'no-microphone';
  else if (text.includes('unavailable in this browser') || text.includes('media-devices-unavailable')) {
    variant = 'unsupported';
  }
  if (!variant) return fallbackText;
  const copy = getMicPermissionToastCopy(language, variant);
  return `${copy.title}. ${copy.message}`;
}

export interface UseMicPermissionReturn {
  status: MicPermissionStatus;
  requesting: boolean;
  toast: MicToastState | null;
  requestMicPermission: () => Promise<boolean>;
  dismissToast: () => void;
  showPermissionToast: (variant?: MicToastVariant) => void;
}

export function useMicPermission(language: LanguageCode): UseMicPermissionReturn {
  const [status, setStatus] = useState<MicPermissionStatus>('checking');
  const [requesting, setRequesting] = useState<boolean>(false);
  const [toastVariant, setToastVariant] = useState<MicToastVariant | null>(null);
  const languageRef = useRef(language);
  languageRef.current = language;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      setStatus('unsupported');
      return;
    }

    const hasMedia = typeof navigator.mediaDevices?.getUserMedia === 'function';
    const hasSpeechRec = Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

    if (!hasMedia && !hasSpeechRec) {
      setStatus('unsupported');
      return;
    }

    let permStatusObj: PermissionStatus | null = null;
    let cancelled = false;

    const handleChange = () => {
      if (cancelled || !permStatusObj) return;
      const next = permStatusObj.state as MicPermissionStatus;
      setStatus(next);
      if (next === 'granted') {
        setToastVariant(null);
      } else if (next === 'denied') {
        setToastVariant('denied');
      }
    };

    if (typeof navigator.permissions?.query === 'function') {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((res) => {
          if (cancelled) return;
          permStatusObj = res;
          const initial = res.state as MicPermissionStatus;
          setStatus(initial);
          if (initial === 'denied') {
            setToastVariant('denied');
          }
          res.addEventListener?.('change', handleChange);
        })
        .catch(() => {
          if (!cancelled) setStatus('prompt');
        });
    } else {
      setStatus('prompt');
    }

    return () => {
      cancelled = true;
      permStatusObj?.removeEventListener?.('change', handleChange);
    };
  }, []);

  const showPermissionToast = useCallback((variant: MicToastVariant = 'denied') => {
    setToastVariant(variant);
  }, []);

  const dismissToast = useCallback(() => {
    setToastVariant(null);
  }, []);

  const requestMicPermission = useCallback(async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setStatus('unsupported');
      setToastVariant('unsupported');
      return false;
    }

    setRequesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      setStatus('granted');
      setToastVariant(null);
      return true;
    } catch (err) {
      const variant = classifyMicPermissionError(err);
      setStatus(variant === 'unsupported' ? 'unsupported' : 'denied');
      setToastVariant(variant);
      return false;
    } finally {
      setRequesting(false);
    }
  }, []);

  const toast: MicToastState | null = toastVariant
    ? {
        visible: true,
        variant: toastVariant,
        ...getMicPermissionToastCopy(language, toastVariant),
      }
    : null;

  return {
    status,
    requesting,
    toast,
    requestMicPermission,
    dismissToast,
    showPermissionToast,
  };
}
