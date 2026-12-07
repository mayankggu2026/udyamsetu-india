import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  IndianRupee,
  Loader2,
  MapPin,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ActiveModule,
  ApplicantCategory,
  EnterpriseOwnership,
  EnterpriseProfile,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
  DprFinancialSummary,
} from '../types/msme';
import {
  getLanguageInfo,
  resolveLanguageSupport,
  SUPPORTED_LANGUAGES,
} from '../data/languages';
import {
  DEFAULT_SCHEME_RULES,
  getGstThresholdForState,
  INDICATIVE_VERIFY_NOTICE,
  SchemeRuleParameters,
} from '../data/schemeRules';
import {
  getVoiceHomeCopy,
  JUDGE_DEMO_ADVISOR_QUESTION_EN,
  JUDGE_DEMO_ADVISOR_QUESTION_MR,
  JUDGE_DEMO_IDEA_SPEECH_MR,
  JUDGE_DEMO_PROFILE,
  OFFICIAL_PORTAL_SOURCES,
  VOICE_HOME_LANGUAGE_ORDER,
} from '../data/voiceHomeCopy';
import { getTopHeroPositioningCopy } from '../utils/simpleVoiceHelpers';
import {
  canSpeakLanguageOnDevice,
  speakText,
  startResilientVoiceInput,
  stopSpeech,
  VoiceInputPhase,
  VoiceSessionHandle,
} from '../utils/speech';
import { parseProfileVoiceCommand, STATE_ALIASES } from '../utils/voiceProfileParser';
import { detectBusinessKind, getBusinessKind, pickLang3 } from '../data/businessLicences';
import {
  freshGuidedProfile,
  parseSpokenAmountLakhs,
  resolvePlaceFromCity,
} from '../utils/guidedFlowHelpers';
import { buildSafeAdvisorFallback } from '../utils/advisorRules';

interface VoiceHomeScreenProps {
  profile: EnterpriseProfile;
  onChangeProfile: (updated: EnterpriseProfile) => void;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  dpr: DprFinancialSummary;
  schemeRules: SchemeRuleParameters;
  language: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  onOpenDetailModule: (mod: ActiveModule) => void;
  demoTriggerCount?: number;
}

type HomeStep = 1 | 2 | 3 | 4 | 5;

const QUICK_PLACES: Array<{ label: string; district: string; stateCode: string }> = [
  { label: 'Kolhapur, Maharashtra', district: 'Kolhapur', stateCode: 'MH' },
  { label: 'Indore, Madhya Pradesh', district: 'Indore', stateCode: 'MP' },
  { label: 'Patna, Bihar', district: 'Patna', stateCode: 'BR' },
  { label: 'Surat, Gujarat', district: 'Surat', stateCode: 'GJ' },
  { label: 'Jaipur, Rajasthan', district: 'Jaipur', stateCode: 'RJ' },
  { label: 'Coimbatore, Tamil Nadu', district: 'Coimbatore', stateCode: 'TN' },
];

const QUICK_BUDGETS = [10, 20, 25, 40, 50];

const QUICK_OWNERS: Array<{
  label: string;
  category: ApplicantCategory;
  ownership: EnterpriseOwnership;
}> = [
  { label: 'Woman Entrepreneur', category: 'Women-Owned (>=51%)', ownership: 'Proprietorship' },
  { label: 'General (Individual)', category: 'General', ownership: 'Proprietorship' },
  { label: 'SC / ST Entrepreneur', category: 'SC', ownership: 'Proprietorship' },
  { label: 'SHG / FPO / Women Group', category: 'SHG / FPO / Cooperative', ownership: 'SHG / FPO / Cooperative' },
  { label: 'Private Limited / LLP', category: 'General', ownership: 'Private Limited Company' },
];

const DEMO_STAGE_DURATIONS_MS = [10000, 7500, 7500, 8000, 8000, 7000, 12000]; // Total = 60,000ms (60s)

// Hint inside the typing box, in the user's language (machine-written; a native speaker should review).
const IDEA_PLACEHOLDER: Record<string, string> = {
  en: 'e.g. Flour & spice mill, tailoring shop, dairy...',
  hi: 'जैसे: आटा चक्की, सिलाई की दुकान, डेयरी...',
  mr: 'उदा. पिठाची गिरणी, शिवणकाम, दुग्धव्यवसाय...',
  bn: 'যেমন: আটার কল, দর্জির দোকান, ডেয়ারি...',
  te: 'ఉదా: పిండి మిల్లు, టైలరింగ్ షాప్, డెయిరీ...',
  ta: 'எ.கா. மாவு மில், தையல் கடை, பால் பண்ணை...',
  gu: 'જેમ કે: લોટની ચક્કી, સિલાઈ દુકાન, ડેરી...',
  kn: 'ಉದಾ: ಹಿಟ್ಟಿನ ಗಿರಣಿ, ಹೊಲಿಗೆ ಅಂಗಡಿ, ಡೈರಿ...',
  ml: 'ഉദാ: മാവ് മിൽ, തയ്യൽ കട, ഡയറി...',
  pa: 'ਜਿਵੇਂ: ਆਟਾ ਚੱਕੀ, ਸਿਲਾਈ ਦੀ ਦੁਕਾਨ, ਡੇਅਰੀ...',
  or: 'ଯଥା: ଆଟା କଳ, ସିଲେଇ ଦୋକାନ, ଡେରି...',
};

export const VoiceHomeScreen: React.FC<VoiceHomeScreenProps> = ({
  profile,
  onChangeProfile,
  statePolicy,
  stacking,
  dpr,
  schemeRules = DEFAULT_SCHEME_RULES,
  language,
  onSelectLanguage,
  onOpenDetailModule,
  demoTriggerCount = 0,
}) => {
  const copy = useMemo(() => getVoiceHomeCopy(language), [language]);
  const langSupport = resolveLanguageSupport(language);
  const topHero = useMemo(
    () => getTopHeroPositioningCopy(langSupport.effective.code),
    [langSupport.effective.code]
  );

  const orderedLanguages = useMemo(
    () =>
      VOICE_HOME_LANGUAGE_ORDER.map((code) =>
        SUPPORTED_LANGUAGES.find((l) => l.code === code)
      ).filter((l): l is NonNullable<typeof l> => Boolean(l)),
    []
  );

  const [step, setStep] = useState<HomeStep>(1);
  const [spokenIdea, setSpokenIdea] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [showTextFallback, setShowTextFallback] = useState<boolean>(false);

  // Voice capture states
  const [voicePhase, setVoicePhase] = useState<VoiceInputPhase>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voiceSessionRef = useRef<VoiceSessionHandle | null>(null);

  // Card TTS state
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);

  // Live advisor question state (Step 5 + Judge Demo)
  const [advisorQuestion, setAdvisorQuestion] = useState<string>('');
  const [advisorAnswer, setAdvisorAnswer] = useState<string | null>(null);
  const [advisorSource, setAdvisorSource] = useState<string | null>(null);
  const [advisorLoading, setAdvisorLoading] = useState<boolean>(false);
  const [advisorNotice, setAdvisorNotice] = useState<string | null>(null);

  // 60-second Judge Demo state
  const [demoActive, setDemoActive] = useState<boolean>(false);
  const [demoPaused, setDemoPaused] = useState<boolean>(false);
  const [demoStage, setDemoStage] = useState<number>(0); // 0..6
  const [demoSecondsLeft, setDemoSecondsLeft] = useState<number>(60);
  const demoTimerRef = useRef<number | null>(null);
  const demoCountdownRef = useRef<number | null>(null);
  const lastTriggerRef = useRef<number>(demoTriggerCount);

  const gstInfo = useMemo(
    () => getGstThresholdForState(statePolicy.code, schemeRules),
    [statePolicy.code, schemeRules]
  );

  const totalBudgetLakhs = Number(
    (profile.fixedCapexLakhs + profile.workingCapitalLakhs).toFixed(2)
  );

  const stopActiveVoice = useCallback(() => {
    voiceSessionRef.current?.cancel();
    voiceSessionRef.current = null;
    setVoicePhase('idle');
  }, []);

  const clearDemoTimers = useCallback(() => {
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    if (demoCountdownRef.current !== null) {
      window.clearInterval(demoCountdownRef.current);
      demoCountdownRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopActiveVoice();
      stopSpeech();
      clearDemoTimers();
    };
  }, [stopActiveVoice, clearDemoTimers]);

  const speakCardAloud = useCallback(
    (cardId: string, text: string, overrideSpeechLang?: string) => {
      if (speakingCardId === cardId) {
        stopSpeech();
        setSpeakingCardId(null);
        return;
      }
      stopSpeech();
      const targetLang = overrideSpeechLang || langSupport.requested.speechLang;
      speakText(
        text,
        targetLang,
        () => setSpeakingCardId(cardId),
        () => setSpeakingCardId((prev) => (prev === cardId ? null : prev))
      );
    },
    [speakingCardId, langSupport.requested.speechLang]
  );

  // Live Advisor Query with 8s timeout + deterministic offline fallback (Task 8)
  const runLiveAdvisorQuestion = useCallback(
    async (
      questionText: string,
      opts?: {
        overrideProfile?: EnterpriseProfile;
        overrideLangCode?: LanguageCode;
        speakResult?: boolean;
      }
    ) => {
      const q = questionText.trim();
      if (!q) return;

      const activeProfile = opts?.overrideProfile ?? profile;
      const activeLangCode = opts?.overrideLangCode ?? language;
      const activeLangInfo = getLanguageInfo(activeLangCode);

      setAdvisorLoading(true);
      setAdvisorNotice(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);

      const stackingSummary = {
        centralCapitalSubsidyLakhs: stacking.centralCapitalSubsidyLakhs,
        stateCapitalSubsidyLakhs: stacking.stateCapitalSubsidyLakhs,
        effectiveCapitalSubsidyLakhs: stacking.effectiveCapitalSubsidyLakhs,
        totalFiveYearRevenueBenefitLakhs: stacking.totalFiveYearRevenueBenefitLakhs,
        totalBankExposureLakhs: stacking.totalBankExposureLakhs,
        ownEquityLakhs: stacking.ownEquityLakhs,
        promoterContributionPercent: stacking.promoterContributionPercent,
        cgtmseCoveragePercent: stacking.cgtmseCoveragePercent,
        nominalMonthlyEmiInr: stacking.nominalMonthlyEmiInr,
        effectiveMonthlyEmiInr: stacking.effectiveMonthlyEmiInr,
      };

      try {
        const res = await fetch('/api/ai/advisory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            question: q,
            profile: activeProfile,
            statePolicy,
            stackingSummary,
            schemeRules,
            languageCode: activeLangCode,
            languageName: activeLangInfo.englishName,
            nativeName: activeLangInfo.nativeName,
            script: activeLangInfo.script,
          }),
        });
        window.clearTimeout(timeoutId);
        const data = await res.json();
        if (!res.ok || !data.answer) {
          throw new Error(data.error || 'Advisor unavailable');
        }
        setAdvisorAnswer(data.answer);
        setAdvisorSource(data.source || 'rule-engine');
        if (opts?.speakResult) {
          const shortReadout = String(data.answer).split('\n').slice(0, 3).join(' ');
          speakText(shortReadout, activeLangInfo.speechLang);
        }
      } catch {
        window.clearTimeout(timeoutId);
        const safeFallback = buildSafeAdvisorFallback({
          question: q,
          profile: activeProfile,
          statePolicy,
          stackingSummary,
          schemeRules,
        });
        setAdvisorAnswer(safeFallback);
        setAdvisorSource('offline-rule-engine');
        setAdvisorNotice(copy.friendlyNetworkError);
        if (opts?.speakResult) {
          const shortReadout = safeFallback.split('\n').slice(0, 2).join(' ');
          speakText(shortReadout, activeLangInfo.speechLang);
        }
      } finally {
        setAdvisorLoading(false);
      }
    },
    [profile, language, statePolicy, stacking, schemeRules, copy.friendlyNetworkError]
  );

  // Does this device have a voice that can read the selected language aloud?
  const [deviceCanSpeak, setDeviceCanSpeak] = useState(true);
  useEffect(() => {
    const check = () =>
      setDeviceCanSpeak(canSpeakLanguageOnDevice(langSupport.requested.speechLang));
    check();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.addEventListener?.('voiceschanged', check);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', check);
  }, [langSupport.requested.speechLang]);

  // Parse spoken/typed answer for steps 1-4 and advance
  const handleStepInput = useCallback(
    (rawText: string, currentStep: HomeStep) => {
      const text = rawText.trim();
      if (!text) return;

      setVoiceError(null);
      setTextInput('');

      // Step 1 starts a real user's journey: clear the demo founder's details
      // (name, existing Udyam/GSTIN, category, sector) so they are never inherited.
      const baseProfile = currentStep === 1 ? freshGuidedProfile(profile) : profile;
      const parsed = parseProfileVoiceCommand(text, baseProfile);
      const nextProfile: EnterpriseProfile = {
        ...parsed.updatedProfile,
      };

      if (currentStep === 1) {
        setSpokenIdea(text);
        // Use the business the person named to pick the sector (drives subsidies and licences).
        const heardKind = getBusinessKind(detectBusinessKind(text, nextProfile.sector));
        if (heardKind.sectorHint) {
          nextProfile.sector = heardKind.sectorHint;
        }
        if (!nextProfile.enterpriseName) {
          nextProfile.enterpriseName = text.slice(0, 56);
        }
        const ideaPlace = resolvePlaceFromCity(text);
        if (ideaPlace.isVillage) {
          nextProfile.zone = 'Rural';
        }
        onChangeProfile(nextProfile);
        setStep(2);
        speakText(copy.qPlaceTitle, langSupport.requested.speechLang);
        return;
      }

      if (currentStep === 2) {
        // Also check direct state alias match
        const lower = text.toLowerCase();
        let stateFound = false;
        for (const [stateCodeKey, aliases] of Object.entries(STATE_ALIASES)) {
          if (aliases.some((alias) => lower.includes(alias.toLowerCase()))) {
            nextProfile.stateCode = stateCodeKey;
            stateFound = true;
            break;
          }
        }
        // Most people say a city ("Lucknow"), not a state: map it to its state.
        const place = resolvePlaceFromCity(text);
        if (!stateFound && place.stateCode) {
          nextProfile.stateCode = place.stateCode;
          stateFound = true;
        }
        if (!stateFound && nextProfile.stateCode === profile.stateCode) {
          // Never guess the state silently: subsidies depend on it. Ask again.
          setVoiceError(copy.qPlaceHint);
          speakText(copy.qPlaceHint, langSupport.requested.speechLang);
          return;
        }
        if (place.isVillage) {
          nextProfile.zone = 'Rural';
        } else if (place.district && profile.zone !== 'Rural') {
          // Keep "Rural" if the user already said "village" in their idea.
          nextProfile.zone = 'Urban / Metro';
        }
        if (place.district) {
          nextProfile.district = place.district;
        } else if (nextProfile.district === profile.district && text.length >= 2) {
          const firstToken = text.split(/[,\-]/)[0]?.trim();
          if (firstToken && firstToken.length <= 30) {
            nextProfile.district = firstToken;
          }
        }
        onChangeProfile(nextProfile);
        setStep(3);
        speakText(copy.qBudgetTitle, langSupport.requested.speechLang);
        return;
      }

      if (currentStep === 3) {
        // Total budget in any spoken form: "25 lakh", "dus lakh", "15 लाख", "1.5 crore", "50 hazar".
        const val = parseSpokenAmountLakhs(text);
        if (val === null || !Number.isFinite(val) || val < 0.1 || val > 5000) {
          // No usable amount heard: ask again instead of keeping an old value.
          setVoiceError(copy.qBudgetHint);
          speakText(copy.qBudgetHint, langSupport.requested.speechLang);
          return;
        }
        nextProfile.fixedCapexLakhs = Number((val * 0.8).toFixed(2));
        nextProfile.workingCapitalLakhs = Number((val * 0.2).toFixed(2));
        nextProfile.projectedYear1SalesLakhs = Math.max(1, Number((val * 2.4).toFixed(0)));
        onChangeProfile(nextProfile);
        setStep(4);
        speakText(copy.qOwnerTitle, langSupport.requested.speechLang);
        return;
      }

      if (currentStep === 4) {
        const lower = text.toLowerCase();
        if (/woman|women|female|lady|mahila|aurat|महिला|औरत|স্ত্রী|মহিলা|নারী|மகளிர்|பெண்|మహిళ|महिळ|મહિલા|ಮಹಿಳ|വനിത|സ്ത്രീ|ਮਹਿਲਾ|ਔਰਤ|ମହିଳା/i.test(lower)) {
          nextProfile.category = 'Women-Owned (>=51%)';
        } else if (/shg|fpo|group|समूह|बचत|गट|coop/i.test(lower)) {
          nextProfile.category = 'SHG / FPO / Cooperative';
          nextProfile.ownership = 'SHG / FPO / Cooperative';
        } else if (/\bsc\b|scheduled caste/i.test(lower)) {
          nextProfile.category = 'SC';
        } else if (/\bst\b|tribal|adivasi/i.test(lower)) {
          nextProfile.category = 'ST';
        } else if (/pvt|private|company|llp/i.test(lower)) {
          nextProfile.ownership = 'Private Limited Company';
        }
        onChangeProfile(nextProfile);
        setStep(5);
      }
    },
    [profile, onChangeProfile, copy.qPlaceTitle, copy.qBudgetTitle, copy.qOwnerTitle, copy.qPlaceHint, copy.qBudgetHint, langSupport.requested.speechLang]
  );

  // Trigger resilient voice capture for current step (or advisor question on Step 5)
  const handleMicToggle = (mode: 'step' | 'advisor' = 'step') => {
    if (voicePhase === 'listening-speech' || voicePhase === 'recording-fallback') {
      voiceSessionRef.current?.stopAndSubmit();
      return;
    }

    stopSpeech();
    setSpeakingCardId(null);
    setVoiceError(null);

    voiceSessionRef.current = startResilientVoiceInput({
      speechLang: langSupport.requested.speechLang,
      languageCode: langSupport.effective.code,
      languageName: langSupport.effective.englishName,
      nativeName: langSupport.effective.nativeName,
      onPhaseChange: (phase) => setVoicePhase(phase),
      onTranscript: (transcript: string) => {
        voiceSessionRef.current = null;
        setVoicePhase('idle');
        if (!transcript.trim()) {
          setVoiceError(copy.friendlyMicError);
          return;
        }
        if (mode === 'advisor') {
          setAdvisorQuestion(transcript);
          void runLiveAdvisorQuestion(transcript, { speakResult: true });
        } else {
          handleStepInput(transcript, step);
        }
      },
      onEnd: () => {
        voiceSessionRef.current = null;
        setVoicePhase('idle');
      },
      onError: () => {
        voiceSessionRef.current = null;
        setVoicePhase('idle');
        setVoiceError(copy.friendlyMicError);
        setShowTextFallback(true);
      },
    });
  };

  // Build plain-language 5 cards directly from the central single source of truth
  const fiveCards = useMemo(() => {
    const ownership = profile.ownership || 'Proprietorship';
    const isCorporate =
      ownership === 'Private Limited Company' ||
      ownership === 'One Person Company (OPC)' ||
      ownership === 'LLP';

    const card1Summary =
      language === 'mr'
        ? `१) ${ownership} नोंदणी पूर्ण करा. २) udyamregistration.gov.in वर ₹0 (मोफत) उद्यम नोंदणी करा — एजंटला पैसे देऊ नका. ३) बँकेत चालू खाते उघडा.`
        : language === 'hi'
        ? `1) ${ownership} सेटअप पूरा करें। 2) udyamregistration.gov.in पर ₹0 (मुफ़्त) उद्यम रजिस्ट्रेशन करें — किसी एजेंट को पैसे न दें। 3) बैंक में करंट अकाउंट खोलें।`
        : `1) Set up ${ownership}${isCorporate ? ' via MCA' : ''}. 2) Register free (₹0 govt fee) on udyamregistration.gov.in — never pay an agent. 3) Open your business current account.`;

    const businessKind = getBusinessKind(
      detectBusinessKind(spokenIdea || profile.enterpriseName, profile.sector),
    );
    const gstTail =
      language === 'mr'
        ? `GST मर्यादा (${statePolicy.name}): वस्तू ₹${gstInfo.goodsLakhs}L / सेवा ₹${gstInfo.servicesLakhs}L (राज्याबाहेर विक्रीसाठी पहिल्या दिवसापासून GST आवश्यक).`
        : language === 'hi'
        ? `GST सीमा (${statePolicy.name}): सामान ₹${gstInfo.goodsLakhs}L / सेवा ₹${gstInfo.servicesLakhs}L (अंतर-राज्य बिक्री पर दिन 1 से GST)।`
        : `GST threshold (${statePolicy.name}): ₹${gstInfo.goodsLakhs}L for goods / ₹${gstInfo.servicesLakhs}L for services (Day-1 mandatory for inter-state sales).`;
    const card2Summary = `${pickLang3(businessKind.licences, language)} ${gstTail}`;
    const card2Sources =
      businessKind.source === 'cdsco'
        ? [OFFICIAL_PORTAL_SOURCES.gst, OFFICIAL_PORTAL_SOURCES.cdsco]
        : businessKind.source === 'fssai'
        ? [OFFICIAL_PORTAL_SOURCES.gst, OFFICIAL_PORTAL_SOURCES.fssai]
        : [OFFICIAL_PORTAL_SOURCES.gst, OFFICIAL_PORTAL_SOURCES.udyam];

    const card3Summary =
      language === 'mr'
        ? `अंदाजित भांडवली अनुदान (${stacking.capitalSubsidySchemeName}): ₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)} लाख + ५ वर्षांची राज्य व्याज/SGST बचत: ₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)} लाख. मशीन खरेदी बँक कर्ज मंजुरीनंतरच करा (एकाच मशीनवर दोन अनुदाने मिळत नाहीत).`
        : language === 'hi'
        ? `अनुमानित पूंजी सब्सिडी (${stacking.capitalSubsidySchemeName}): ₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)} लाख + 5 वर्ष की राज्य ब्याज/SGST बचत: ₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)} लाख। बैंक लोन मंज़ूरी से पहले मशीन न खरीदें।`
        : `Estimated capital subsidy (${stacking.capitalSubsidySchemeName}): ₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L + 5-year state interest/SGST savings: ₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L. Wait for bank sanction before buying machinery (no double-dipping).`;

    const card4Summary =
      language === 'mr'
        ? `एकूण प्रकल्प खर्च ₹${stacking.totalProjectCostLakhs.toFixed(2)} लाख · स्वतःचा वाटा (${stacking.promoterContributionPercent}%): ₹${stacking.ownEquityLakhs.toFixed(2)} लाख · बँक कर्ज: ₹${stacking.totalBankExposureLakhs.toFixed(2)} लाख · मासिक हप्ता (EMI): ₹${stacking.nominalMonthlyEmiInr.toLocaleString('en-IN')}/महिना (अनुदानानंतर ₹${stacking.effectiveMonthlyEmiInr.toLocaleString('en-IN')}).${stacking.cgtmseCoveragePercent > 0 ? ` CGTMSE हमी: ${stacking.cgtmseCoveragePercent}%.` : ''}`
        : language === 'hi'
        ? `कुल लागत ₹${stacking.totalProjectCostLakhs.toFixed(2)} लाख · आपका हिस्सा (${stacking.promoterContributionPercent}%): ₹${stacking.ownEquityLakhs.toFixed(2)} लाख · बैंक लोन: ₹${stacking.totalBankExposureLakhs.toFixed(2)} लाख · मासिक EMI: ₹${stacking.nominalMonthlyEmiInr.toLocaleString('en-IN')}/माह (सब्सिडी के बाद ₹${stacking.effectiveMonthlyEmiInr.toLocaleString('en-IN')})।${stacking.cgtmseCoveragePercent > 0 ? ` CGTMSE कवर: ${stacking.cgtmseCoveragePercent}%।` : ''}`
        : `Total outlay ₹${stacking.totalProjectCostLakhs.toFixed(2)}L · Your share (${stacking.promoterContributionPercent}%): ₹${stacking.ownEquityLakhs.toFixed(2)}L · Bank loan: ₹${stacking.totalBankExposureLakhs.toFixed(2)}L · Monthly EMI: ₹${stacking.nominalMonthlyEmiInr.toLocaleString('en-IN')}/mo (after state subsidy: ₹${stacking.effectiveMonthlyEmiInr.toLocaleString('en-IN')}/mo).${stacking.cgtmseCoveragePercent > 0 ? ` CGTMSE cover: ${stacking.cgtmseCoveragePercent}%.` : ''}`;

    const card5Summary =
      language === 'mr'
        ? `जिल्हा उद्योग केंद्र (DIC) — ${profile.district || statePolicy.name}, ${statePolicy.name} (${statePolicy.nodalAgency}). सोबत न्या: उद्यम प्रमाणपत्र, मशीनचे GST कोटेशन आणि ५-वर्षाचा DPR. कोणतेही पैसे देण्यापूर्वी DIC किंवा बँकेशी खात्री करा.`
        : language === 'hi'
        ? `जिला उद्योग केंद्र (DIC) — ${profile.district || statePolicy.name}, ${statePolicy.name} (${statePolicy.nodalAgency})। साथ ले जाएँ: उद्यम प्रमाणपत्र, मशीन का GST कोटेशन और 5-वर्षीय DPR। कुछ भी भुगतान करने से पहले DIC या बैंक से पुष्टि करें।`
        : `District Industries Centre (DIC) — ${profile.district || statePolicy.name}, ${statePolicy.name} (${statePolicy.nodalAgency}). Carry your Udyam certificate, GST machinery quotation, and 5-year DPR. Confirm with DIC or your bank before paying anything.`;

    return [
      {
        id: 'udyam',
        title: copy.cardTitles.udyam,
        icon: FileCheck2,
        summary: card1Summary,
        highlightMetric: `₹0 Govt Fee · ${ownership}`,
        detailModule: 'idea' as ActiveModule,
        indicative: false,
        sources: [OFFICIAL_PORTAL_SOURCES.udyam],
      },
      {
        id: 'licences',
        title: copy.cardTitles.licences,
        icon: ShieldCheck,
        summary: card2Summary,
        highlightMetric: `${pickLang3(businessKind.label, language)} · GST: ₹${gstInfo.goodsLakhs}L / ₹${gstInfo.servicesLakhs}L`,
        detailModule: 'compliance' as ActiveModule,
        indicative: true,
        sources: card2Sources,
      },
      {
        id: 'subsidy',
        title: copy.cardTitles.subsidy,
        icon: IndianRupee,
        summary: card3Summary,
        highlightMetric: `₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L Capital + ₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L 5-Yr State`,
        detailModule: 'stacker' as ActiveModule,
        indicative: true,
        sources: [
          OFFICIAL_PORTAL_SOURCES.pmegp,
          { label: statePolicy.nodalPortal.replace(/^https?:\/\//, '').replace(/\/$/, ''), url: statePolicy.nodalPortal },
        ],
      },
      {
        id: 'loanDpr',
        title: copy.cardTitles.loanDpr,
        icon: FileSpreadsheet,
        summary: card4Summary,
        highlightMetric: `Loan ₹${stacking.totalBankExposureLakhs.toFixed(2)}L · EMI ₹${stacking.effectiveMonthlyEmiInr.toLocaleString('en-IN')}/mo · DSCR ${dpr.averageDscr.toFixed(2)}x`,
        detailModule: 'dpr' as ActiveModule,
        indicative: true,
        sources: [OFFICIAL_PORTAL_SOURCES.pmegp],
      },
      {
        id: 'office',
        title: copy.cardTitles.office,
        icon: MapPin,
        summary: card5Summary,
        highlightMetric: `DIC ${profile.district || statePolicy.name}, ${statePolicy.name}`,
        detailModule: 'legal' as ActiveModule,
        indicative: false,
        sources: [
          { label: statePolicy.nodalPortal.replace(/^https?:\/\//, '').replace(/\/$/, ''), url: statePolicy.nodalPortal },
          OFFICIAL_PORTAL_SOURCES.udyam,
        ],
      },
    ];
  }, [profile, statePolicy, stacking, dpr, gstInfo, language, copy.cardTitles, spokenIdea]);

  // Execute a specific Judge Demo stage (0..6)
  const executeDemoStage = useCallback(
    (stageIndex: number) => {
      stopSpeech();
      setDemoStage(stageIndex);

      if (stageIndex === 0) {
        onSelectLanguage('mr');
        onChangeProfile(JUDGE_DEMO_PROFILE);
        setSpokenIdea(JUDGE_DEMO_IDEA_SPEECH_MR);
        setAdvisorAnswer(null);
        setAdvisorQuestion('');
        setStep(1);
        speakText(JUDGE_DEMO_IDEA_SPEECH_MR, 'mr-IN');
        return;
      }

      if (stageIndex >= 1 && stageIndex <= 5) {
        setStep(5);
        const card = fiveCards[stageIndex - 1];
        if (card) {
          setSpeakingCardId(card.id);
          speakText(
            `${card.title}. ${card.summary} ${INDICATIVE_VERIFY_NOTICE}`,
            'mr-IN',
            () => setSpeakingCardId(card.id),
            () => setSpeakingCardId((prev) => (prev === card.id ? null : prev))
          );
        }
        return;
      }

      if (stageIndex === 6) {
        setStep(5);
        setSpeakingCardId(null);
        setAdvisorQuestion(JUDGE_DEMO_ADVISOR_QUESTION_MR);
        // Trigger live advisor endpoint using the pre-sanction + double-dipping question so judges see real rule-checked live response!
        void runLiveAdvisorQuestion(JUDGE_DEMO_ADVISOR_QUESTION_EN, {
          overrideProfile: JUDGE_DEMO_PROFILE,
          overrideLangCode: 'mr',
          speakResult: true,
        });
      }
    },
    [onSelectLanguage, onChangeProfile, fiveCards, runLiveAdvisorQuestion]
  );

  const startJudgeDemo = useCallback(() => {
    stopActiveVoice();
    stopSpeech();
    clearDemoTimers();
    setDemoActive(true);
    setDemoPaused(false);
    setDemoSecondsLeft(60);
    setDemoStage(0);
    executeDemoStage(0);
  }, [stopActiveVoice, clearDemoTimers, executeDemoStage]);

  const stopJudgeDemo = useCallback(() => {
    clearDemoTimers();
    stopSpeech();
    setDemoActive(false);
    setDemoPaused(false);
    setSpeakingCardId(null);
  }, [clearDemoTimers]);

  // Respond to external header-menu trigger for Judge Demo
  useEffect(() => {
    if (demoTriggerCount > lastTriggerRef.current) {
      lastTriggerRef.current = demoTriggerCount;
      startJudgeDemo();
    }
  }, [demoTriggerCount, startJudgeDemo]);

  // Self-running 60-second demo timer loop
  useEffect(() => {
    if (!demoActive || demoPaused) {
      clearDemoTimers();
      return;
    }

    demoCountdownRef.current = window.setInterval(() => {
      setDemoSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const stageMs = DEMO_STAGE_DURATIONS_MS[demoStage] ?? 8000;
    demoTimerRef.current = window.setTimeout(() => {
      if (demoStage < 6) {
        executeDemoStage(demoStage + 1);
      } else {
        setDemoActive(false);
        setDemoPaused(false);
        clearDemoTimers();
      }
    }, stageMs);

    return () => clearDemoTimers();
  }, [demoActive, demoPaused, demoStage, clearDemoTimers, executeDemoStage]);

  const isListening =
    voicePhase === 'listening-speech' || voicePhase === 'recording-fallback';
  const isProcessing = voicePhase === 'transcribing';

  const progressPercent = Math.round((step / 5) * 100);

  return (
    <section
      aria-label="Voice-first MSME Home"
      className="no-print max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-6 space-y-5"
    >
      {/* Active 60-second Judge Demo Banner */}
      {demoActive && (
        <div
          role="status"
          className="rounded-2xl bg-[#0F2A4A] text-white p-4 shadow-md space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold">
                Judge Demo (Marathi) · Stage {demoStage + 1} of 7 · {demoSecondsLeft}s
              </div>
              <p className="text-xs text-emerald-200 mt-0.5">
                Kolhapur woman entrepreneur — Flour &amp; Spice Mill (₹25L) · Live voice, 5 cards &amp; advisor Q&amp;A · {INDICATIVE_VERIFY_NOTICE}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDemoPaused((p) => !p)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {demoPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copy.resumeDemo}</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copy.pauseDemo}</span>
                  </>
                )}
              </button>
              {demoStage < 6 && (
                <button
                  type="button"
                  onClick={() => executeDemoStage(demoStage + 1)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.nextDemoStep}</span>
                </button>
              )}
              <button
                type="button"
                onClick={stopJudgeDemo}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.stopDemo}</span>
              </button>
            </div>
          </div>
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${Math.round(((demoStage + 1) / 7) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Progress Bar & Step Counter ("Step X of 5") */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#0F2A4A]">
          <span>{copy.stepOf(step, 5)}</span>
          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                stopActiveVoice();
                stopSpeech();
                setStep(1);
              }}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0F2A4A] min-h-[36px] px-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.startOver}</span>
            </button>
          )}
        </div>
        <div
          className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={5}
          aria-label={copy.stepOf(step, 5)}
        >
          <div
            className="h-full bg-[#15803D] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* STEP 1 OF 5: CLEAN MOBILE-FIRST VOICE HOME SCREEN */}
      {step === 1 && (
        <div className="bg-white border border-stone-200 rounded-3xl px-5 py-7 sm:px-8 sm:py-10 text-center space-y-6">
          {/* Logo + Tagline + Working Voice Languages */}
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center gap-2 text-[#0F2A4A]">
              <Building2 className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
              <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
                UdyamSetu India
              </span>
              <span className="text-sm font-semibold text-slate-500">उद्यमसेतु</span>
            </div>
            <p className="hidden sm:block text-sm font-medium text-slate-700 max-w-2xl mx-auto text-balance">
              {topHero.headline}
            </p>
            <p className="hidden sm:block text-xs text-slate-500 max-w-2xl mx-auto leading-relaxed">
              {topHero.voiceLanguagesLine}
            </p>
          </div>

          {/* ONE Large Microphone Primary Action */}
          <div className="flex flex-col items-center space-y-4 pt-1">
            <button
              type="button"
              onClick={() => handleMicToggle('step')}
              disabled={isProcessing}
              aria-pressed={isListening}
              aria-label={isListening ? copy.tapToStop : copy.speakIdeaLine}
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center text-white shadow-lg transition-transform active:scale-95 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0F2A4A] cursor-pointer disabled:opacity-70 ${
                isListening
                  ? 'bg-[#B91C1C] ring-8 ring-red-100'
                  : 'bg-[#15803D] hover:bg-[#166534] ring-8 ring-emerald-100'
              }`}
            >
              {isProcessing ? (
                <Loader2 className="w-12 h-12 animate-spin" aria-hidden="true" />
              ) : isListening ? (
                <Square className="w-10 h-10 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-12 h-12" aria-hidden="true" />
              )}
            </button>

            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2A4A] tracking-tight text-balance">
                {copy.speakIdeaLine}
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                {isProcessing
                  ? copy.processingVoice
                  : isListening
                  ? copy.listeningNow
                  : copy.tapMicHint}
              </p>
            </div>
          </div>

          {spokenIdea && (
            <div className="max-w-lg mx-auto rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-[#0F2A4A] font-medium">
              “{spokenIdea}”
            </div>
          )}

          {voiceError && (
            <div
              role="alert"
              className="max-w-lg mx-auto rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-950 flex items-start gap-2.5 text-left"
            >
              <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{voiceError}</span>
            </div>
          )}

          {/* Language Chips: Marathi, Hindi, English first, then other 8 working languages */}
          <div className="space-y-2 pt-1">
            <div
              role="group"
              aria-label="Working voice languages"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {orderedLanguages.map((lang) => {
                const active = langSupport.effective.code === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      onSelectLanguage(lang.code);
                    }}
                    aria-pressed={active}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#0F2A4A] text-white border-[#0F2A4A]'
                        : 'bg-[#F8F7F4] text-[#0F2A4A] border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    {lang.nativeName}
                    {lang.code !== 'en' && (
                      <span className={`ml-1 text-xs ${active ? 'text-slate-200' : 'text-slate-500'}`}>
                        ({lang.englishName})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quiet Text Fallback & 60-Second Judge Demo Trigger */}
          <div className="pt-2 border-t border-stone-200 flex flex-col items-center gap-3">
            {showTextFallback ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleStepInput(textInput, 1);
                }}
                className="w-full max-w-lg flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={IDEA_PLACEHOLDER[language] ?? IDEA_PLACEHOLDER.en}
                  className="flex-1 min-h-[48px] px-4 rounded-xl border border-stone-300 bg-white text-base text-[#0F172A] focus:outline-2 focus:outline-[#0F2A4A]"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{copy.nextBtn}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            ) : null}

            <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
              <button
                type="button"
                onClick={startJudgeDemo}
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#0F2A4A] bg-white hover:bg-stone-50 text-[#0F2A4A] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#15803D] fill-current" aria-hidden="true" />
                <span>{copy.demoForJudges}</span>
              </button>

              {!showTextFallback && (
                <button
                  type="button"
                  onClick={() => setShowTextFallback(true)}
                  className="min-h-[44px] px-3 py-2 text-slate-600 hover:text-[#0F2A4A] font-semibold underline underline-offset-4 cursor-pointer"
                >
                  {copy.typeInstead}
                </button>
              )}

              <button
                type="button"
                onClick={() => setStep(5)}
                className="min-h-[44px] px-3 py-2 text-slate-600 hover:text-[#0F2A4A] font-semibold underline underline-offset-4 cursor-pointer"
              >
                {copy.resultsHeading} →
              </button>
            </div>

            {/* One-line privacy note */}
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              {copy.privacyNote}
            </p>

            {!deviceCanSpeak && (
              <p
                role="note"
                className="text-xs sm:text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
              >
                🔈 This device has no {langSupport.requested.englishName} voice, so answers
                are shown as text only. Most Android phones can read{' '}
                {langSupport.requested.nativeName} aloud.
              </p>
            )}
          </div>
        </div>
      )}

      {/* STEPS 2, 3, 4 OF 5: MAX 3 SHORT SPOKEN FOLLOW-UP QUESTIONS */}
      {(step === 2 || step === 3 || step === 4) && (
        <div className="bg-white border border-stone-200 rounded-3xl px-5 py-6 sm:px-8 sm:py-8 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F2A4A] text-balance">
                {step === 2
                  ? copy.qPlaceTitle
                  : step === 3
                  ? copy.qBudgetTitle
                  : copy.qOwnerTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                {step === 2
                  ? copy.qPlaceHint
                  : step === 3
                  ? copy.qBudgetHint
                  : copy.qOwnerHint}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakCardAloud(
                  `q-${step}`,
                  step === 2 ? copy.qPlaceTitle : step === 3 ? copy.qBudgetTitle : copy.qOwnerTitle
                )
              }
              aria-label={copy.listenCard}
              className="min-h-[48px] min-w-[48px] px-3 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-[#0F2A4A] flex items-center justify-center gap-1.5 text-sm font-semibold shrink-0 cursor-pointer"
            >
              {speakingCardId === `q-${step}` ? (
                <VolumeX className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{copy.listenCard}</span>
            </button>
          </div>

          {/* Primary Voice Answer Button */}
          <div className="flex flex-col items-center gap-3 py-2">
            <button
              type="button"
              onClick={() => handleMicToggle('step')}
              disabled={isProcessing}
              aria-pressed={isListening}
              className={`min-h-[56px] w-full sm:w-auto sm:min-w-[260px] px-6 py-3.5 rounded-2xl text-white text-base font-bold inline-flex items-center justify-center gap-3 shadow-sm cursor-pointer transition-colors ${
                isListening
                  ? 'bg-[#B91C1C]'
                  : 'bg-[#15803D] hover:bg-[#166534]'
              }`}
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : isListening ? (
                <Square className="w-5 h-5 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5" aria-hidden="true" />
              )}
              <span>
                {isProcessing
                  ? copy.processingVoice
                  : isListening
                  ? copy.tapToStop
                  : copy.tapMicHint}
              </span>
            </button>

            {voiceError && (
              <div
                role="alert"
                className="w-full rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-950 flex items-start gap-2"
              >
                <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{voiceError}</span>
              </div>
            )}
          </div>

          {/* Fast 1-Tap High-Contrast Options */}
          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUICK_PLACES.map((place) => (
                <button
                  key={place.label}
                  type="button"
                  onClick={() => {
                    onChangeProfile({
                      ...profile,
                      stateCode: place.stateCode,
                      district: place.district,
                    });
                    setStep(3);
                    speakText(copy.qBudgetTitle, langSupport.requested.speechLang);
                  }}
                  className="min-h-[48px] px-4 py-3 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-left text-base font-semibold text-[#0F2A4A] flex items-center justify-between cursor-pointer"
                >
                  <span>{place.label}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {QUICK_BUDGETS.map((lakhs) => (
                <button
                  key={lakhs}
                  type="button"
                  onClick={() => {
                    onChangeProfile({
                      ...profile,
                      fixedCapexLakhs: Number((lakhs * 0.8).toFixed(1)),
                      workingCapitalLakhs: Number((lakhs * 0.2).toFixed(1)),
                      projectedYear1SalesLakhs: Number((lakhs * 2.4).toFixed(0)),
                    });
                    setStep(4);
                    speakText(copy.qOwnerTitle, langSupport.requested.speechLang);
                  }}
                  className="min-h-[52px] px-4 py-3 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-base font-bold text-[#0F2A4A] tabular-nums cursor-pointer"
                >
                  ₹{lakhs}L
                </button>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUICK_OWNERS.map((owner) => (
                <button
                  key={owner.label}
                  type="button"
                  onClick={() => {
                    onChangeProfile({
                      ...profile,
                      category: owner.category,
                      ownership: owner.ownership,
                    });
                    setStep(5);
                  }}
                  className="min-h-[52px] px-4 py-3 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-left text-base font-semibold text-[#0F2A4A] flex items-center justify-between cursor-pointer"
                >
                  <span>{owner.label}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {/* Typed fallback for quiet or slow mobile usage */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleStepInput(textInput, step);
            }}
            className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-stone-200"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={copy.typeInstead}
              className="flex-1 min-h-[48px] px-4 rounded-xl border border-stone-300 bg-white text-base text-[#0F172A]"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-sm font-bold cursor-pointer"
            >
              {copy.nextBtn}
            </button>
          </form>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setStep((prev) => (prev > 1 ? ((prev - 1) as HomeStep) : 1))}
              className="min-h-[44px] px-3 py-2 text-sm font-semibold text-slate-600 hover:text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{copy.backBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setStep((prev) => (prev < 5 ? ((prev + 1) as HomeStep) : 5))}
              className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#0F2A4A] hover:underline cursor-pointer"
            >
              Skip →
            </button>
          </div>
        </div>
      )}

      {/* STEP 5 OF 5: SIMPLE 5-CARD RESULT + LIVE ADVISOR QUESTION */}
      {step === 5 && (
        <div className="space-y-4">
          {/* Clean Active Business Summary Header */}
          <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F2A4A]">
                {copy.resultsHeading}
              </h2>
              <p className="text-sm sm:text-base text-slate-700">
                <strong className="text-[#0F2A4A]">{profile.enterpriseName}</strong> ·{' '}
                {profile.district || statePolicy.name}, {statePolicy.name} ·{' '}
                <span className="tabular-nums font-semibold">₹{totalBudgetLakhs}L</span> ·{' '}
                {profile.category} ({profile.ownership || 'Proprietorship'})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!demoActive && (
                <button
                  type="button"
                  onClick={startJudgeDemo}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0F2A4A] bg-white hover:bg-stone-50 text-[#0F2A4A] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#15803D] fill-current" aria-hidden="true" />
                  <span>{copy.demoForJudges}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-[#0F2A4A] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {copy.startOver}
              </button>
            </div>
          </div>

          {/* 5 High-Contrast, Jargon-Free Cards */}
          <div className="grid grid-cols-1 gap-4">
            {fiveCards.map((card, idx) => {
              const Icon = card.icon;
              const isSpeaking = speakingCardId === card.id;
              const isDemoHighlighted = demoActive && demoStage === idx + 1;

              return (
                <article
                  key={card.id}
                  className={`bg-white rounded-2xl p-5 sm:p-6 border transition-all space-y-3.5 ${
                    isDemoHighlighted
                      ? 'border-[#15803D] ring-2 ring-[#15803D]/30 shadow-md'
                      : 'border-stone-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#F8F7F4] border border-stone-200 text-[#0F2A4A] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F2A4A]">
                          {card.title}
                        </h3>
                        <p className="text-sm sm:text-base font-bold text-[#15803D] tabular-nums">
                          {card.highlightMetric}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        speakCardAloud(
                          card.id,
                          `${card.title}. ${card.summary}${card.indicative ? ` ${INDICATIVE_VERIFY_NOTICE}.` : ''}`
                        )
                      }
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors ${
                        isSpeaking
                          ? 'bg-[#B91C1C] text-white'
                          : 'bg-[#0F2A4A] hover:bg-[#163A63] text-white'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{copy.stopAudio}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{copy.listenCard}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-base text-[#0F172A] leading-relaxed">
                    {card.summary}
                  </p>

                  {card.indicative && (
                    <p className="text-xs sm:text-sm font-semibold text-[#B45309]">
                      {copy.indicativeNote}
                    </p>
                  )}

                  {/* Sources line + More detail link */}
                  <div className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
                      <span className="font-semibold text-slate-700">{copy.sourcesLabel}:</span>
                      {card.sources.map((src, sIdx) => (
                        <React.Fragment key={src.url}>
                          {sIdx > 0 && <span aria-hidden="true">·</span>}
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0F2A4A] font-semibold underline underline-offset-2 hover:text-[#15803D] inline-flex items-center gap-1"
                          >
                            <span>{src.label}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        </React.Fragment>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenDetailModule(card.detailModule)}
                      className="min-h-[40px] px-2 text-sm font-bold text-[#0F2A4A] hover:text-[#15803D] inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                    >
                      <span>{copy.moreDetail}</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Live Advisor Question Box (Interactive + Used Live in 60s Judge Demo Stage 7) */}
          <div
            className={`bg-white rounded-2xl p-5 sm:p-6 border space-y-4 ${
              demoActive && demoStage === 6
                ? 'border-[#15803D] ring-2 ring-[#15803D]/30 shadow-md'
                : 'border-stone-200'
            }`}
          >
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                {copy.askQuestionHeading}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                {copy.indicativeNote}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runLiveAdvisorQuestion(advisorQuestion);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={advisorQuestion}
                onChange={(e) => setAdvisorQuestion(e.target.value)}
                placeholder={copy.askQuestionPlaceholder}
                className="flex-1 min-h-[48px] px-4 rounded-xl border border-stone-300 bg-white text-base text-[#0F172A]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleMicToggle('advisor')}
                  disabled={advisorLoading || isProcessing}
                  aria-label="Speak advisor question"
                  className={`min-h-[48px] min-w-[48px] px-4 rounded-xl font-bold text-white inline-flex items-center justify-center cursor-pointer ${
                    isListening ? 'bg-[#B91C1C]' : 'bg-[#15803D] hover:bg-[#166534]'
                  }`}
                >
                  {isListening ? (
                    <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="submit"
                  disabled={advisorLoading || !advisorQuestion.trim()}
                  className="min-h-[48px] flex-1 sm:flex-initial px-5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {advisorLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{copy.askQuestionBtn}</span>
                </button>
              </div>
            </form>

            {advisorLoading && (
              <div className="flex items-center gap-2 text-sm text-slate-600 py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#15803D]" aria-hidden="true" />
                <span>Checking scheme rules and active profile…</span>
              </div>
            )}

            {advisorNotice && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950">
                {advisorNotice}
              </div>
            )}

            {advisorAnswer && !advisorLoading && (
              <div className="rounded-xl bg-[#F8F7F4] border border-stone-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {advisorSource === 'rule-engine' || advisorSource === 'offline-rule-engine'
                        ? 'Rule-Checked Answer · Indicative, verify with DIC / your bank'
                        : 'Advisor Answer · Indicative, verify with DIC / your bank'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => speakCardAloud('advisor-answer', advisorAnswer)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-stone-300 bg-white text-[#0F2A4A] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {speakingCardId === 'advisor-answer' ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    )}
                    <span>{speakingCardId === 'advisor-answer' ? copy.stopAudio : copy.listenCard}</span>
                  </button>
                </div>
                <div className="text-sm sm:text-base text-[#0F172A] whitespace-pre-line leading-relaxed">
                  {advisorAnswer}
                </div>
              </div>
            )}

            {/* One-line privacy note */}
            <p className="text-xs sm:text-sm text-slate-600 font-medium pt-1">
              {copy.privacyNote}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
