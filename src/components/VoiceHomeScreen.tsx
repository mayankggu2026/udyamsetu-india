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
  JUDGE_DEMO_ADVISOR_QUESTION_HI,
  JUDGE_DEMO_IDEA_SPEECH_HI,
  JUDGE_DEMO_PROFILE_HI,
  JUDGE_DEMO_ADVISOR_QUESTION_MR,
  JUDGE_DEMO_IDEA_SPEECH_MR,
  JUDGE_DEMO_PROFILE,
  OFFICIAL_PORTAL_SOURCES,
  VOICE_HOME_LANGUAGE_ORDER,
} from '../data/voiceHomeCopy';
import { describeVoiceError } from '../hooks/useMicPermission';
import { getTopHeroPositioningCopy } from '../utils/simpleVoiceHelpers';
import {
  canSpeakLanguageOnDevice,
  refreshServerTranscriptionAvailability,
  speakText,
  startResilientVoiceInput,
  stopSpeech,
  VoiceInputPhase,
  VoiceSessionHandle,
} from '../utils/speech';
import { parseProfileVoiceCommand, STATE_ALIASES } from '../utils/voiceProfileParser';
import {
  BusinessKindId,
  CLOSEST_CHOICES,
  cleanBusinessName,
  detectBusinessKind,
  getBusinessKind,
  pickLang3,
} from '../data/businessLicences';
import { isBadIdeaHearing } from '../utils/voiceFallback';
import {
  freshGuidedProfile,
  fuzzyResolveCity,
  parseOwnerAnswer,
  interpretBudget,
  isBareShopIdea,
  isEmptyIdea,
  placeWordForMessage,
  resolvePlaceFromCity,
  UNSURE_RE,
} from '../utils/guidedFlowHelpers';
import { buildCardTexts } from '../data/homeCards';
import StartSellingSection from './StartSellingSection';
import ExportGrowthSection from './ExportGrowthSection';
import CarryThisSummary from './CarryThisSummary';
import {
  fmtLakhs,
  HOME_MSG,
  localCategory,
  localDistrict,
  placeLine,
  localOwnership,
  localState,
  OWNER_CHIP_LABELS,
  ownerChipLabel,
  PLACE_CHIP_LABELS,
  toL3,
} from '../data/homeL10n';
import { assessSubsidyEligibility, buildDisplayEconomics } from '../data/subsidyEligibility';
import { ruleBasedAdvisorAnswer } from '../utils/advisorAnswer';
import type { BusinessAdvisorContext } from '../utils/advisorBusinessAnswers';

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
  /** Which scripted judge demo the header menu asked for ('mr60' default). */
  demoVariant?: DemoVariant;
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

// Icon-tile colours for the five result cards (navy, green, gold and teal from the brand palette).
const CARD_TONES = [
  'bg-emerald-50 text-emerald-800',
  'bg-sky-50 text-[#0F2A4A]',
  'bg-amber-50 text-amber-800',
  'bg-teal-50 text-teal-800',
  'bg-stone-100 text-[#0F2A4A]',
];

/** Taps closer together than this are one tap (milliseconds). */
const STEP_DEBOUNCE_MS = 600;

const QUICK_OWNERS: Array<{
  key: 'woman' | 'general' | 'scst' | 'obc' | 'shg' | 'company';
  label: string;
  category: ApplicantCategory;
  ownership: EnterpriseOwnership;
}> = [
  { key: 'woman', label: 'Woman Entrepreneur', category: 'Women-Owned (>=51%)', ownership: 'Proprietorship' },
  { key: 'general', label: 'General (Individual)', category: 'General', ownership: 'Proprietorship' },
  { key: 'scst', label: 'SC / ST Entrepreneur', category: 'SC', ownership: 'Proprietorship' },
  { key: 'obc', label: 'OBC Entrepreneur', category: 'OBC', ownership: 'Proprietorship' },
  { key: 'shg', label: 'SHG / FPO / Women Group', category: 'SHG / FPO / Cooperative', ownership: 'SHG / FPO / Cooperative' },
  { key: 'company', label: 'Private Limited / LLP', category: 'General', ownership: 'Private Limited Company' },
];

const DEMO_STAGE_DURATIONS_MS = [10000, 7500, 7500, 8000, 8000, 7000, 12000]; // Total = 60,000ms (60s)

// Two scripted judge demos share one engine: the original 60 s Marathi demo and a 1:55 Hindi demo (voice-first walk).
type DemoVariant = 'mr60' | 'hi115';
const DEMO_VARIANTS: Record<
  DemoVariant,
  { lang: 'mr' | 'hi'; speech: string; durations: number[]; totalSec: number }
> = {
  mr60: { lang: 'mr', speech: 'mr-IN', durations: DEMO_STAGE_DURATIONS_MS, totalSec: 60 },
  hi115: {
    lang: 'hi',
    speech: 'hi-IN',
    durations: [14000, 15000, 15000, 17000, 17000, 14000, 23000], // Total = 115,000ms (1:55)
    totalSec: 115,
  },
};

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

const JOURNEY_KEY = 'udyamsetu_journey_v1';
interface JourneySnapshot {
  step: HomeStep;
  spokenIdea: string;
  placeAnswered: boolean;
  budgetAnswered: boolean;
  ownerAssumed: boolean;
  scstBoth: boolean;
  alsoCategory: EnterpriseProfile['category'] | null;
  pickedKind: BusinessKindId | null;
}
function readJourneySnapshot(): JourneySnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(JOURNEY_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<JourneySnapshot>;
    if (typeof v.step !== 'number' || v.step < 1 || v.step > 5) return null;
    if (v.step > 1 && !v.spokenIdea) return null;
    return {
      step: v.step,
      spokenIdea: String(v.spokenIdea ?? ''),
      placeAnswered: Boolean(v.placeAnswered),
      budgetAnswered: Boolean(v.budgetAnswered),
      ownerAssumed: Boolean(v.ownerAssumed),
      scstBoth: Boolean(v.scstBoth),
      alsoCategory: (v.alsoCategory as EnterpriseProfile['category'] | null) ?? null,
      pickedKind: (v.pickedKind as BusinessKindId | null) ?? null,
    };
  } catch {
    return null;
  }
}
function writeJourneySnapshot(snap: JourneySnapshot): void {
  try {
    window.sessionStorage.setItem(JOURNEY_KEY, JSON.stringify(snap));
  } catch {
    // ignore storage errors
  }
}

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
  demoVariant: demoVariantProp = 'mr60',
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

  // A page reload keeps the four answers (per browser tab only, so a new visitor starts fresh).
  const saved = useMemo(() => readJourneySnapshot(), []);
  const [step, setStep] = useState<HomeStep>(saved?.step ?? 1);
  const [spokenIdea, setSpokenIdea] = useState<string>(saved?.spokenIdea ?? '');
  const [textInput, setTextInput] = useState<string>('');
  // Which answers the person really gave in this journey (a Skip must never invent them).
  const [placeAnswered, setPlaceAnswered] = useState<boolean>(saved?.placeAnswered ?? false);
  const [budgetAnswered, setBudgetAnswered] = useState<boolean>(saved?.budgetAnswered ?? false);
  const [ownerAssumed, setOwnerAssumed] = useState<boolean>(saved?.ownerAssumed ?? false);
  // "SC / ST" was said or tapped: the subsidy rules treat both the same, so we show both names.
  const [scstBoth, setScstBoth] = useState<boolean>(saved?.scstBoth ?? false);
  // "woman and also SC": the second category is noted beside the first (R5-15)
  const [alsoCategory, setAlsoCategory] = useState<EnterpriseProfile['category'] | null>(saved?.alsoCategory ?? null);
  const [pickedKind, setPickedKind] = useState<BusinessKindId | null>(saved?.pickedKind ?? null);

  useEffect(() => {
    writeJourneySnapshot({
      step,
      spokenIdea,
      placeAnswered,
      budgetAnswered,
      ownerAssumed,
      scstBoth,
      alsoCategory,
      pickedKind,
    });
  }, [step, spokenIdea, placeAnswered, budgetAnswered, ownerAssumed, scstBoth, alsoCategory, pickedKind]);

  // Browser Back / Forward moves between steps instead of leaving a blank screen.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const n = (e.state as { udyamStep?: number } | null)?.udyamStep;
      setStep((n && n >= 1 && n <= 5 ? n : 1) as HomeStep);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // A bare number like "100" is ambiguous (1 lakh or 1 crore?): we ask and never choose for the person.
  const [budgetChoices, setBudgetChoices] = useState<{ said: number; options: number[] } | null>(null);

  // Double-tap guard: a second tap or Enter within this window is ignored, so one tap can
  // never answer two questions (the next step's chip appears under the same finger).
  const lastAdvanceRef = useRef<number>(0);
  const gateOpen = useCallback(() => Date.now() - lastAdvanceRef.current >= STEP_DEBOUNCE_MS, []);
  // Set when the person has just finished the four answers; the roadmap summary is then read aloud once.
  const unknownIdeaCountRef = useRef(0);
  const summaryPendingRef = useRef(false);
  const advanceTo = useCallback((next: HomeStep) => {
    lastAdvanceRef.current = Date.now();
    if (next === 5) summaryPendingRef.current = true;
    setBudgetChoices(null);
    try {
      window.history.pushState({ ...(window.history.state ?? {}), udyamStep: next }, '');
    } catch {
      // history can be unavailable in some embedded browsers
    }
    setStep(next);
  }, []);

  // Voice capture states
  const [voicePhase, setVoicePhase] = useState<VoiceInputPhase>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voiceSessionRef = useRef<VoiceSessionHandle | null>(null);

  // Card TTS state
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);

  // Live advisor question state (Step 5 + Judge Demo)
  const [advisorQuestion, setAdvisorQuestion] = useState<string>('');
  const [advisorAnswer, setAdvisorAnswer] = useState<string | null>(null);
  const advisorBoxRef = useRef<HTMLDivElement | null>(null);
  /** The last advisor answer, so the judge demo can read it aloud without fetching (and hiding) it a second time. */
  const demoAnswerRef = useRef<string | null>(null);
  const [advisorSource, setAdvisorSource] = useState<string | null>(null);
  const [advisorLoading, setAdvisorLoading] = useState<boolean>(false);
  const [advisorNotice, setAdvisorNotice] = useState<string | null>(null);

  // 60-second Judge Demo state
  const [demoActive, setDemoActive] = useState<boolean>(false);
  const [demoPaused, setDemoPaused] = useState<boolean>(false);
  const [demoStage, setDemoStage] = useState<number>(0); // 0..6
  const [demoVariant, setDemoVariant] = useState<DemoVariant>('mr60');
  const demoVariantRef = useRef<DemoVariant>('mr60');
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

  const lang3 = toL3(language);

  // Business type: what the person said, or the closest type they tapped.
  const businessKindId: BusinessKindId = useMemo(
    () => pickedKind ?? detectBusinessKind(spokenIdea || profile.enterpriseName, profile.sector),
    [pickedKind, spokenIdea, profile.enterpriseName, profile.sector]
  );

  // Figures shown on screen: adjusted for eligibility and capped to a safe share of the project cost.
  const displayEcon = useMemo(() => {
    const special = profile.category !== 'General';
    return buildDisplayEconomics({
      eligibility: assessSubsidyEligibility(businessKindId),
      kind: businessKindId,
      totalLakhs: stacking.totalProjectCostLakhs,
      fixedCapexLakhs: profile.fixedCapexLakhs,
      workingCapitalLakhs: profile.workingCapitalLakhs,
      loanTenureYears: profile.loanTenureYears,
      interestRatePercent: profile.interestRatePercent,
      stacking,
      standardOwnSharePercent: special
        ? schemeRules.promoterContribution.standardSpecialPct
        : schemeRules.promoterContribution.standardGeneralPct,
    });
  }, [businessKindId, stacking, profile, schemeRules]);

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

      // Send the same adjusted figures the cards show, so the advisor never quotes a bigger number.
      const notUsually = displayEcon.eligibility === 'notUsually';
      const capitalScale =
        stacking.effectiveCapitalSubsidyLakhs > 0 ? displayEcon.capitalLakhs / stacking.effectiveCapitalSubsidyLakhs : 0;
      const stackingSummary = {
        centralCapitalSubsidyLakhs: notUsually ? 0 : Number((stacking.centralCapitalSubsidyLakhs * capitalScale).toFixed(2)),
        stateCapitalSubsidyLakhs: notUsually ? 0 : Number((stacking.stateCapitalSubsidyLakhs * capitalScale).toFixed(2)),
        effectiveCapitalSubsidyLakhs: displayEcon.capitalLakhs,
        totalFiveYearRevenueBenefitLakhs: displayEcon.stateFiveYearLakhs,
        totalBankExposureLakhs: displayEcon.loanLakhs,
        ownEquityLakhs: displayEcon.ownShareLakhs,
        promoterContributionPercent: displayEcon.ownSharePercent,
        cgtmseCoveragePercent: notUsually ? 0 : stacking.cgtmseCoveragePercent,
        nominalMonthlyEmiInr: displayEcon.emiInr,
        effectiveMonthlyEmiInr: displayEcon.emiInr,
      };

      const business: BusinessAdvisorContext = {
        kind: businessKindId,
        eligibility: displayEcon.eligibility,
        totalLakhs: stacking.totalProjectCostLakhs,
        capitalLakhs: displayEcon.capitalLakhs,
        stateFiveYearLakhs: displayEcon.stateFiveYearLakhs,
        loanLakhs: displayEcon.loanLakhs,
        ownShareLakhs: displayEcon.ownShareLakhs,
        ownSharePercent: displayEcon.ownSharePercent,
        emiInr: displayEcon.emiInr,
        cgtmsePercent: notUsually ? 0 : stacking.cgtmseCoveragePercent,
        capped: displayEcon.capped,
        aboveSchemeLimit: displayEcon.aboveSchemeLimit,
        schemeCeilingLakhs: displayEcon.schemeCeilingLakhs,
        stateName: statePolicy.name,
        stateCode: statePolicy.code,
        gstGoodsLakhs: gstInfo.goodsLakhs,
        gstServicesLakhs: gstInfo.servicesLakhs,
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
            business,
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
        demoAnswerRef.current = String(data.answer);
        setAdvisorSource(data.source || 'rule-engine');
        if (opts?.speakResult) {
          const shortReadout = String(data.answer).split('\n').slice(0, 3).join(' ');
          speakText(shortReadout, activeLangInfo.speechLang);
        }
      } catch {
        window.clearTimeout(timeoutId);
        // R7-13: when the server is busy (HTTP 429, a shared venue network) or unreachable, the same deterministic rule engine answers on the
        // device, so a bribe / fraud / pre-sanction question still gets its hard No and never an estimate.
        const safeFallback = ruleBasedAdvisorAnswer({
          question: q,
          profile: activeProfile,
          statePolicy,
          stackingSummary,
          schemeRules,
          business,
          languageCode: activeLangCode,
          languageName: activeLangInfo.englishName,
          nativeName: activeLangInfo.nativeName,
          script: activeLangInfo.script,
        } as Parameters<typeof ruleBasedAdvisorAnswer>[0]);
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
    [profile, language, statePolicy, stacking, schemeRules, copy.friendlyNetworkError, displayEcon, businessKindId, gstInfo]
  );

  // Does this device have a voice that can read the selected language aloud?
  const [deviceCanSpeak, setDeviceCanSpeak] = useState(true);
  // When the server has an AI key, the cloud voice reads languages the device cannot.
  const [cloudVoiceAvailable, setCloudVoiceAvailable] = useState(false);
  useEffect(() => {
    let alive = true;
    refreshServerTranscriptionAvailability().then((ok) => { if (alive) setCloudVoiceAvailable(ok); });
    return () => { alive = false; };
  }, []);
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
      if (!gateOpen()) return; // double tap / double Enter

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
        // "." or "?" is not an idea; "shop" alone does not say what is sold. Ask instead of guessing a kirana store.
        if (isEmptyIdea(text) || isBareShopIdea(text)) {
          const msg = isEmptyIdea(text) ? HOME_MSG.ideaEmpty[lang3] : HOME_MSG.ideaWhatSell[lang3];
          setVoiceError(msg);
          speakText(msg, langSupport.requested.speechLang);
          return;
        }
        // No known business in what was heard (often a mishearing such as "Bhagwan Vishnu want to"): ask once more and
        // show what was heard. The second answer is accepted as it is, so a genuine unusual business still goes through.
        if (detectBusinessKind(text, nextProfile.sector) === 'unknown') {
          if (unknownIdeaCountRef.current < 1) {
            unknownIdeaCountRef.current += 1;
            const heard = text.length > 60 ? text.slice(0, 60) + '…' : text;
            const msg =
              lang3 === 'hi'
                ? `हमने सुना: “${heard}”। व्यवसाय समझ नहीं आया। कृपया फिर से बोलें, जैसे सिलाई, चाय की टपरी या मेडिकल स्टोर। वही सही है तो वही दोबारा बोलें।`
                : lang3 === 'mr'
                ? `आम्ही ऐकले: “${heard}”. व्यवसाय समजला नाही. कृपया पुन्हा सांगा, उदा. शिवणकाम, चहाची टपरी किंवा मेडिकल स्टोअर. तेच बरोबर असेल तर तेच पुन्हा सांगा.`
                : `We heard: “${heard}”. We could not tell the business. Please say it again, for example tailoring, tea stall or medical store. If that is right, say the same again.`;
            setVoiceError(msg);
            speakText(msg, langSupport.requested.speechLang);
            return;
          }
        }
        unknownIdeaCountRef.current = 0;
        // A new journey: nothing is answered yet.
        setPlaceAnswered(false);
        setBudgetAnswered(false);
        setOwnerAssumed(false);
        setScstBoth(false);
        setAlsoCategory(null);
        setPickedKind(null);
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
        advanceTo(2);
        speakText(`${copy.gotIt} ${copy.qPlaceTitle}`, langSupport.requested.speechLang);
        return;
      }

      if (currentStep === 2) {
        // Also check direct state alias match
        const lower = text.toLowerCase();
        let stateFound = false;
        let aliasMatchedText = '';
        for (const [stateCodeKey, aliases] of Object.entries(STATE_ALIASES)) {
          const hit = aliases.find((alias) => lower.includes(alias.toLowerCase()));
          if (hit) {
            nextProfile.stateCode = stateCodeKey;
            stateFound = true;
            aliasMatchedText = hit;
            break;
          }
        }
        // Most people say a city ("Lucknow"), not a state: map it to its state.
        const place = resolvePlaceFromCity(text);
        if (!stateFound && place.stateCode) {
          nextProfile.stateCode = place.stateCode;
          stateFound = true;
        }
        let fuzzyPlace: { district: string; stateCode: string } | null = null;
        if (!stateFound && !place.stateCode) {
          fuzzyPlace = fuzzyResolveCity(text);
          if (fuzzyPlace) {
            nextProfile.stateCode = fuzzyPlace.stateCode;
            stateFound = true;
          }
        }
        if (!stateFound && nextProfile.stateCode === profile.stateCode) {
          // Never guess the state silently: subsidies depend on it. Say what we did not find and ask again.
          // A village name or a landmark ("near the sabji mandi") cannot tell us the state: ask for it.
          const msg = UNSURE_RE.test(text)
            ? HOME_MSG.skipPlace[lang3]
            : place.isVillage
            ? HOME_MSG.placeVillage[lang3](placeWordForMessage(text))
            : HOME_MSG.placeNotFound[lang3](placeWordForMessage(text));
          setVoiceError(msg);
          speakText(msg, langSupport.requested.speechLang);
          return;
        }
        if (place.isVillage) {
          nextProfile.zone = 'Rural';
        } else if (place.district && profile.zone !== 'Rural') {
          // Keep "Rural" if the user already said "village" in their idea.
          nextProfile.zone = 'Urban / Metro';
        }
        if (place.district || fuzzyPlace) {
          nextProfile.district = place.district || fuzzyPlace!.district;
        } else {
          // Only a state was named ("UP", "Gujarat"): never keep the town from an earlier answer or demo.
          nextProfile.district = '';
          const firstToken = text.split(/[,\-]/)[0]?.trim();
          const isJustTheState = aliasMatchedText && firstToken.toLowerCase().replace(/\s+/g, ' ') === aliasMatchedText.toLowerCase();
          if (firstToken && firstToken.length >= 2 && firstToken.length <= 30 && !isJustTheState) {
            // A village or small town we do not know: keep what the person said, in proper case.
            nextProfile.district = /^[a-z]/.test(firstToken) ? firstToken.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : firstToken;
          }
        }
        onChangeProfile(nextProfile);
        setPlaceAnswered(true);
        advanceTo(3);
        speakText(`${copy.gotIt} ${copy.qBudgetTitle}`, langSupport.requested.speechLang);
        return;
      }

      if (currentStep === 3) {
        // Total budget in any spoken form: "25 lakh", "dus lakh", "15 लाख", "1.5 crore", "50 hazar".
        const reading = interpretBudget(text);
        if (reading.kind === 'ambiguous') {
          // "100" or "500" with no unit: never guess lakh vs crore. Show two tappable choices.
          const msg = HOME_MSG.budgetAmbiguous[lang3](reading.said);
          setBudgetChoices({ said: reading.said, options: reading.options });
          setVoiceError(msg);
          speakText(msg, langSupport.requested.speechLang);
          return;
        }
        const val = reading.kind === 'amount' ? reading.lakhs : null;
        if (val === null || !Number.isFinite(val) || val < 0.1 || val > 5000) {
          // No usable amount heard: say so and ask again instead of keeping an old value.
          const tooLarge = val !== null && Number.isFinite(val) && val > 5000;
          const msg = UNSURE_RE.test(text)
            ? HOME_MSG.skipBudget[lang3]
            : tooLarge
              ? HOME_MSG.budgetTooLarge[lang3](placeWordForMessage(text))
              : HOME_MSG.budgetNotFound[lang3](placeWordForMessage(text));
          setVoiceError(msg);
          speakText(msg, langSupport.requested.speechLang);
          return;
        }
        nextProfile.fixedCapexLakhs = Number((val * 0.8).toFixed(2));
        nextProfile.workingCapitalLakhs = Number((val * 0.2).toFixed(2));
        nextProfile.projectedYear1SalesLakhs = Math.max(1, Number((val * 2.4).toFixed(0)));
        onChangeProfile(nextProfile);
        setBudgetAnswered(true);
        advanceTo(4);
        speakText(`${copy.gotIt} ${copy.qOwnerTitle}`, langSupport.requested.speechLang);
        return;
      }

      if (currentStep === 4) {
        const owner = parseOwnerAnswer(text);
        setAlsoCategory(null);
        if (owner.kind === 'unknown') {
          const msg = HOME_MSG.ownerNotFound[lang3](placeWordForMessage(text));
          setVoiceError(msg);
          speakText(msg, langSupport.requested.speechLang);
          return;
        }
        if (owner.kind === 'matched') {
          nextProfile.category = owner.category;
          if (owner.ownership) nextProfile.ownership = owner.ownership;
          setOwnerAssumed(false);
          setScstBoth(Boolean(owner.scstBoth));
          setAlsoCategory(owner.also ?? null);
        } else if (owner.kind === 'general') {
          nextProfile.category = 'General';
          setOwnerAssumed(false);
        } else {
          // "I do not know": use General, but show clearly that this is an assumption.
          nextProfile.category = 'General';
          setOwnerAssumed(true);
        }
        onChangeProfile(nextProfile);
        advanceTo(5);
      }
    },
    [profile, onChangeProfile, copy.gotIt, copy.qPlaceTitle, copy.qBudgetTitle, copy.qOwnerTitle, lang3, langSupport.requested.speechLang, gateOpen, advanceTo]
  );

  // The person tapped one of the budget choices (quick amounts, or the "lakh or crore?" question).
  const applyBudgetChoice = useCallback(
    (lakhs: number) => {
      onChangeProfile({
        ...profile,
        fixedCapexLakhs: Number((lakhs * 0.8).toFixed(2)),
        workingCapitalLakhs: Number((lakhs * 0.2).toFixed(2)),
        projectedYear1SalesLakhs: Math.max(1, Number((lakhs * 2.4).toFixed(0))),
      });
      setVoiceError(null);
      setTextInput('');
      setBudgetAnswered(true);
      advanceTo(4);
      speakText(`${copy.gotIt} ${copy.qOwnerTitle}`, langSupport.requested.speechLang);
    },
    [profile, onChangeProfile, advanceTo, copy.gotIt, copy.qOwnerTitle, langSupport.requested.speechLang]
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
      onTranscript: (transcript: string, meta?: { confidence?: number }) => {
        voiceSessionRef.current = null;
        setVoicePhase('idle');
        if (!transcript.trim()) {
          setVoiceError(copy.friendlyMicError);
          return;
        }
        // Question 1: a shaky guess that names no business, or the app's own question
        // heard back through the speaker, is not an idea. Ask again instead of using it.
        if (mode !== 'advisor' && step === 1 && isBadIdeaHearing(transcript, meta?.confidence, detectBusinessKind(transcript) !== 'unknown')) {
          const again = HOME_MSG.ideaEmpty[lang3];
          setVoiceError(again);
          speakText(again, langSupport.requested.speechLang);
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
      onError: (errText) => {
        voiceSessionRef.current = null;
        setVoicePhase('idle');
        setVoiceError(describeVoiceError(language, errText, copy.friendlyMicError));
      },
    });
  };

  // Build plain-language 5 cards. Wording lives in data/homeCards.ts (tested); figures come from displayEcon.
  const fiveCardsBase = useMemo(() => {
    const businessKind = getBusinessKind(businessKindId);
    const texts = buildCardTexts({
      language,
      ownership: profile.ownership || 'Proprietorship',
      district: profile.district || '',
      stateCode: statePolicy.code,
      stateName: statePolicy.name,
      nodalAgency: statePolicy.nodalAgency,
      kind: businessKindId,
      totalBudgetLakhs,
      gst: { goodsLakhs: gstInfo.goodsLakhs, servicesLakhs: gstInfo.servicesLakhs },
      econ: displayEcon,
      schemeName: stacking.capitalSubsidySchemeName,
      totalProjectCostLakhs: stacking.totalProjectCostLakhs,
      cgtmseCoveragePercent: stacking.cgtmseCoveragePercent,
    });
    const card2Sources =
      businessKind.source === 'cdsco'
        ? [OFFICIAL_PORTAL_SOURCES.gst, OFFICIAL_PORTAL_SOURCES.cdsco]
        : businessKind.source === 'fssai'
        ? [OFFICIAL_PORTAL_SOURCES.gst, OFFICIAL_PORTAL_SOURCES.fssai]
        : [OFFICIAL_PORTAL_SOURCES.gst, OFFICIAL_PORTAL_SOURCES.udyam];
    const portalSource = {
      label: statePolicy.nodalPortal.replace(/^https?:\/\//, '').replace(/\/$/, ''),
      url: statePolicy.nodalPortal,
    };

    return [
      {
        id: 'udyam',
        title: copy.cardTitles.udyam,
        icon: FileCheck2,
        summary: texts.udyam.summary,
        highlightMetric: texts.udyam.metric,
        detailModule: 'idea' as ActiveModule,
        indicative: false,
        sources: [OFFICIAL_PORTAL_SOURCES.udyam],
      },
      {
        id: 'licences',
        title: copy.cardTitles.licences,
        icon: ShieldCheck,
        summary: texts.licences.summary,
        highlightMetric: texts.licences.metric,
        detailModule: 'compliance' as ActiveModule,
        indicative: true,
        sources: card2Sources,
      },
      {
        id: 'subsidy',
        title: copy.cardTitles.subsidy,
        icon: IndianRupee,
        summary: texts.subsidy.summary,
        highlightMetric: texts.subsidy.metric,
        detailModule: 'stacker' as ActiveModule,
        indicative: true,
        sources: [OFFICIAL_PORTAL_SOURCES.pmegp, portalSource],
      },
      {
        id: 'loanDpr',
        title: copy.cardTitles.loanDpr,
        icon: FileSpreadsheet,
        summary: texts.loanDpr.summary,
        highlightMetric: texts.loanDpr.metric,
        detailModule: 'dpr' as ActiveModule,
        indicative: true,
        sources: [OFFICIAL_PORTAL_SOURCES.pmegp],
      },
      {
        id: 'office',
        title: copy.cardTitles.office,
        icon: MapPin,
        summary: texts.office.summary,
        highlightMetric: texts.office.metric,
        detailModule: 'legal' as ActiveModule,
        indicative: false,
        sources: [portalSource, OFFICIAL_PORTAL_SOURCES.udyam],
      },
    ];
  }, [profile, statePolicy, stacking, gstInfo, language, copy.cardTitles, businessKindId, displayEcon, totalBudgetLakhs]);

  // Card titles start with a number ("1. Your Udyam steps") and use a middle dot; neither should be read aloud.
  const spokenLine = (t: string) => t.replace(/^\d+\.\s*/, '').replace(/\s*·\s*/g, ', ');
  // One short spoken summary of the roadmap, built only from values the app already computed (no AI).
  const roadmapSummaryBase = useMemo(() => {
    const udyam = fiveCardsBase[0];
    const subsidy = fiveCardsBase[2];
    if (!udyam || !subsidy) return '';
    const name = cleanBusinessName(spokenIdea || profile.enterpriseName, businessKindId, language);
    const place = placeLine(
      profile.district ? localDistrict(profile.district, language) : '',
      localState(statePolicy.code, statePolicy.name, language)
    );
    return [
      HOME_MSG.summaryIntro[lang3](name, place),
      `${spokenLine(udyam.title)}: ${spokenLine(udyam.highlightMetric)}.`,
      `${spokenLine(subsidy.title)}: ${spokenLine(subsidy.highlightMetric)}.`,
      HOME_MSG.listenNote[lang3],
      HOME_MSG.summaryOutro[lang3],
    ].join(' ');
  }, [fiveCardsBase, spokenIdea, profile.enterpriseName, profile.district, businessKindId, language, statePolicy, lang3]);

  // Languages with no hand-written card text (everything except English, Hindi and Marathi) get the finished
  // English card text translated once by the server. If the key is missing, the call is slow or it fails,
  // the English text stays exactly as it was. Never used in the scripted judge demo.
  const needsTranslation = lang3 === 'en' && language !== 'en' && !demoActive && step === 5;
  const [translated, setTranslated] = useState<{ key: string; summary: string; cards: { summary: string; metric: string }[] } | null>(null);
  const [translating, setTranslating] = useState(false);
  const translateKey = useMemo(() => {
    if (!needsTranslation) return '';
    const raw = [language, roadmapSummaryBase, ...fiveCardsBase.map((c) => `${c.summary}|${c.highlightMetric}`)].join('~');
    let h = 0;
    for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) | 0;
    return `${language}-${h}`;
  }, [needsTranslation, language, roadmapSummaryBase, fiveCardsBase]);

  useEffect(() => {
    if (!translateKey || !roadmapSummaryBase) { setTranslating(false); return; }
    if (translated?.key === translateKey) { setTranslating(false); return; }
    const info = getLanguageInfo(language);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 11000);
    let live = true;
    setTranslating(true);
    const items = [...fiveCardsBase.map((c) => c.summary), ...fiveCardsBase.map((c) => c.highlightMetric)];
    fetch('/api/ai/translate-policy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        cacheKey: `home-${translateKey}`,
        targetLanguageCode: language,
        targetLanguageName: info.englishName,
        nativeName: info.nativeName,
        script: info.script,
        title: 'Roadmap',
        summary: roadmapSummaryBase,
        items,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        const ok = d && d.source !== 'fallback' && Array.isArray(d.items) && d.items.length === items.length && typeof d.summary === 'string' && d.summary.trim();
        if (ok) {
          setTranslated({
            key: translateKey,
            summary: d.summary,
            cards: fiveCardsBase.map((_, i) => ({ summary: String(d.items[i] || ''), metric: String(d.items[i + fiveCardsBase.length] || '') })),
          });
        }
      })
      .catch(() => {})
      .finally(() => { window.clearTimeout(timer); if (live) setTranslating(false); });
    return () => { live = false; window.clearTimeout(timer); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translateKey]);

  const useTranslated = !!translated && translated.key === translateKey && !!translateKey;
  const fiveCards = useMemo(
    () =>
      useTranslated && translated
        ? fiveCardsBase.map((c, i) => ({
            ...c,
            summary: translated.cards[i]?.summary || c.summary,
            highlightMetric: translated.cards[i]?.metric || c.highlightMetric,
          }))
        : fiveCardsBase,
    [fiveCardsBase, translated, useTranslated]
  );
  const roadmapSummary = useTranslated && translated ? translated.summary : roadmapSummaryBase;

  // Read the summary aloud once, right after the person finishes the four answers (not on reload, not in the demo).
  useEffect(() => {
    if (step !== 5 || !summaryPendingRef.current || demoActive || !roadmapSummary || translating) return;
    const timer = window.setTimeout(() => {
      if (!summaryPendingRef.current) return;
      summaryPendingRef.current = false;
      stopSpeech();
      speakText(
        roadmapSummary,
        langSupport.requested.speechLang,
        () => setSpeakingCardId('summary'),
        () => setSpeakingCardId((prev) => (prev === 'summary' ? null : prev))
      );
    }, 900);
    return () => window.clearTimeout(timer);
  }, [step, demoActive, roadmapSummary, translating, langSupport.requested.speechLang]);

  // Execute a specific Judge Demo stage (0..6)
  const executeDemoStage = useCallback(
    (stageIndex: number) => {
      stopSpeech();
      setDemoStage(stageIndex);
      const v = DEMO_VARIANTS[demoVariantRef.current];
      const isHi = demoVariantRef.current === 'hi115';
      const demoProfile = isHi ? JUDGE_DEMO_PROFILE_HI : JUDGE_DEMO_PROFILE;
      const demoIdea = isHi ? JUDGE_DEMO_IDEA_SPEECH_HI : JUDGE_DEMO_IDEA_SPEECH_MR;
      const demoQuestion = isHi ? JUDGE_DEMO_ADVISOR_QUESTION_HI : JUDGE_DEMO_ADVISOR_QUESTION_MR;

      if (stageIndex === 0) {
        onSelectLanguage(v.lang);
        onChangeProfile(demoProfile);
        setSpokenIdea(demoIdea);
        setPickedKind(null);
        setOwnerAssumed(false);
        setPlaceAnswered(true);
        setBudgetAnswered(true);
        setAdvisorAnswer(null);
        demoAnswerRef.current = null;
        setAdvisorQuestion('');
        setStep(1);
        speakText(demoIdea, v.speech);
        return;
      }

      if (stageIndex >= 1 && stageIndex <= 5) {
        setStep(5);
        // Round 3 (R3-12): the judge must not see an empty advisor box. From stage 5 the question is already typed in,
        // and at stage 6 the live answer is fetched (without speech) so it is on screen before the advisor stage.
        if (stageIndex >= 4) setAdvisorQuestion(demoQuestion);
        if (stageIndex === 5) {
          void runLiveAdvisorQuestion(JUDGE_DEMO_ADVISOR_QUESTION_EN, {
            overrideProfile: demoProfile,
            overrideLangCode: v.lang,
            speakResult: false,
          });
        }
        const card = fiveCards[stageIndex - 1];
        if (card) {
          setSpeakingCardId(card.id);
          speakText(
            `${card.title}. ${card.summary} ${HOME_MSG.listenNote[v.lang]}`,
            v.speech,
            () => setSpeakingCardId(card.id),
            () => setSpeakingCardId((prev) => (prev === card.id ? null : prev))
          );
        }
        return;
      }

      if (stageIndex === 6) {
        setStep(5);
        setSpeakingCardId(null);
        setAdvisorQuestion(demoQuestion);
        // Bring the question and the answer into view (the page is long, the box sits below the cards).
        window.setTimeout(() => {
          advisorBoxRef.current?.scrollIntoView({
            block: 'center',
            behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          });
        }, 150);
        // The live answer was fetched during the previous stage; read it aloud. If it is missing (slow network), fetch it now.
        const ready = demoAnswerRef.current;
        if (ready) {
          speakText(ready.split('\n').slice(0, 3).join(' '), v.speech);
        } else {
          void runLiveAdvisorQuestion(JUDGE_DEMO_ADVISOR_QUESTION_EN, {
            overrideProfile: demoProfile,
            overrideLangCode: v.lang,
            speakResult: true,
          });
        }
      }
    },
    [onSelectLanguage, onChangeProfile, fiveCards, runLiveAdvisorQuestion]
  );

  const startJudgeDemo = useCallback(
    (variant: DemoVariant = 'mr60') => {
      stopActiveVoice();
      stopSpeech();
      clearDemoTimers();
      demoVariantRef.current = variant;
      setDemoVariant(variant);
      setDemoActive(true);
      setDemoPaused(false);
      setDemoSecondsLeft(DEMO_VARIANTS[variant].totalSec);
      setDemoStage(0);
      executeDemoStage(0);
    },
    [stopActiveVoice, clearDemoTimers, executeDemoStage]
  );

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
      startJudgeDemo(demoVariantProp);
    }
  }, [demoTriggerCount, demoVariantProp, startJudgeDemo]);

  // Self-running 60-second demo timer loop
  useEffect(() => {
    if (!demoActive || demoPaused) {
      clearDemoTimers();
      return;
    }

    demoCountdownRef.current = window.setInterval(() => {
      setDemoSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const stageMs = DEMO_VARIANTS[demoVariant].durations[demoStage] ?? 8000;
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
  }, [demoActive, demoPaused, demoStage, demoVariant, clearDemoTimers, executeDemoStage]);

  const isListening =
    voicePhase === 'listening-speech' || voicePhase === 'recording-fallback';
  const isProcessing = voicePhase === 'transcribing';

  const progressPercent = Math.round((step / 5) * 100);

  return (
    <section
      aria-label="Voice-first MSME Home"
      className="no-print w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-6 space-y-5"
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
                {(demoVariant === 'hi115' ? HOME_MSG.demoBannerTitleHi : HOME_MSG.demoBannerTitle)[lang3](demoStage + 1, demoSecondsLeft)}
              </div>
              <p className="text-sm text-emerald-100 mt-0.5">
                {HOME_MSG.demoBannerBody[lang3]} {lang3 === 'en' ? INDICATIVE_VERIFY_NOTICE : HOME_MSG.listenNote[lang3]}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDemoPaused((p) => !p)}
                className="min-h-[44px] px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
                  className="min-h-[44px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.nextDemoStep}</span>
                </button>
              )}
              <button
                type="button"
                onClick={stopJudgeDemo}
                className="min-h-[44px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
        <div className="flex items-center justify-between text-sm font-bold text-[#0F2A4A]">
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#0F2A4A] px-2 text-xs font-extrabold text-white tabular-nums">{step}</span>
            <span>{copy.stepOf(step, 5)}</span>
          </span>
          {step > 1 && step < 5 && (
            <button
              type="button"
              onClick={() => {
                stopActiveVoice();
                stopSpeech();
                setVoiceError(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0F2A4A] min-h-[44px] px-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.startOver}</span>
            </button>
          )}
        </div>
        <div
          className="flex items-center gap-1.5"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={5}
          aria-label={copy.stepOf(step, 5)}
          data-progress={progressPercent}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className={`h-2.5 flex-1 rounded-full transition-colors duration-300 ${
                n < step ? 'bg-[#15803D]' : n === step ? 'bg-[#15803D] ring-4 ring-emerald-100' : 'bg-stone-300'
              }`}
            />
          ))}
        </div>
      </div>

      {/* STEP 1 OF 5: CLEAN MOBILE-FIRST VOICE HOME SCREEN */}
      {step === 1 && (
        <div className="rise-in relative overflow-hidden bg-white border border-stone-200 rounded-3xl px-5 py-7 sm:px-8 sm:py-10 text-center space-y-6 shadow-[0_8px_30px_-12px_rgba(15,42,74,0.18)]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(21,128,61,0.10),transparent_70%)]" />
          {/* Logo + Tagline + Working Voice Languages */}
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center gap-2 text-[#0F2A4A]">
              <Building2 className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
              <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
                UdyamSetu India
              </span>
              {language !== 'en' && <span className="text-sm font-semibold text-slate-500">उद्यमसेतु</span>}
            </div>
            <p className="hidden sm:block text-sm font-medium text-slate-700 max-w-2xl mx-auto text-balance">
              {topHero.headline}
            </p>
            <p className="hidden sm:block text-xs text-slate-500 max-w-2xl mx-auto leading-relaxed">
              {topHero.voiceLanguagesLine}
            </p>
          </div>

          {/* ONE Large Microphone Primary Action */}
          <div className="relative flex flex-col items-center space-y-4 pt-1">
            <span className="relative inline-flex">
              {!isListening && !isProcessing && (
                <span aria-hidden="true" className="mic-pulse absolute inset-0 rounded-full bg-[#15803D]/30" />
              )}
            <button
              type="button"
              onClick={() => handleMicToggle('step')}
              disabled={isProcessing}
              aria-pressed={isListening}
              aria-label={isListening ? copy.tapToStop : copy.speakIdeaLine}
              className={`relative w-32 h-32 sm:w-36 sm:h-36 rounded-full flex items-center justify-center text-white shadow-xl shadow-emerald-900/25 transition-transform active:scale-95 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0F2A4A] cursor-pointer disabled:opacity-70 ${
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
            </span>

            <div className="space-y-1">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F2A4A] text-balance leading-snug">
                {copy.speakIdeaLine}
              </h1>
              <p className="text-base sm:text-lg text-slate-600">
                {isProcessing
                  ? copy.processingVoice
                  : isListening
                  ? copy.listeningNow
                  : copy.tapMicHint}
              </p>
            </div>
          </div>

          {/* Step 1 asks for the idea: show an earlier idea there only while the judge demo runs, never a stale one (wrong-language sentence after switching language). */}
          {spokenIdea && (step > 1 || demoActive) && (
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
          <div className="relative space-y-2 pt-1">
            <div
              role="group"
              aria-label="Working voice languages"
              className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto snap-x snap-proximity -mx-5 px-5 pb-1 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center sm:overflow-visible"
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
                    className={`snap-start shrink-0 min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#0F2A4A] text-white border-[#0F2A4A] shadow-sm'
                        : 'bg-white text-[#0F2A4A] border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    {lang.nativeName}
                    {lang.code !== 'en' && (
                      <span className={`ml-1 text-xs ${active ? 'text-slate-200' : 'text-slate-600'}`}>
                        ({lang.englishName})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute right-[-1.25rem] top-1 bottom-2 w-10 bg-gradient-to-l from-white to-transparent sm:hidden" />
          </div>

          {/* Typing box (always visible, labelled) and a quiet judge-demo link */}
          <div className="pt-5 border-t border-stone-200 flex flex-col items-center gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleStepInput(textInput, 1);
              }}
              className="w-full max-w-lg space-y-2 text-left rounded-2xl bg-[#F8F7F4] border border-stone-200 p-4"
            >
              <label htmlFor="idea-text" className="block text-sm font-bold text-[#0F2A4A]">
                {HOME_MSG.typeHereLabel[lang3]}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="idea-text"
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={IDEA_PLACEHOLDER[language] ?? IDEA_PLACEHOLDER.en}
                  className="flex-1 min-h-[52px] px-4 rounded-xl border border-stone-300 bg-white text-base text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F2A4A]"
                />
                <button
                  type="submit"
                  className="min-h-[52px] px-6 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-base font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{copy.nextBtn}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>

            <button
              type="button"
              onClick={() => startJudgeDemo()}
              className="min-h-[44px] px-3 py-2 text-sm text-slate-700 hover:text-[#0F2A4A] font-semibold underline underline-offset-4 decoration-stone-400 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-[#15803D] fill-current" aria-hidden="true" />
              <span>{HOME_MSG.demoLink[lang3]}</span>
            </button>

            {/* One-line privacy note */}
            <p className="inline-flex items-center gap-1.5 text-sm text-slate-700 font-medium">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              <span>{copy.privacyNote}</span>
            </p>

            {!deviceCanSpeak && !cloudVoiceAvailable && (
              <p
                role="note"
                className="text-xs sm:text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
              >
                {lang3 === 'hi'
                  ? `🔈 इस डिवाइस में ${langSupport.requested.nativeName} की आवाज़ नहीं है, इसलिए जवाब सिर्फ़ लिखे हुए दिखेंगे। ज़्यादातर Android फ़ोन ${langSupport.requested.nativeName} पढ़कर सुना सकते हैं।`
                  : lang3 === 'mr'
                  ? `🔈 या डिव्हाइसवर ${langSupport.requested.nativeName} आवाज नाही, म्हणून उत्तरे फक्त लिखित दिसतील. बहुतेक Android फोन ${langSupport.requested.nativeName} वाचून दाखवू शकतात.`
                  : `🔈 This device has no ${langSupport.requested.englishName} voice, so answers are shown as text only. Most Android phones can read ${langSupport.requested.nativeName} aloud.`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* STEPS 2, 3, 4 OF 5: MAX 3 SHORT SPOKEN FOLLOW-UP QUESTIONS */}
      {(step === 2 || step === 3 || step === 4) && (
        <div className="rise-in bg-white border border-stone-200 rounded-3xl px-5 py-6 sm:px-8 sm:py-8 space-y-6 shadow-[0_8px_30px_-12px_rgba(15,42,74,0.18)]">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2A4A] text-balance leading-snug">
                {step === 2
                  ? copy.qPlaceTitle
                  : step === 3
                  ? copy.qBudgetTitle
                  : copy.qOwnerTitle}
              </h2>
              <p className="text-base text-slate-600">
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
              className={`min-h-[60px] w-full sm:w-auto sm:min-w-[300px] px-6 py-3.5 rounded-2xl text-white text-lg font-bold inline-flex items-center justify-center gap-3 shadow-lg shadow-emerald-900/20 cursor-pointer transition-colors ${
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
            <div className="grid grid-cols-2 gap-2">
              {QUICK_PLACES.map((place) => (
                <button
                  key={place.label}
                  type="button"
                  onClick={() => {
                    if (!gateOpen()) return;
                    onChangeProfile({
                      ...profile,
                      stateCode: place.stateCode,
                      district: place.district,
                    });
                    setVoiceError(null);
                    setPlaceAnswered(true);
                    advanceTo(3);
                    speakText(`${copy.gotIt} ${copy.qBudgetTitle}`, langSupport.requested.speechLang);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-white hover:border-[#15803D] hover:bg-emerald-50 text-left text-base font-semibold text-[#0F2A4A] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{(PLACE_CHIP_LABELS[place.district] ?? { en: place.label, hi: place.label, mr: place.label })[lang3]}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {step === 3 && budgetChoices && (
            <div role="group" aria-label={HOME_MSG.budgetAmbiguous[lang3](budgetChoices.said)} className="space-y-2">
              <p className="text-sm font-semibold text-[#0F2A4A]">{HOME_MSG.budgetAmbiguous[lang3](budgetChoices.said)}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {budgetChoices.options.map((lakhs) => (
                  <button
                    key={lakhs}
                    type="button"
                    data-testid="budget-choice"
                    onClick={() => {
                      if (!gateOpen()) return;
                      applyBudgetChoice(lakhs);
                    }}
                    className="min-h-[52px] px-4 py-3 rounded-xl border-2 border-[#0F2A4A] bg-white hover:bg-stone-100 text-base font-bold text-[#0F2A4A] tabular-nums cursor-pointer"
                  >
                    {fmtLakhs(lakhs, language).replace(/\.00(?=\s|$)/, '')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && !budgetChoices && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {QUICK_BUDGETS.map((lakhs) => (
                <button
                  key={lakhs}
                  type="button"
                  onClick={() => {
                    if (!gateOpen()) return;
                    applyBudgetChoice(lakhs);
                  }}
                  className="min-h-[48px] px-2 py-2 rounded-xl border border-stone-300 bg-white hover:border-[#15803D] hover:bg-emerald-50 text-base font-bold text-[#0F2A4A] tabular-nums cursor-pointer transition-colors"
                >
                  {fmtLakhs(lakhs, language).replace(/\.00(?=\s|$)/, '')}
                </button>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-2 gap-2">
              {QUICK_OWNERS.map((owner) => (
                <button
                  key={owner.label}
                  type="button"
                  onClick={() => {
                    if (!gateOpen()) return;
                    onChangeProfile({
                      ...profile,
                      category: owner.category,
                      ownership: owner.ownership,
                    });
                    setOwnerAssumed(false);
                    setScstBoth(owner.key === 'scst');
                    setAlsoCategory(null);
                    setVoiceError(null);
                    advanceTo(5);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-white hover:border-[#15803D] hover:bg-emerald-50 text-left text-base font-semibold text-[#0F2A4A] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{ownerChipLabel(owner.key, langSupport.effective.code, lang3)}</span>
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
              className="flex-1 min-h-[52px] px-4 rounded-xl border border-stone-300 bg-white text-base text-[#0F172A] placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="min-h-[52px] px-6 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-base font-bold cursor-pointer"
            >
              {copy.nextBtn}
            </button>
          </form>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                if (!gateOpen()) return;
                setVoiceError(null);
                // Show the earlier answer again so the person can fix one word instead of retyping it.
                const prevStep = (step > 1 ? step - 1 : 1) as HomeStep;
                setTextInput(
                  prevStep === 1
                    ? spokenIdea
                    : prevStep === 2
                    ? profile.district || ''
                    : prevStep === 3 && budgetAnswered
                    ? `${Number(totalBudgetLakhs.toFixed(2))} ${lang3 === 'en' ? 'lakh' : 'लाख'}`
                    : ''
                );
                advanceTo(prevStep);
              }}
              className="min-h-[44px] px-3 py-2 text-sm font-semibold text-slate-700 hover:text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{copy.backBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                // Skip never invents an answer: city and budget are re-asked, the owner is shown as assumed.
                if (step === 2 && !placeAnswered) {
                  setVoiceError(HOME_MSG.skipPlace[lang3]);
                  return;
                }
                if (step === 3 && !budgetAnswered) {
                  setVoiceError(HOME_MSG.skipBudget[lang3]);
                  return;
                }
                setVoiceError(null);
                if (!gateOpen()) return;
                if (step === 4) {
                  setOwnerAssumed(true);
                  onChangeProfile({ ...profile, category: 'General' });
                  advanceTo(5);
                  return;
                }
                advanceTo((step < 5 ? step + 1 : 5) as HomeStep);
              }}
              className="min-h-[44px] px-3 py-2 text-sm font-semibold text-[#0F2A4A] hover:underline cursor-pointer"
            >
              {HOME_MSG.skip[lang3]} →
            </button>
          </div>
        </div>
      )}

      {/* STEP 5 OF 5: SIMPLE 5-CARD RESULT + LIVE ADVISOR QUESTION */}
      {step === 5 && (
        <div className="space-y-4">
          {/* Roadmap header: business name, then place / budget / owner chips */}
          <div className="rise-in rounded-3xl bg-gradient-to-br from-[#0F2A4A] to-[#17406E] text-white p-5 sm:p-7 shadow-[0_10px_30px_-12px_rgba(15,42,74,0.55)] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-3 min-w-0">
              <h2 className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-emerald-200">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{copy.resultsHeading}</span>
              </h2>
              <p className="font-display text-2xl sm:text-3xl font-extrabold leading-snug text-balance">
                {cleanBusinessName(spokenIdea || profile.enterpriseName, businessKindId, language)}
              </p>
              <p className="flex flex-wrap items-center gap-2 text-sm sm:text-base">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/25 px-3 py-1.5 font-semibold">
                  <MapPin className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" />
                  {placeLine(profile.district ? localDistrict(profile.district, language) : '', localState(statePolicy.code, statePolicy.name, language))}
                </span>
                <span className="inline-flex items-center rounded-full bg-white/12 border border-white/25 px-3 py-1.5 font-semibold tabular-nums">
                  {HOME_MSG.budgetWord[lang3]} {fmtLakhs(totalBudgetLakhs, language).replace(/\.00(?=\s|$)/, '')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/12 border border-white/25 px-3 py-1.5 font-semibold">
                  {scstBoth && profile.category === 'SC' ? 'SC / ST' : localCategory(profile.category, language)}
                  {alsoCategory && alsoCategory !== profile.category ? ` + ${localCategory(alsoCategory, language)}` : ''}
                  {ownerAssumed && (
                    <span className="ml-1 text-xs font-bold text-amber-300">({HOME_MSG.assumedTag[lang3]})</span>
                  )}
                </span>
                <span className="inline-flex items-center rounded-full bg-white/12 border border-white/25 px-3 py-1.5 font-semibold">
                  {localOwnership(profile.ownership || 'Proprietorship', language)}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => speakCardAloud('summary', roadmapSummary)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/40 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                {speakingCardId === 'summary' ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
                {HOME_MSG.hearSummary[lang3]}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/40 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {copy.startOver}
              </button>
            </div>
          </div>

          {ownerAssumed && (
            <div role="note" className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="font-bold">{HOME_MSG.ownerAssumedTitle[lang3]}</div>
                <p>{HOME_MSG.ownerAssumedBody[lang3]}</p>
              </div>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="min-h-[44px] px-4 rounded-xl border border-[#B45309] bg-white text-[#0F2A4A] font-bold cursor-pointer shrink-0"
              >
                {HOME_MSG.change[lang3]}
              </button>
            </div>
          )}

          {/* 5 High-Contrast, Jargon-Free Cards: icon, title, one-line metric, summary, then actions and sources */}
          <div className="grid grid-cols-1 gap-4">
            {fiveCards.map((card, idx) => {
              const Icon = card.icon;
              const isSpeaking = speakingCardId === card.id;
              const isDemoHighlighted = demoActive && demoStage === idx + 1;
              const tone = CARD_TONES[idx % CARD_TONES.length];

              return (
                <article
                  key={card.id}
                  style={{ animationDelay: `${Math.min(idx, 5) * 60}ms` }}
                  className={`rise-in bg-white rounded-2xl p-5 sm:p-6 border transition-shadow space-y-4 shadow-[0_6px_20px_-14px_rgba(15,42,74,0.35)] ${
                    isDemoHighlighted
                      ? 'border-[#15803D] ring-2 ring-[#15803D]/30 shadow-md'
                      : 'border-stone-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${tone}`}>
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F2A4A] leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-base font-bold text-[#15803D] tabular-nums leading-snug">
                        {card.highlightMetric}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      speakCardAloud(
                        card.id,
                        `${card.title}. ${card.summary}${card.indicative ? ` ${HOME_MSG.listenNote[lang3]}` : ''}`
                      )
                    }
                    className={`min-h-[48px] px-5 py-2.5 rounded-full font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
                      isSpeaking
                        ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                        : 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{copy.stopAudio}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{copy.listenCard}</span>
                      </>
                    )}
                  </button>

                  <p className="text-base sm:text-lg text-[#0F172A] leading-7">
                    {card.summary}
                  </p>

                  {card.id === 'licences' && businessKindId === 'unknown' && (
                    <div className="space-y-2" data-testid="closest-business">
                      <p className="text-sm font-bold text-[#0F2A4A]">{HOME_MSG.closestTitle[lang3]}</p>
                      <div className="flex flex-wrap gap-2">
                        {CLOSEST_CHOICES.map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setPickedKind(id);
                              const hint = getBusinessKind(id).sectorHint;
                              if (hint) onChangeProfile({ ...profile, sector: hint });
                            }}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-sm font-semibold text-[#0F2A4A] cursor-pointer"
                          >
                            {pickLang3(getBusinessKind(id).label, language)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {card.id === 'licences' && pickedKind && (
                    <p className="text-sm font-semibold text-slate-700">{HOME_MSG.closestChosen[lang3]}</p>
                  )}

                  {card.indicative && (
                    <p className="inline-flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm font-semibold text-amber-900">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
                      <span>{copy.indicativeNote}</span>
                    </p>
                  )}

                  {/* Sources line + More detail link */}
                  <div className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-700">
                      <span className="font-semibold text-slate-700">{copy.sourcesLabel}:</span>
                      {card.sources.map((src, sIdx) => (
                        <React.Fragment key={src.url}>
                          {sIdx > 0 && <span aria-hidden="true">·</span>}
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0F2A4A] font-semibold underline underline-offset-2 hover:text-[#15803D] inline-flex items-center gap-1 min-h-[44px] px-1"
                          >
                            <span>{src.label}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        </React.Fragment>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenDetailModule(card.detailModule)}
                      className="min-h-[44px] px-3 rounded-lg text-sm font-bold text-[#0F2A4A] hover:bg-stone-100 inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer transition-colors"
                    >
                      <span>{copy.moreDetail}</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* One page to carry: first step, papers, bank script, never-pay list, who to ask. Print or WhatsApp. */}
          <CarryThisSummary
            language={language}
            lang3={lang3}
            businessName={cleanBusinessName(spokenIdea || profile.enterpriseName, businessKindId, language)}
            placeText={placeLine(profile.district ? localDistrict(profile.district, language) : '', localState(statePolicy.code, statePolicy.name, language))}
            budgetText={fmtLakhs(totalBudgetLakhs, language).replace(/\.00(?=\s|$)/, '')}
            districtText={profile.district ? localDistrict(profile.district, language) : ''}
            budgetWords={HOME_MSG.budgetWord[lang3]}
          />

          {/* Start selling: who will buy from you? Shows only the matching path (GeM, TReDS, IEC or local sales). */}
          <StartSellingSection
            language={language}
            speakingCardId={speakingCardId}
            onSpeak={speakCardAloud}
            listenLabel={copy.listenCard}
            stopLabel={copy.stopAudio}
          />

          {/* Export and growth (only where export is realistic) and How to start (every business). Collapsed by default. */}
          <ExportGrowthSection
            kind={businessKindId}
            language={language}
            speakingCardId={speakingCardId}
            onSpeak={speakCardAloud}
            listenLabel={copy.listenCard}
            stopLabel={copy.stopAudio}
          />

          {/* Live Advisor Question Box (Interactive + Used Live in 60s Judge Demo Stage 7) */}
          <div
            ref={advisorBoxRef}
            className={`rise-in bg-white rounded-2xl p-5 sm:p-6 border space-y-4 shadow-[0_6px_20px_-14px_rgba(15,42,74,0.35)] ${
              demoActive && demoStage >= 5
                ? 'border-[#15803D] ring-2 ring-[#15803D]/30 shadow-md'
                : 'border-stone-200'
            }`}
          >
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-[#0F2A4A]">
                {copy.askQuestionHeading}
              </h3>
              <p className="text-sm text-slate-700">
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
                className="flex-1 min-h-[52px] px-4 rounded-xl border border-stone-300 bg-white text-base text-[#0F172A] placeholder:text-slate-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleMicToggle('advisor')}
                  disabled={advisorLoading || isProcessing}
                  aria-label={HOME_MSG.speakAdvisor[lang3]}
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
                <span>{HOME_MSG.advisorChecking[lang3]}</span>
              </div>
            )}

            {advisorNotice && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-sm text-amber-950">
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
                        ? HOME_MSG.advisorRuleChecked[lang3]
                        : HOME_MSG.advisorAnswer[lang3]}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => speakCardAloud('advisor-answer', advisorAnswer)}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-lg border border-stone-300 bg-white text-[#0F2A4A] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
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
            <p className="inline-flex items-center gap-1.5 text-sm text-slate-700 font-medium pt-1">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              <span>{copy.privacyNote}</span>
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
