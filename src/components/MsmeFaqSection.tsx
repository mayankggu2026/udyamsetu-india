import { menuCopy } from '../data/menuCopy';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  Phone,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EnterpriseProfile,
  LanguageCode,
  StatePolicyRecord,
} from '../types/msme';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import {
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeech,
} from '../utils/speech';

export type FaqCategory = 'All' | 'Registration' | 'Subsidy & Loans' | 'GST & Taxes' | 'Land & NOCs';

interface FaqEntry {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  question: string;
  keywords: string[];
  answer: string;
  actionTip: string;
  officialPortal?: string;
}

interface TranslatedFaqContent {
  question: string;
  answer: string;
  actionTip: string;
}

interface MsmeFaqSectionProps {
  language: LanguageCode;
  statePolicy: StatePolicyRecord;
  profile: EnterpriseProfile;
  onOpenLiveVoice: () => void;
}

const FAQ_CATEGORIES: FaqCategory[] = [
  'All',
  'Registration',
  'Subsidy & Loans',
  'GST & Taxes',
  'Land & NOCs',
];

function buildFaqItems(statePolicy: StatePolicyRecord, profile: EnterpriseProfile): FaqEntry[] {
  const districtLabel = profile.district?.trim() || statePolicy.name;
  return [
    {
      id: 'udyam-registration',
      category: 'Registration',
      question: 'What is Udyam registration, and does it cost anything?',
      keywords: ['udyam', 'msme', 'aadhaar', 'pan', 'free', 'register', 'certificate', 'scam'],
      answer:
        'Udyam Registration is the official, lifelong MSME identity issued by the Ministry of MSME, Government of India. It is completely ₹0 free on the official portal udyamregistration.gov.in using only your Aadhaar, PAN, bank account number, and 5-digit NIC activity code—no paper uploads or middlemen fees are needed. Micro units cover up to ₹2.5 Cr plant & machinery investment (₹10 Cr turnover), Small up to ₹25 Cr (₹100 Cr turnover), and Medium up to ₹125 Cr (₹500 Cr turnover).',
      actionTip:
        'Warning: Never pay private websites ₹1,500–₹5,000 for Udyam; verify the .gov.in URL or visit your nearest CSC / District Industries Centre (DIC).',
      officialPortal: 'https://udyamregistration.gov.in/',
    },
    {
      id: 'claim-subsidy',
      category: 'Subsidy & Loans',
      question: 'How do I claim a Central (PMEGP) or State MSME subsidy?',
      keywords: ['claim', 'subsidy', 'pmegp', 'cis', 'kvic', 'dic', 'margin money', 'apply', 'state'],
      answer: `To claim a subsidy without rejection, follow the strict sequence: First register Udyam and apply online on kviconline.gov.in/pmegpeportal (for PMEGP 15%–35% margin money) or ${statePolicy.nodalPortal} (for ${statePolicy.name} ${statePolicy.policyName} up to ${statePolicy.cisPercentSpecial}% capital subsidy). Wait for bank loan sanction BEFORE paying any machinery advance. Complete mandatory EDP training, receive loan disbursement into vendor accounts, and pass the bank plus ${statePolicy.nodalAgency} physical verification after starting commercial production.`,
      actionTip: `Never buy machinery in cash or before receiving your formal bank sanction letter—doing so disqualifies both PMEGP and ${statePolicy.name} CIS subsidies.`,
      officialPortal: 'https://www.kviconline.gov.in/pmegpeportal/',
    },
    {
      id: 'collateral-free-loan',
      category: 'Subsidy & Loans',
      question: 'Can I get an MSME business loan without property collateral?',
      keywords: ['loan', 'collateral', 'cgtmse', 'mudra', 'bank', 'security', 'guarantee', 'without'],
      answer:
        'Yes. Under the CGTMSE scheme, banks grant collateral-free term loans and working capital up to ₹5 Crore with 75% to 85% credit guarantee cover (up to 90% for Women, SC/ST, and Micro units). For smaller capital needs up to ₹10–20 Lakhs, Pradhan Mantri MUDRA Yojana offers collateral-free loans across Shishu, Kishor, and Tarun categories via PSB, Regional Rural Banks, and NBFCs using your Bankable DPR and Udyam Certificate.',
      actionTip:
        'Prepare a Nayak Committee & DSCR-verified DPR in Step 03 and carry your Udyam number when meeting your district Lead Bank / SIDBI branch.',
      officialPortal: 'https://www.cgtmse.in/',
    },
    {
      id: 'gst-registration',
      category: 'GST & Taxes',
      question: 'When is GST registration mandatory, and how do I apply?',
      keywords: ['gst', 'gstin', 'tax', 'turnover', 'threshold', 'trn', 'arn', '40 lakh', '20 lakh'],
      answer:
        'GST registration is mandatory once annual aggregate turnover crosses ₹40 Lakhs for goods (₹20 Lakhs for services; ₹20L/₹10L in North-East & Hill states), OR from Day 1 if you sell interstate, supply on e-commerce marketplaces, or bill B2B corporate buyers. Apply free at gst.gov.in using PAN, Aadhaar OTP, bank proof, and premises rent agreement plus landlord NOC to generate a TRN and submit Part-B for your ARN and GSTIN in 3–7 working days.',
      actionTip: `${statePolicy.name} offers ${statePolicy.sgstReimbursementPercent}% Net SGST reimbursement for ${statePolicy.sgstYears} years—having an active GSTIN lets you claim machinery Input Tax Credit and state SGST refunds.`,
      officialPortal: 'https://www.gst.gov.in/',
    },
    {
      id: 'land-clu-rent',
      category: 'Land & NOCs',
      question: 'Can I start my unit on agricultural land or a rented shop?',
      keywords: ['land', 'clu', 'na', 'agricultural', 'rent', 'shed', 'industrial', 'shop', 'premises'],
      answer: `You cannot legally run a manufacturing factory on raw agricultural land without securing NA (Non-Agricultural) / CLU (Change of Land Use) conversion from the ${districtLabel} Tehsildar or Revenue Authority. Alternatively, choose a pre-approved industrial plot inside ${statePolicy.industrialParkName}, or start clean/service/micro units in a commercial rented shop backed by an 11-month notarized Rent Agreement, latest electricity bill, and signed Landlord NOC.`,
      actionTip: `${statePolicy.name} provides ${statePolicy.landShedRebatePercent}% industrial land/shed rebate and ${statePolicy.stampDutyExemptionPercent}% stamp duty exemption on approved industrial leases.`,
    },
    {
      id: 'required-nocs',
      category: 'Land & NOCs',
      question: 'Which NOCs (Pollution, FSSAI, Fire) are needed before opening?',
      keywords: ['noc', 'pollution', 'spcb', 'cte', 'cto', 'fssai', 'fire', 'license', 'clearance'],
      answer:
        'Every unit must check its Pollution Board (SPCB) category first: White category units only submit an online intimation, while Green/Orange units must obtain Consent to Establish (CTE) before installing machinery and Consent to Operate (CTO) before production. Food, masala, dairy, or cold-storage businesses require FSSAI Registration (turnover ≤ ₹12L) or State License (> ₹12L). Urban commercial units also obtain a Shop & Establishment license and Fire NOC where applicable.',
      actionTip:
        'Apply via your State Single Window portal or district DIC before machinery commissioning so bank disbursement is never held up.',
    },
    {
      id: 'day1-sequence',
      category: 'Registration',
      question: 'What is the exact Day-1 to Day-45 order of steps to follow?',
      keywords: ['order', 'sequence', 'day 1', 'steps', 'start', 'first', 'chronological', 'bank account'],
      answer:
        'Follow five steps in order: 1) Finalize firm structure, business PAN, and open a dedicated Business Current Account (zero cash mixing). 2) File FREE Udyam Registration with your exact 5-digit NIC-2008 code. 3) Finalize shed/land proof (NA/CLU or Rent Agreement + Landlord NOC) and apply for GSTIN plus SPCB CTE/FSSAI. 4) Submit your Bankable DPR and PMEGP/State subsidy application online. 5) Obtain the formal Bank Sanction Letter BEFORE paying machinery suppliers.',
      actionTip:
        'Use the interactive Day 1 to Day 45 checklist right above in Step 01 to tick off and save each milestone.',
    },
    {
      id: 'post-setup-benefits',
      category: 'Subsidy & Loans',
      question: 'What benefits do I get after registering my MSME?',
      keywords: ['benefits', 'gem', 'treds', 'samadhaan', '45 day', 'trademark', 'patent', 'zed', 'payment'],
      answer:
        'Once registered on Udyam, you unlock GeM public procurement preference (25% mandatory government PSU buying quota with zero Earnest Money Deposit), legal protection under the 45-day buyer payment rule via MSME Samadhaan & TReDS invoice discounting (with 3x RBI bank rate interest on overdue B2B invoices), a 50% Trademark and 80% Patent fee rebate, and 100% subsidy on ZED Bronze quality certification.',
      actionTip:
        'Onboard onto gem.gov.in and treds.in within your first month after Udyam activation.',
      officialPortal: 'https://gem.gov.in/',
    },
  ];
}

export const MsmeFaqSection: React.FC<MsmeFaqSectionProps> = ({
  language,
  statePolicy,
  profile,
  onOpenLiveVoice,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);
  const voiceSupported = isVoiceInputSupported();

  const faqItems = useMemo(
    () => buildFaqItems(statePolicy, profile),
    [statePolicy, profile]
  );

  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>('udyam-registration');
  const [autoSpeakOnTap, setAutoSpeakOnTap] = useState(true);
  const [speakingFaqId, setSpeakingFaqId] = useState<string | null>(null);
  const [isListeningFaq, setIsListeningFaq] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  // Translation cache & live AI answer for custom spoken/typed questions
  const [translatedMap, setTranslatedMap] = useState<Record<string, TranslatedFaqContent>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [customAiQuestion, setCustomAiQuestion] = useState<string | null>(null);
  const [customAiAnswer, setCustomAiAnswer] = useState<string | null>(null);
  const [customAiLoading, setCustomAiLoading] = useState(false);

  const stopVoiceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopVoiceRef.current?.();
      stopSpeech();
    };
  }, []);

  // Filtered FAQs based on category and keyword search
  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faqItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = [
        item.question,
        item.answer,
        item.actionTip,
        item.category,
        ...item.keywords,
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(q)) return true;
      const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
      return tokens.some((token) => haystack.includes(token));
    });
  }, [faqItems, selectedCategory, searchQuery]);

  const speakFaqContent = (id: string, textToSpeak: string) => {
    speakText(
      textToSpeak,
      langInfo.speechLang,
      () => setSpeakingFaqId(id),
      () => setSpeakingFaqId((prev) => (prev === id ? null : prev))
    );
  };

  const getTranslationKey = (id: string) => `${id}::${language}::${statePolicy.code}`;

  const resolveAndMaybeSpeakFaq = async (item: FaqEntry, shouldSpeak: boolean) => {
    if (language === 'en') {
      if (shouldSpeak) {
        speakFaqContent(item.id, `${item.question} ${item.answer} ${item.actionTip}`);
      }
      return;
    }

    const cacheKey = getTranslationKey(item.id);
    const cached = translatedMap[cacheKey];
    if (cached) {
      if (shouldSpeak) {
        speakFaqContent(item.id, `${cached.question} ${cached.answer} ${cached.actionTip}`);
      }
      return;
    }

    setTranslatingId(item.id);
    try {
      const res = await fetch('/api/ai/translate-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cacheKey: `faq-${item.id}-${statePolicy.code}`,
          targetLanguageCode: language,
          targetLanguageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          title: item.question,
          summary: item.answer,
          items: [item.actionTip],
        }),
      });
      const data = await res.json();
      const translated: TranslatedFaqContent = {
        question: data.title || item.question,
        answer: data.summary || item.answer,
        actionTip: Array.isArray(data.items) && data.items[0] ? data.items[0] : item.actionTip,
      };
      setTranslatedMap((prev) => ({ ...prev, [cacheKey]: translated }));
      if (shouldSpeak) {
        speakFaqContent(
          item.id,
          `${translated.question} ${translated.answer} ${translated.actionTip}`
        );
      }
    } catch {
      if (shouldSpeak) {
        speakFaqContent(item.id, `${item.question} ${item.answer} ${item.actionTip}`);
      }
    } finally {
      setTranslatingId((prev) => (prev === item.id ? null : prev));
    }
  };

  const handleTapFaq = (item: FaqEntry) => {
    const isOpening = expandedId !== item.id;
    if (!isOpening) {
      if (speakingFaqId === item.id) {
        stopSpeech();
        setSpeakingFaqId(null);
      }
      setExpandedId(null);
      return;
    }

    setExpandedId(item.id);
    void resolveAndMaybeSpeakFaq(item, autoSpeakOnTap);
  };

  const handleManualListenToggle = (
    e: React.MouseEvent,
    item: FaqEntry
  ) => {
    e.stopPropagation();
    if (speakingFaqId === item.id) {
      stopSpeech();
      setSpeakingFaqId(null);
      return;
    }
    setExpandedId(item.id);
    void resolveAndMaybeSpeakFaq(item, true);
  };

  const askCustomAiQuestion = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setCustomAiQuestion(trimmed);
    setCustomAiLoading(true);
    setCustomAiAnswer(null);

    try {
      const res = await fetch('/api/ai/advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          languageCode: language,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          profile,
          statePolicy,
          stackingSummary: {},
        }),
      });
      const data = await res.json();
      const answerText =
        data.answer ||
        `For ${statePolicy.name}, verify ${trimmed} on ${statePolicy.nodalPortal} or visit your district DIC.`;
      setCustomAiAnswer(answerText);
      if (autoSpeakOnTap) {
        speakFaqContent('custom-ai-faq', answerText);
      }
    } catch {
      const fallbackText = `Visit ${statePolicy.nodalAgency} (${statePolicy.nodalPortal}) or tap Talk to Live Voice Advisor for live assistance on "${trimmed}".`;
      setCustomAiAnswer(fallbackText);
      if (autoSpeakOnTap) {
        speakFaqContent('custom-ai-faq', fallbackText);
      }
    } finally {
      setCustomAiLoading(false);
    }
  };

  const handleVoiceFaqQuery = () => {
    if (isListeningFaq) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setIsListeningFaq(false);
      return;
    }

    if (!voiceSupported) {
      setVoiceFeedback(
        'Browser speech recognition is unavailable here. Type your question below or tap Talk to Live Voice Advisor.'
      );
      return;
    }

    stopSpeech();
    setSpeakingFaqId(null);
    setIsListeningFaq(true);
    setVoiceFeedback(`Listening in ${langInfo.englishName} (${langInfo.nativeName})... Ask any MSME question.`);

    stopVoiceRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setSearchQuery(transcript);
        setSelectedCategory('All');
        setVoiceFeedback(`Asked: "${transcript}"`);

        const qLower = transcript.toLowerCase();
        const words = qLower.split(/\s+/).filter((w) => w.length >= 3);
        let bestMatch: { item: FaqEntry; score: number } | null = null;
        for (const item of faqItems) {
          const text = [item.question, item.answer, ...item.keywords].join(' ').toLowerCase();
          let score = 0;
          for (const kw of item.keywords) {
            if (qLower.includes(kw)) score += 3;
          }
          for (const w of words) {
            if (text.includes(w)) score += 1;
          }
          if (!bestMatch || score > bestMatch.score) {
            bestMatch = { item, score };
          }
        }

        if (bestMatch && bestMatch.score >= 3) {
          setCustomAiQuestion(null);
          setCustomAiAnswer(null);
          setExpandedId(bestMatch.item.id);
          void resolveAndMaybeSpeakFaq(bestMatch.item, true);
        } else {
          void askCustomAiQuestion(transcript);
        }
      },
      () => {
        setIsListeningFaq(false);
        stopVoiceRef.current = null;
      },
      (err) => {
        setIsListeningFaq(false);
        stopVoiceRef.current = null;
        if (err === 'not-allowed') {
          setVoiceFeedback('Microphone access denied. Allow mic permissions or type your question.');
        } else {
          setVoiceFeedback(`Voice capture ended (${err}). Type your question or try again.`);
        }
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME founder FAQ question',
        onInterim: (interim) => setVoiceFeedback(interim),
        onPhaseChange: (phase) => {
          if (phase === 'recording-fallback') setVoiceFeedback(ui.recordingFallback);
          if (phase === 'transcribing') setVoiceFeedback(ui.transcribing);
        },
      }
    );
  };

  return (
    <section
      aria-labelledby="msme-faq-heading"
      dir={langInfo.rtl ? 'rtl' : 'ltr'}
      className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-stone-200">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2A4A]">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>
              Founder Helpdesk · {statePolicy.name} · {langInfo.nativeName}
            </span>
          </div>
          <h3 id="msme-faq-heading" className="font-display text-base sm:text-lg font-bold text-slate-900">
            {ui.faqHeading}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
            Tap any common question below to read and hear the step-by-step rule, or ask your own question by voice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = !autoSpeakOnTap;
              setAutoSpeakOnTap(next);
              if (!next) {
                stopSpeech();
                setSpeakingFaqId(null);
              }
            }}
            aria-pressed={autoSpeakOnTap}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              autoSpeakOnTap
                ? 'bg-emerald-50 border-emerald-300 text-[#15803D]'
                : 'bg-[#F8F7F4] border-stone-200 text-slate-600'
            }`}
          >
            {autoSpeakOnTap ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Auto-Speak on Tap: {autoSpeakOnTap ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleVoiceFaqQuery}
            aria-pressed={isListeningFaq}
            className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isListeningFaq
                ? 'bg-[#B91C1C] text-white animate-pulse'
                : 'bg-[#15803D] hover:bg-[#166534] text-white'
            }`}
          >
            {isListeningFaq ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isListeningFaq ? 'Listening...' : `Ask by Voice (${langInfo.nativeName})`}</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F8F7F4] border border-stone-200 rounded-lg">
          {FAQ_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`min-h-[34px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === category
                  ? 'bg-white text-[#0F2A4A] shadow-sm border border-stone-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchQuery.trim()) {
              void askCustomAiQuestion(searchQuery);
            }
          }}
          className="flex items-center gap-2 flex-1 md:max-w-md"
        >
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Udyam, subsidy, GST, NOC, loan..."
              aria-label="Search MSME Frequently Asked Questions"
              className="w-full h-10 pl-8 pr-3 text-xs bg-[#F8F7F4] border border-stone-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
            />
          </div>
          {searchQuery.trim() && (
            <button
              type="submit"
              disabled={customAiLoading}
              className="min-h-[40px] px-3 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          )}
        </form>
      </div>

      {/* Live Voice Feedback */}
      {voiceFeedback && (
        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs text-slate-800 flex items-center justify-between gap-2">
          <span>{voiceFeedback}</span>
          <button
            type="button"
            onClick={() => setVoiceFeedback(null)}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {menuCopy(language).dismiss}
          </button>
        </div>
      )}

      {/* Custom Spoken/Typed AI Answer Panel */}
      {(customAiLoading || customAiAnswer) && (
        <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#0F2A4A]">
              Instant Voice Answer for &ldquo;{customAiQuestion}&rdquo;
            </div>
            {customAiAnswer && (
              <button
                type="button"
                onClick={() => {
                  if (speakingFaqId === 'custom-ai-faq') {
                    stopSpeech();
                    setSpeakingFaqId(null);
                  } else {
                    speakFaqContent('custom-ai-faq', customAiAnswer);
                  }
                }}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#0F2A4A] flex items-center gap-1.5 cursor-pointer"
              >
                {speakingFaqId === 'custom-ai-faq' ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>{ui.stopAudio}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>{ui.listen}</span>
                  </>
                )}
              </button>
            )}
          </div>
          {customAiLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-600 py-1">
              <Loader2 className="w-4 h-4 animate-spin text-[#0F2A4A]" />
              <span>Preparing grounded MSME answer in {langInfo.nativeName}...</span>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {customAiAnswer}
            </p>
          )}
        </div>
      )}

      {/* FAQ Accordion List */}
      {filteredFaqs.length === 0 ? (
        <div className="p-5 rounded-xl bg-[#F8F7F4] border border-stone-200 text-center space-y-3">
          <p className="text-xs sm:text-sm text-slate-700">
            No preset FAQ matched &ldquo;{searchQuery}&rdquo;. Get an instant state-verified answer from the Advisor.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void askCustomAiQuestion(searchQuery)}
              disabled={customAiLoading}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Get Instant Voice Answer</span>
            </button>
            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#0F2A4A] flex items-center gap-1.5 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Talk to Live Voice Advisor</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
          {filteredFaqs.map((item) => {
            const isOpen = expandedId === item.id;
            const isSpeaking = speakingFaqId === item.id;
            const isTranslating = translatingId === item.id;
            const translated = language !== 'en' ? translatedMap[getTranslationKey(item.id)] : undefined;
            const displayQuestion = translated?.question || item.question;
            const displayAnswer = translated?.answer || item.answer;
            const displayTip = translated?.actionTip || item.actionTip;

            return (
              <div key={item.id} className={isOpen ? 'bg-[#F8F7F4]' : 'bg-white'}>
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F8F7F4] transition-colors">
                  <button
                    type="button"
                    onClick={() => handleTapFaq(item)}
                    aria-expanded={isOpen}
                    className="flex-1 text-left cursor-pointer space-y-1 min-w-0"
                  >
                    <div className="text-[11px] font-medium text-slate-500">
                      {item.category}
                      {language !== 'en' && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{langInfo.nativeName} Voice Ready</span>
                        </>
                      )}
                    </div>
                    <div className="text-sm font-bold text-[#0F2A4A] leading-snug">
                      {displayQuestion}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleManualListenToggle(e, item)}
                      aria-label={isSpeaking ? `Stop audio for ${item.question}` : `Listen to answer for ${item.question}`}
                      className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        isSpeaking
                          ? 'bg-red-50 border-red-200 text-[#B91C1C]'
                          : 'bg-white border-stone-200 text-[#0F2A4A] hover:bg-stone-50'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>{ui.stopAudio}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>{ui.listen}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTapFaq(item)}
                      aria-label={isOpen ? 'Collapse answer' : 'Expand answer'}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 space-y-3 border-t border-stone-200/70">
                    {isTranslating && (
                      <div className="flex items-center gap-2 text-xs text-slate-600 pt-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F2A4A]" />
                        <span>Translating &amp; queuing voice in {langInfo.nativeName}...</span>
                      </div>
                    )}
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">
                      {displayAnswer}
                    </p>
                    <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-950 leading-relaxed">
                      <span className="font-bold">Founder Safeguard: </span>
                      {displayTip}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      {item.officialPortal ? (
                        <a
                          href={item.officialPortal}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#0F2A4A] hover:underline"
                        >
                          Official Government Portal →
                        </a>
                      ) : (
                        <span className="text-slate-500">
                          Verified for {statePolicy.name} ({statePolicy.nodalAgency})
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={onOpenLiveVoice}
                        className="font-semibold text-[#15803D] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Ask follow-up in 2-Way Voice</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
