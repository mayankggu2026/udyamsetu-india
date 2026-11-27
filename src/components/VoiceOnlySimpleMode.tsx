import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Headset,
  HelpCircle,
  Landmark,
  LayoutGrid,
  Loader2,
  MapPin,
  Mic,
  Navigation,
  PhoneCall,
  Printer,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  Square,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DocumentStatusMap } from './DocumentStatusMap';
import { useDetectLocation } from '../hooks/useDetectLocation';
import { useDocumentStatusMap } from '../hooks/useDocumentStatusMap';
import {
  getLanguageInfo,
  getUiStrings,
  resolveLanguageSupport,
} from '../data/languages';
import { STATE_POLICIES, getStatePolicy } from '../data/statePolicies';
import {
  EnterpriseProfile,
  LanguageCode,
  MsmeSector,
  UserMode,
} from '../types/msme';
import { calculatePolicyStack, generateDprProjections } from '../utils/calculations';
import {
  buildLaymanEndToEndHandbook,
  getSectorIconEmoji,
} from '../utils/laymanEndToEndGuide';
import {
  speakText,
  startResilientVoiceInput,
  stopSpeech,
  VoiceInputPhase,
  VoiceSessionHandle,
} from '../utils/speech';
import {
  buildLocalizedConfirmSpeech,
  buildLocalizedSummarySpeech,
  formatLocalizedLakhsReadback,
  getSimpleVoiceLocalizedCopy,
  shouldAllowConfirmPhaseReentry,
  SimpleQuestionId,
} from '../utils/simpleVoiceHelpers';
import { detectVoiceConfirmation } from '../utils/voiceNavigation';
import { parseProfileVoiceCommand, STATE_ALIASES } from '../utils/voiceProfileParser';
import { getHeaderExpertLabel } from '../utils/expertDesk';

interface VoiceOnlySimpleModeProps {
  profile: EnterpriseProfile;
  onChangeProfile: (updated: EnterpriseProfile) => void;
  userMode: UserMode;
  onChangeUserMode: (mode: UserMode) => void;
  language: LanguageCode;
  onOpenLanguageModal: () => void;
  onExitSimpleMode: () => void;
  onShareConfiguration: () => Promise<boolean>;
  onOpenAskExpert?: () => void;
}

type QuestionId = 'idea' | 'location' | 'investment' | 'turnover' | 'support';
type GuideTabId = 'plan' | 'documents' | 'offices' | 'askVoice';

const QUESTION_ORDER: QuestionId[] = ['idea', 'location', 'investment', 'turnover', 'support'];

const QUICK_SECTORS: MsmeSector[] = [
  'Agri & Food Processing',
  'Manufacturing',
  'Textiles & Apparel',
  'Services',
  'Trading / Retail',
  'EV & Green Energy',
];

export const VoiceOnlySimpleMode: React.FC<VoiceOnlySimpleModeProps> = ({
  profile,
  onChangeProfile,
  userMode,
  onChangeUserMode,
  language,
  onOpenLanguageModal,
  onExitSimpleMode,
  onShareConfiguration,
  onOpenAskExpert,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);
  const expertLabel = getHeaderExpertLabel(language);
  const langSupport = resolveLanguageSupport(language);
  const effCode = langSupport.effective.code;
  const voiceCopy = useMemo(() => getSimpleVoiceLocalizedCopy(effCode), [effCode]);

  const [stepIndex, setStepIndex] = useState<number>(0); // 0..4 questions, 5 = end-to-end guide
  const [phase, setPhase] = useState<'ask' | 'confirm'>('ask');
  const [activeGuideTab, setActiveGuideTab] = useState<GuideTabId>('plan');
  const [capturedSummaryText, setCapturedSummaryText] = useState<string>('');
  const [supportContactNote, setSupportContactNote] = useState<string>(
    userMode === 'advisor'
      ? voiceCopy.supportOptions.cscAdvisor.readback
      : voiceCopy.supportOptions.bankReady.readback
  );
  const [manualInput, setManualInput] = useState<string>('');
  const [voicePhase, setVoicePhase] = useState<VoiceInputPhase>('idle');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [interimText, setInterimText] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [captureMethodNote, setCaptureMethodNote] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState<boolean>(false);
  const [dicInfo, setDicInfo] = useState<{
    address: string;
    mapUri: string;
    officer?: string;
    timings?: string;
  } | null>(null);
  const [dicResolved, setDicResolved] = useState<boolean>(false);

  // Built-in Voice Q&A State (Tab 4 inside Single Window)
  const [qaInput, setQaInput] = useState<string>('');
  const [qaQuestionAsked, setQaQuestionAsked] = useState<string>('');
  const [qaAnswer, setQaAnswer] = useState<string>('');
  const [qaLoading, setQaLoading] = useState<boolean>(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [qaVoicePhase, setQaVoicePhase] = useState<VoiceInputPhase>('idle');

  const voiceHandleRef = useRef<VoiceSessionHandle | null>(null);
  const qaVoiceHandleRef = useRef<VoiceSessionHandle | null>(null);
  const profileRef = useRef<EnterpriseProfile>(profile);
  profileRef.current = profile;

  const locationHook = useDetectLocation({
    language,
    onDetected: ({ stateCode, stateName, district }) => {
      const updated = {
        ...profileRef.current,
        stateCode,
        district,
      };
      onChangeProfile(updated);
      const readback = `${district}, ${stateName}`;
      setCapturedSummaryText(readback);
      setVoiceFeedback(null);
      setPhase('confirm');
      speakAndAutoConfirmListen(buildConfirmSpeech(readback));
    },
  });
  const hasAutoSpokenSummaryRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);

  const statePolicy = useMemo(() => getStatePolicy(profile.stateCode), [profile.stateCode]);
  const stacking = useMemo(
    () => calculatePolicyStack(profile, statePolicy),
    [profile, statePolicy]
  );
  const dpr = useMemo(
    () => generateDprProjections(profile, stacking, statePolicy),
    [profile, stacking, statePolicy]
  );

  const handbook = useMemo(
    () =>
      buildLaymanEndToEndHandbook({
        profile,
        statePolicy,
        stacking,
        dpr,
        language,
        liveDicAddress: dicInfo?.address,
        liveDicMapUri: dicInfo?.mapUri,
      }),
    [profile, statePolicy, stacking, dpr, language, dicInfo]
  );

  const docStatusHook = useDocumentStatusMap({
    profile,
    statePolicy,
    language,
  });

  const isListening = voicePhase !== 'idle';
  const isQaListening = qaVoicePhase !== 'idle';
  const isSummaryStep = stepIndex >= QUESTION_ORDER.length;
  const activeQuestionId = QUESTION_ORDER[Math.min(stepIndex, QUESTION_ORDER.length - 1)];

  const questionMeta = useMemo((): {
    stepLabel: string;
    question: string;
    spokenPrompt: string;
    exampleHint: string;
  } => {
    switch (activeQuestionId) {
      case 'idea':
        return {
          stepLabel: '1/5',
          question: ui.simpleQ1,
          spokenPrompt: `${ui.simpleStepPrefix} 1. ${ui.simpleQ1} ${ui.simpleQ1Hint}`,
          exampleHint: ui.simpleQ1Hint,
        };
      case 'location':
        return {
          stepLabel: '2/5',
          question: ui.simpleQ2,
          spokenPrompt: `${ui.simpleStepPrefix} 2. ${ui.simpleQ2} ${ui.simpleQ2Hint}`,
          exampleHint: ui.simpleQ2Hint,
        };
      case 'investment':
        return {
          stepLabel: '3/5',
          question: ui.simpleQ3,
          spokenPrompt: `${ui.simpleStepPrefix} 3. ${ui.simpleQ3} ${ui.simpleQ3Hint}`,
          exampleHint: ui.simpleQ3Hint,
        };
      case 'turnover':
        return {
          stepLabel: '4/5',
          question: ui.simpleQ4,
          spokenPrompt: `${ui.simpleStepPrefix} 4. ${ui.simpleQ4} ${ui.simpleQ4Hint}`,
          exampleHint: ui.simpleQ4Hint,
        };
      case 'support':
        return {
          stepLabel: '5/5',
          question: ui.simpleQ5,
          spokenPrompt: `${ui.simpleStepPrefix} 5. ${ui.simpleQ5} ${ui.simpleQ5Hint}`,
          exampleHint: ui.simpleQ5Hint,
        };
    }
  }, [activeQuestionId, ui]);

  useEffect(() => {
    isMountedRef.current = true;
    const introTimer = window.setTimeout(() => {
      if (!isMountedRef.current) return;
      speakText(
        `${ui.simpleStepPrefix} 1. ${ui.simpleQ1} ${ui.simpleQ1Hint}`,
        langInfo.speechLang,
        () => {
          if (isMountedRef.current) {
            setIsSpeaking(true);
            setSpeakingTag('question');
          }
        },
        () => {
          if (isMountedRef.current) {
            setIsSpeaking(false);
            setSpeakingTag(null);
          }
        }
      );
    }, 180);

    return () => {
      isMountedRef.current = false;
      window.clearTimeout(introTimer);
      voiceHandleRef.current?.cancel();
      qaVoiceHandleRef.current?.cancel();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!isSummaryStep) {
      hasAutoSpokenSummaryRef.current = false;
      setDicResolved(false);
      return;
    }
    let cancelled = false;
    setDicResolved(false);
    const districtLabel = profile.district || statePolicy.name;
    const fallbackUri = `https://www.google.com/maps/search/${encodeURIComponent(
      `District Industries Centre (DIC) ${districtLabel}, ${statePolicy.name}`
    )}`;
    setDicInfo({
      address: `${statePolicy.nodalAgency} — District Industries Centre (DIC), ${districtLabel}, ${statePolicy.name}`,
      mapUri: fallbackUri,
    });

    fetch('/api/ai/nearby-offices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        district: profile.district,
        stateName: statePolicy.name,
        sector: profile.sector,
        facilityType: 'District Industries Centre (DIC)',
        languageCode: langSupport.effective.code,
        languageName: langSupport.effective.englishName,
        nativeName: langSupport.effective.nativeName,
        script: langSupport.effective.script,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const firstPlace = Array.isArray(data?.places) ? data.places[0] : null;
        if (data?.addressHint || firstPlace?.title) {
          setDicInfo({
            address:
              data.addressHint ||
              `${firstPlace.title}${
                firstPlace.snippets?.[0] ? ` · ${firstPlace.snippets[0]}` : ` (${districtLabel}, ${statePolicy.name})`
              }`,
            mapUri: firstPlace?.uri || fallbackUri,
            officer: data?.officerDesignation,
            timings: data?.officeHours,
          });
        }
      })
      .catch(() => {
        // Keep clean fallback DIC text
      })
      .finally(() => {
        if (!cancelled) setDicResolved(true);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isSummaryStep,
    profile.district,
    profile.sector,
    statePolicy.name,
    statePolicy.nodalAgency,
    langSupport.effective.code,
    langSupport.effective.englishName,
    langSupport.effective.nativeName,
    langSupport.effective.script,
  ]);

  const buildSummarySpeechText = (overrideDicAddress?: string): string => {
    const dicLabel =
      overrideDicAddress ||
      dicInfo?.address ||
      `District Industries Centre, ${profile.district || statePolicy.name}, ${statePolicy.name}`;
    return buildLocalizedSummarySpeech(effCode, {
      districtLabel: profile.district || statePolicy.name,
      stateName: statePolicy.name,
      sector: profile.sector,
      totalBenefitLakhs: stacking.totalCombinedBenefitLakhs,
      capitalGrantLakhs: stacking.effectiveCapitalSubsidyLakhs,
      dicAddress: dicLabel,
      ui,
    });
  };

  useEffect(() => {
    if (!isSummaryStep || hasAutoSpokenSummaryRef.current) return;

    const triggerSummarySpeech = () => {
      if (hasAutoSpokenSummaryRef.current) return;
      hasAutoSpokenSummaryRef.current = true;
      speakWithTag('summary-intro', buildSummarySpeechText());
    };

    if (dicResolved) {
      triggerSummarySpeech();
      return;
    }

    const waitTimer = window.setTimeout(triggerSummarySpeech, 1600);
    return () => window.clearTimeout(waitTimer);
  }, [isSummaryStep, dicResolved]);

  const speakWithTag = (tag: string, text: string) => {
    if (isSpeaking && speakingTag === tag) {
      stopSpeech();
      setIsSpeaking(false);
      setSpeakingTag(null);
      return;
    }
    stopSpeech();
    speakText(
      text,
      langInfo.speechLang,
      () => {
        if (isMountedRef.current) {
          setIsSpeaking(true);
          setSpeakingTag(tag);
        }
      },
      () => {
        if (isMountedRef.current) {
          setIsSpeaking(false);
          setSpeakingTag(null);
        }
      }
    );
  };

  const formatRupeesReadback = (lakhs: number): string =>
    formatLocalizedLakhsReadback(lakhs, effCode);

  const buildConfirmSpeech = (valueLabel: string): string =>
    buildLocalizedConfirmSpeech(effCode, valueLabel, ui.simpleConfirmPrompt);

  const applyAnswerForCurrentQuestion = (rawAnswer: string) => {
    const text = rawAnswer.trim();
    if (!text) return;

    if (phase === 'confirm') {
      const verdict = detectVoiceConfirmation(text);
      if (verdict === 'confirm') {
        handleConfirmAndNext();
        return;
      }
      if (verdict === 'reject') {
        handleRetryQuestion();
        return;
      }
      if (
        !shouldAllowConfirmPhaseReentry(
          activeQuestionId as SimpleQuestionId,
          text,
          profileRef.current
        )
      ) {
        setVoiceFeedback(voiceCopy.confirmRetryHint);
        speakAndAutoConfirmListen(voiceCopy.confirmRetryHint);
        return;
      }
    }

    const curr = profileRef.current;
    let nextProfile: EnterpriseProfile = { ...curr };
    let readback = '';

    if (activeQuestionId === 'idea') {
      const parsed = parseProfileVoiceCommand(text, curr);
      nextProfile = parsed.updatedProfile;
      if (!parsed.appliedChanges.some((c) => c.startsWith('Unit Name'))) {
        const cleanIdeaTitle = text.replace(/^(i want to start|start|my business is|business is)\s+/i, '').trim();
        if (cleanIdeaTitle.length >= 3) {
          nextProfile.enterpriseName = cleanIdeaTitle.slice(0, 48);
        }
      }
      onChangeProfile(nextProfile);
      const localizedSector = voiceCopy.sectorLabels[nextProfile.sector] ?? nextProfile.sector;
      readback =
        nextProfile.enterpriseName.toLowerCase() === nextProfile.sector.toLowerCase()
          ? localizedSector
          : `${localizedSector} — ${nextProfile.enterpriseName}`;
      setCapturedSummaryText(readback);
      setPhase('confirm');
      speakAndAutoConfirmListen(buildConfirmSpeech(readback));
      return;
    }

    if (activeQuestionId === 'location') {
      const parsed = parseProfileVoiceCommand(text, curr);
      nextProfile = parsed.updatedProfile;
      if (!parsed.appliedChanges.some((c) => c.startsWith('District'))) {
        const matchedState = STATE_POLICIES.find((s) => s.code === nextProfile.stateCode);
        const aliasesToStrip = [
          ...(matchedState ? [matchedState.name] : []),
          ...(STATE_ALIASES[nextProfile.stateCode] ?? []),
        ].sort((a, b) => b.length - a.length);

        let cleanedDistrictSource = text;
        for (const alias of aliasesToStrip) {
          const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          cleanedDistrictSource = cleanedDistrictSource.replace(new RegExp(escaped, 'ig'), ' ');
        }
        cleanedDistrictSource = cleanedDistrictSource
          .replace(/(?:district|जिला|जिल्हा|জেলা|மாவட்டம்|జిల్లా|state|राज्य|in|at|from|में|,)/ig, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const candidateCity = cleanedDistrictSource.split(/\s+/).slice(0, 2).join(' ').trim();
        if (candidateCity.length >= 2) {
          nextProfile.district = candidateCity.replace(/\b[a-z]/g, (c) => c.toUpperCase());
        }
      }
      onChangeProfile(nextProfile);
      const st = getStatePolicy(nextProfile.stateCode);
      readback = `${nextProfile.district || st.name}, ${st.name}`;
      setCapturedSummaryText(readback);
      setPhase('confirm');
      speakAndAutoConfirmListen(buildConfirmSpeech(readback));
      return;
    }

    if (activeQuestionId === 'investment') {
      let parsed = parseProfileVoiceCommand(text, curr);
      if (!parsed.appliedChanges.some((c) => c.startsWith('Fixed Capex'))) {
        parsed = parseProfileVoiceCommand(`investment ${text}`, curr);
      }
      nextProfile = parsed.updatedProfile;
      nextProfile.tier =
        nextProfile.fixedCapexLakhs <= 100
          ? 'Micro'
          : nextProfile.fixedCapexLakhs <= 1000
          ? 'Small'
          : 'Medium';
      if (nextProfile.workingCapitalLakhs <= 0) {
        nextProfile.workingCapitalLakhs = Math.max(1, Math.round(nextProfile.fixedCapexLakhs * 0.2));
      }
      onChangeProfile(nextProfile);
      readback = formatRupeesReadback(nextProfile.fixedCapexLakhs);
      setCapturedSummaryText(readback);
      setPhase('confirm');
      speakAndAutoConfirmListen(buildConfirmSpeech(readback));
      return;
    }

    if (activeQuestionId === 'turnover') {
      let parsed = parseProfileVoiceCommand(text, curr);
      if (!parsed.appliedChanges.some((c) => c.startsWith('Annual Turnover'))) {
        parsed = parseProfileVoiceCommand(`turnover ${text}`, curr);
      }
      nextProfile = parsed.updatedProfile;
      onChangeProfile(nextProfile);
      readback = `${formatRupeesReadback(nextProfile.projectedYear1SalesLakhs)} ${voiceCopy.perYearUnit}`;
      setCapturedSummaryText(readback);
      setPhase('confirm');
      speakAndAutoConfirmListen(buildConfirmSpeech(readback));
      return;
    }

    if (activeQuestionId === 'support') {
      const lower = text.toLowerCase();
      if (/(csc|vle|advisor|agent|सीएससी|वीएलई)/i.test(lower)) {
        onChangeUserMode('advisor');
        setSupportContactNote(voiceCopy.supportOptions.cscAdvisor.readback);
        readback = voiceCopy.supportOptions.cscAdvisor.readback;
      } else if (
        /(need help|not yet|don't have|open.*account|new.*account|\bno\b|\bnahi\b|नहीं|खुलवाना|नया खाता|नवीन|இல்லை|না|ഇല്ല|नाही|కాదు|નથી|ಇಲ್ಲ|ਨਹੀਂ|ନାହିଁ|दরকার|चाहिए)/i.test(
          lower
        )
      ) {
        onChangeUserMode('self');
        setSupportContactNote(voiceCopy.supportOptions.needHelp.readback);
        readback = voiceCopy.supportOptions.needHelp.readback;
      } else if (/(मदद|सहायता|உதவி|സഹായം|সাহায্য|మద్దతు|मदत|મદદ|ಸಹಾಯ|ਮਦਦ|ସାହାଯ୍ୟ)/i.test(lower)) {
        onChangeUserMode('advisor');
        setSupportContactNote(voiceCopy.supportOptions.cscAdvisor.readback);
        readback = voiceCopy.supportOptions.cscAdvisor.readback;
      } else {
        onChangeUserMode('self');
        setSupportContactNote(voiceCopy.supportOptions.bankReady.readback);
        readback = voiceCopy.supportOptions.bankReady.readback;
      }
      setCapturedSummaryText(readback);
      setPhase('confirm');
      speakAndAutoConfirmListen(buildConfirmSpeech(readback));
    }
  };

  const speakAndAutoConfirmListen = (spokenText: string) => {
    speakText(
      spokenText,
      langInfo.speechLang,
      () => {
        if (isMountedRef.current) {
          setIsSpeaking(true);
          setSpeakingTag('confirm');
        }
      },
      () => {
        if (!isMountedRef.current) return;
        setIsSpeaking(false);
        setSpeakingTag(null);
        startMicCapture();
      }
    );
  };

  const startMicCapture = () => {
    voiceHandleRef.current?.cancel();
    voiceHandleRef.current = null;
    setVoiceFeedback(null);
    setInterimText('');
    setCaptureMethodNote(null);

    voiceHandleRef.current = startResilientVoiceInput({
      speechLang: langInfo.speechLang,
      languageCode: language,
      languageName: langInfo.englishName,
      nativeName: langInfo.nativeName,
      hintContext: `MSME founder question: ${questionMeta.question}`,
      fallbackDurationMs: 6500,
      onPhaseChange: (p) => setVoicePhase(p),
      onAudioLevel: (lvl) => setAudioLevel(lvl),
      onInterim: (preview) => setInterimText(preview),
      onTranscript: (transcript, meta) => {
        voiceHandleRef.current = null;
        setVoicePhase('idle');
        setInterimText('');
        if (meta?.via === 'gemini-media-recorder') {
          setCaptureMethodNote(
            `${voiceCopy.aiFallbackLabel} (${meta.detectedMix || langInfo.nativeName}): "${transcript}"`
          );
        }
        applyAnswerForCurrentQuestion(transcript);
      },
      onEnd: () => {
        setVoicePhase('idle');
        setAudioLevel(0);
        setInterimText('');
        voiceHandleRef.current = null;
      },
      onError: (err) => {
        setVoicePhase('idle');
        setAudioLevel(0);
        setInterimText('');
        voiceHandleRef.current = null;
        if (err === 'not-allowed') {
          setVoiceFeedback(voiceCopy.micBlockedMsg);
        } else if (err === 'no-speech') {
          setVoiceFeedback(voiceCopy.noSpeechMsg);
        } else {
          setVoiceFeedback(voiceCopy.captureFailedMsg);
        }
      },
    });
  };

  const handleMicToggle = () => {
    if (isListening) {
      voiceHandleRef.current?.stopAndSubmit();
      return;
    }
    stopSpeech();
    setIsSpeaking(false);
    setSpeakingTag(null);
    startMicCapture();
  };

  const handleSpeakCurrentQuestion = () => {
    const text = isSummaryStep ? buildSummarySpeechText() : questionMeta.spokenPrompt;
    speakWithTag('question', text);
  };

  const handleConfirmAndNext = () => {
    voiceHandleRef.current?.cancel();
    stopSpeech();
    setVoicePhase('idle');
    setIsSpeaking(false);
    setSpeakingTag(null);
    setManualInput('');
    setCapturedSummaryText('');
    setVoiceFeedback(null);
    setCaptureMethodNote(null);
    setPhase('ask');

    const nextIdx = stepIndex + 1;
    setStepIndex(nextIdx);
    if (nextIdx < QUESTION_ORDER.length) {
      const nextQId = QUESTION_ORDER[nextIdx];
      const nextPrompts: Record<QuestionId, string> = {
        idea: `${ui.simpleStepPrefix} 1. ${ui.simpleQ1}`,
        location: `${ui.simpleStepPrefix} 2. ${ui.simpleQ2}`,
        investment: `${ui.simpleStepPrefix} 3. ${ui.simpleQ3}`,
        turnover: `${ui.simpleStepPrefix} 4. ${ui.simpleQ4}`,
        support: `${ui.simpleStepPrefix} 5. ${ui.simpleQ5}`,
      };
      speakWithTag('question', nextPrompts[nextQId]);
    }
  };

  const handleRetryQuestion = () => {
    voiceHandleRef.current?.cancel();
    stopSpeech();
    setPhase('ask');
    setCapturedSummaryText('');
    setManualInput('');
    setVoiceFeedback(null);
    speakText(
      questionMeta.spokenPrompt,
      langInfo.speechLang,
      () => {
        setIsSpeaking(true);
        setSpeakingTag('question');
      },
      () => {
        setIsSpeaking(false);
        setSpeakingTag(null);
        startMicCapture();
      }
    );
  };

  const handleShareClick = async () => {
    const ok = await onShareConfiguration();
    if (ok) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2500);
    }
  };

  const handleStartOver = () => {
    voiceHandleRef.current?.cancel();
    qaVoiceHandleRef.current?.cancel();
    stopSpeech();
    setStepIndex(0);
    setPhase('ask');
    setActiveGuideTab('plan');
    setIsSpeaking(false);
    setSpeakingTag(null);
    setCapturedSummaryText('');
    setManualInput('');
    setVoiceFeedback(null);
    setCaptureMethodNote(null);
    setDicInfo(null);
    setDicResolved(false);
    speakWithTag('question', `${ui.simpleStepPrefix} 1. ${ui.simpleQ1} ${ui.simpleQ1Hint}`);
  };

  // Built-in Voice Q&A handlers for Tab 4
  const submitQaQuestion = async (rawQuestion: string) => {
    const cleanQ = rawQuestion.trim();
    if (!cleanQ) return;
    setQaQuestionAsked(cleanQ);
    setQaInput('');
    setQaLoading(true);
    setQaError(null);
    stopSpeech();

    try {
      const response = await fetch('/api/ai/advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleanQ,
          languageCode: langSupport.effective.code,
          languageName: langSupport.effective.englishName,
          nativeName: langSupport.effective.nativeName,
          script: langSupport.effective.script,
          profile,
          statePolicy,
          stackingSummary: {
            effectiveCapitalSubsidyLakhs: stacking.effectiveCapitalSubsidyLakhs,
            totalFiveYearRevenueBenefitLakhs: stacking.totalFiveYearRevenueBenefitLakhs,
            totalBankExposureLakhs: stacking.totalBankExposureLakhs,
            cgtmseCoveragePercent: stacking.cgtmseCoveragePercent,
          },
        }),
      });
      const data = await response.json();
      const answerText = data?.answer || '';
      if (!answerText) {
        throw new Error('Empty response received');
      }
      setQaAnswer(answerText);
      const replyLang = data?.effectiveSpeechLang || langInfo.speechLang;
      speakText(
        answerText,
        replyLang,
        () => {
          if (isMountedRef.current) {
            setIsSpeaking(true);
            setSpeakingTag('qa-answer');
          }
        },
        () => {
          if (isMountedRef.current) {
            setIsSpeaking(false);
            setSpeakingTag(null);
          }
        }
      );
    } catch {
      setQaError(voiceCopy.captureFailedMsg);
    } finally {
      setQaLoading(false);
    }
  };

  const handleToggleQaMic = () => {
    if (isQaListening) {
      qaVoiceHandleRef.current?.stopAndSubmit();
      return;
    }
    stopSpeech();
    setIsSpeaking(false);
    setSpeakingTag(null);
    setQaError(null);

    qaVoiceHandleRef.current = startResilientVoiceInput({
      speechLang: langInfo.speechLang,
      languageCode: language,
      languageName: langInfo.englishName,
      nativeName: langInfo.nativeName,
      hintContext: `MSME business, subsidy, documents, rent, or bank loan question in ${langInfo.englishName}`,
      fallbackDurationMs: 7000,
      onPhaseChange: (p) => setQaVoicePhase(p),
      onAudioLevel: (lvl) => setAudioLevel(lvl),
      onTranscript: (transcript) => {
        qaVoiceHandleRef.current = null;
        setQaVoicePhase('idle');
        void submitQaQuestion(transcript);
      },
      onEnd: () => {
        qaVoiceHandleRef.current = null;
        setQaVoicePhase('idle');
      },
      onError: (err) => {
        qaVoiceHandleRef.current = null;
        setQaVoicePhase('idle');
        if (err === 'not-allowed') {
          setQaError(voiceCopy.micBlockedMsg);
        } else if (err === 'no-speech') {
          setQaError(voiceCopy.noSpeechMsg);
        } else {
          setQaError(voiceCopy.captureFailedMsg);
        }
      },
    });
  };

  return (
    <div
      dir={langInfo.rtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F8F7F4] text-[#0F172A] flex flex-col"
    >
      {/* Clean Top Bar */}
      <header className="no-print sticky top-0 z-40 h-16 bg-white border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-lg font-bold text-[#0F2A4A] truncate">
            UdyamSetu Voice
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-[#15803D]">
            {ui.voiceModeBadge}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenAskExpert && (
            <button
              type="button"
              onClick={onOpenAskExpert}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs sm:text-sm font-semibold text-[#0F2A4A] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Headset className="w-4 h-4 shrink-0 text-[#B45309]" aria-hidden="true" />
              <span className="hidden sm:inline">{expertLabel}</span>
              <span className="sm:hidden">Expert</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLanguageModal}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-[#0F2A4A] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{langInfo.nativeName}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              voiceHandleRef.current?.cancel();
              qaVoiceHandleRef.current?.cancel();
              stopSpeech();
              onExitSimpleMode();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>{ui.fullDashboard}</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 flex flex-col items-center justify-start p-4 sm:p-6 gap-3">
        {langSupport.isFallback && langSupport.fallbackNotice && (
          <div className="no-print w-full max-w-3xl px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#B45309] shrink-0" />
            <span>{langSupport.fallbackNotice}</span>
          </div>
        )}

        <div
          className={`w-full ${
            isSummaryStep ? 'max-w-3xl' : 'max-w-2xl my-auto'
          } bg-white border border-stone-200 rounded-2xl shadow-sm p-5 sm:p-8 space-y-6`}
        >
          {/* Visible Step Progress Indicator */}
          <div className="no-print space-y-2.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-600">
              <span>
                {isSummaryStep
                  ? `${QUESTION_ORDER.length} / ${QUESTION_ORDER.length} · ${ui.simpleSummaryTitle}`
                  : `${ui.simpleStepPrefix} ${stepIndex + 1} / ${QUESTION_ORDER.length}`}
              </span>
              <span className="font-mono text-[#15803D]">
                {Math.min(100, Math.round(((isSummaryStep ? 5 : stepIndex) / 5) * 100))}%
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2" aria-label="Voice interview progress">
              {QUESTION_ORDER.map((qId, idx) => {
                const done = idx < stepIndex || isSummaryStep;
                const active = idx === stepIndex && !isSummaryStep;
                return (
                  <div
                    key={qId}
                    className={`h-2.5 rounded-full transition-all ${
                      done
                        ? 'bg-[#15803D]'
                        : active
                        ? 'bg-[#0F2A4A]'
                        : 'bg-stone-200'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {!isSummaryStep ? (
            /* 5-STEP INTERACTIVE VOICE SETUP */
            <>
              <div className="space-y-3 text-center py-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2A4A] leading-snug text-balance">
                  {questionMeta.question}
                </h1>
                <p className="text-sm text-slate-500">{questionMeta.exampleHint}</p>

                <div className="pt-1 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSpeakCurrentQuestion}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-sm font-semibold text-[#0F2A4A] inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isSpeaking && speakingTag === 'question' ? (
                      <>
                        <VolumeX className="w-5 h-5 text-[#B91C1C]" />
                        <span>{ui.stopAudio}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-5 h-5 text-[#15803D]" />
                        <span>{ui.simpleRepeatAudio} ({langInfo.nativeName})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {phase === 'confirm' ? (
                <div className="p-5 rounded-2xl bg-emerald-50/70 border-2 border-[#15803D] space-y-4 text-center">
                  <div className="text-xs sm:text-sm font-semibold text-[#15803D]">
                    {ui.simpleConfirmPrompt}
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    {capturedSummaryText}
                  </div>
                  {captureMethodNote && (
                    <div className="text-xs text-slate-600 font-medium">{captureMethodNote}</div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleConfirmAndNext}
                      className="min-h-[60px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-5 h-5 shrink-0" />
                      <span>{ui.simpleConfirmYes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRetryQuestion}
                      className="min-h-[60px] px-5 py-3 rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-50 text-slate-900 text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-5 h-5 shrink-0 text-[#B45309]" />
                      <span>{ui.simpleConfirmNo}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <button
                    type="button"
                    disabled={voicePhase === 'transcribing'}
                    onClick={handleMicToggle}
                    aria-pressed={isListening}
                    className={`w-full min-h-[76px] px-6 py-4 rounded-2xl text-white text-lg font-bold flex items-center justify-center gap-3 shadow-md transition-colors cursor-pointer disabled:opacity-75 ${
                      voicePhase === 'recording-fallback'
                        ? 'bg-[#B45309]'
                        : voicePhase === 'listening-speech'
                        ? 'bg-[#B91C1C]'
                        : voicePhase === 'transcribing'
                        ? 'bg-[#0F2A4A]'
                        : 'bg-[#15803D] hover:bg-[#166534]'
                    }`}
                  >
                    {voicePhase === 'transcribing' ? (
                      <>
                        <Loader2 className="w-6 h-6 shrink-0 animate-spin" />
                        <span>{ui.transcribing}</span>
                      </>
                    ) : voicePhase === 'recording-fallback' ? (
                      <>
                        <Square className="w-6 h-6 shrink-0" />
                        <span>{ui.recordingFallback}</span>
                      </>
                    ) : voicePhase === 'listening-speech' ? (
                      <>
                        <Square className="w-6 h-6 shrink-0" />
                        <span>{ui.simpleTapStop}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-7 h-7 shrink-0" />
                        <span>{ui.simpleTapSpeak} ({langInfo.nativeName})</span>
                      </>
                    )}
                  </button>

                  {isListening && (
                    <div className="w-full space-y-1.5 text-center">
                      <p className="text-sm font-semibold text-[#15803D]">
                        {voicePhase === 'recording-fallback'
                          ? ui.recordingFallback
                          : voicePhase === 'transcribing'
                          ? ui.transcribing
                          : ui.simpleListening}
                      </p>
                      {voicePhase === 'recording-fallback' && (
                        <div className="w-48 mx-auto h-2 bg-stone-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#B45309] transition-all duration-100"
                            style={{ width: `${Math.max(10, Math.round(audioLevel * 100))}%` }}
                          />
                        </div>
                      )}
                      {interimText && (
                        <p className="text-xs text-slate-600 italic">&ldquo;{interimText}&rdquo;</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {voiceFeedback && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 text-center font-medium flex flex-col sm:flex-row items-center justify-center gap-2">
                  <span>{voiceFeedback}</span>
                  {voiceFeedback === voiceCopy.micBlockedMsg && (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setIsSpeaking(false);
                        setSpeakingTag(null);
                        startMicCapture();
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {ui.simpleTapSpeak}
                    </button>
                  )}
                </div>
              )}

              {/* Quick Tap Fallback + Accessible Text Box */}
              <div className="pt-3 border-t border-stone-200 space-y-3">
                {activeQuestionId === 'location' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={locationHook.detecting}
                      onClick={() => void locationHook.detectLocation()}
                      className="w-full min-h-[54px] px-4 py-2.5 rounded-xl border-2 border-[#0F2A4A]/25 bg-[#F8F7F4] hover:bg-stone-100 text-[#0F2A4A] text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {locationHook.detecting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin text-[#15803D]" />
                          <span>{locationHook.copy.detectingLabel}</span>
                        </>
                      ) : (
                        <>
                          <Navigation className="w-5 h-5 text-[#15803D]" />
                          <span>{locationHook.copy.buttonLabel}</span>
                        </>
                      )}
                    </button>
                    {locationHook.error && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 text-center font-medium">
                        {locationHook.error}
                      </div>
                    )}
                  </div>
                )}

                {activeQuestionId === 'idea' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {QUICK_SECTORS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => applyAnswerForCurrentQuestion(sec)}
                        className="min-h-[50px] px-3 py-2 rounded-xl border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer flex items-center justify-center gap-2 text-center"
                      >
                        <span aria-hidden="true">{getSectorIconEmoji(sec)}</span>
                        <span>{voiceCopy.sectorLabels[sec] ?? sec}</span>
                      </button>
                    ))}
                  </div>
                )}

                {activeQuestionId === 'investment' && (
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 25, 50, 100].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => applyAnswerForCurrentQuestion(`${amt} lakhs`)}
                        className="min-h-[48px] px-2 py-2 rounded-xl border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 font-mono tabular-nums text-sm font-bold text-[#0F2A4A] cursor-pointer"
                      >
                        ₹{amt}L
                      </button>
                    ))}
                  </div>
                )}

                {activeQuestionId === 'turnover' && (
                  <div className="grid grid-cols-4 gap-2">
                    {[30, 60, 100, 200].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => applyAnswerForCurrentQuestion(`${amt} lakhs`)}
                        className="min-h-[48px] px-2 py-2 rounded-xl border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 font-mono tabular-nums text-sm font-bold text-[#15803D] cursor-pointer"
                      >
                        ₹{amt}L
                      </button>
                    ))}
                  </div>
                )}

                {activeQuestionId === 'support' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      voiceCopy.supportOptions.bankReady,
                      voiceCopy.supportOptions.cscAdvisor,
                      voiceCopy.supportOptions.needHelp,
                    ].map((opt) => (
                      <button
                        key={opt.voiceValue}
                        type="button"
                        onClick={() => applyAnswerForCurrentQuestion(opt.voiceValue)}
                        className="min-h-[48px] px-3 py-2 rounded-xl border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer"
                      >
                        {opt.tapLabel}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!manualInput.trim()) return;
                    applyAnswerForCurrentQuestion(manualInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder={questionMeta.exampleHint}
                    aria-label={questionMeta.question}
                    className="flex-1 h-12 px-3.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                  />
                  <button
                    type="submit"
                    disabled={!manualInput.trim()}
                    className="min-h-[48px] px-5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-40 text-white text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    {ui.done}
                  </button>
                </form>
              </div>

              {/* Footer Back / Next */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => {
                    voiceHandleRef.current?.cancel();
                    stopSpeech();
                    setIsSpeaking(false);
                    setSpeakingTag(null);
                    setCapturedSummaryText('');
                    setVoiceFeedback(null);
                    setCaptureMethodNote(null);
                    setPhase('ask');
                    setStepIndex((i) => Math.max(0, i - 1));
                  }}
                  className="min-h-[48px] px-4 py-2 rounded-xl border border-stone-300 bg-white disabled:opacity-35 text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{ui.back}</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmAndNext}
                  className="min-h-[48px] px-4 py-2 rounded-xl text-sm font-semibold text-[#0F2A4A] hover:bg-stone-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{ui.next}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            /* COMPLETE END-TO-END SINGLE WINDOW FOR FIRST-TIME / LOW-LITERACY ENTREPRENEURS */
            <div className="space-y-5">
              {/* Top Profile Header */}
              <div className="text-center space-y-1.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2A4A]">
                  {ui.simpleSummaryTitle}
                </h1>
                <p className="text-sm text-slate-700 font-medium">
                  {getSectorIconEmoji(profile.sector)} {profile.enterpriseName} ·{' '}
                  {voiceCopy.sectorLabels[profile.sector] ?? profile.sector} ·{' '}
                  {profile.district || statePolicy.name}, {statePolicy.name}
                </p>
                <p className="text-xs text-slate-500">{supportContactNote}</p>
              </div>

              {/* 4 Big Tactile Single-Window Tabs */}
              <div
                role="tablist"
                aria-label="End to end business guidance sections"
                className="no-print grid grid-cols-2 sm:grid-cols-4 gap-2"
              >
                {(
                  [
                    { id: 'plan', label: handbook.copy.tabs.plan, icon: ShieldCheck },
                    { id: 'documents', label: handbook.copy.tabs.documents, icon: FileText },
                    { id: 'offices', label: handbook.copy.tabs.offices, icon: Landmark },
                    { id: 'askVoice', label: handbook.copy.tabs.askVoice, icon: Mic },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = activeGuideTab === t.id;
                  return (
                    <button
                      key={t.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setActiveGuideTab(t.id)}
                      className={`min-h-[52px] px-3 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white'
                          : 'bg-[#F8F7F4] border-stone-200 text-[#0F2A4A] hover:border-stone-400'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: LOAN, SUBSIDY, STEP-BY-STEP ORDER & SCAM WARNINGS (Always printed in @media print) */}
              <section
                className={`space-y-5 ${
                  activeGuideTab === 'plan' ? 'block' : 'hidden print:block'
                }`}
              >
                <button
                  type="button"
                  onClick={() => speakWithTag('plan-full', handbook.copy.spokenIntroPlan)}
                  className="no-print w-full min-h-[54px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSpeaking && speakingTag === 'plan-full' ? (
                    <>
                      <VolumeX className="w-5 h-5" />
                      <span>{ui.stopAudio}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5" />
                      <span>
                        {handbook.copy.headers.planListenLabel} ({langInfo.nativeName})
                      </span>
                    </>
                  )}
                </button>

                {/* Key Money Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                    <div className="text-[11px] font-bold text-[#15803D]">
                      {ui.simpleTotalSubsidy}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-bold text-[#15803D]">
                      ₹{stacking.totalCombinedBenefitLakhs.toFixed(2)}L
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 text-center space-y-1">
                    <div className="text-[11px] font-bold text-[#0F2A4A]">
                      {ui.simpleCapitalGrant}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2A4A]">
                      ₹{stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 text-center space-y-1">
                    <div className="text-[11px] font-bold text-slate-700">
                      {handbook.copy.headers.ownContributionLabel}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                      ₹{stacking.ownEquityLakhs.toFixed(2)}L
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 text-center space-y-1">
                    <div className="text-[11px] font-bold text-slate-700">
                      {handbook.copy.headers.bankLoanLabel}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-bold text-[#0F2A4A]">
                      ₹{stacking.totalBankExposureLakhs.toFixed(2)}L
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm font-semibold text-[#15803D] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span>
                    {handbook.copy.headers.collateralFreeBadge} · EMI ~₹
                    {stacking.estimatedMonthlyEmiInr.toLocaleString('en-IN')}/mo
                  </span>
                </div>

                {/* Critical Warnings & Intricacies */}
                <div className="space-y-2.5">
                  <h2 className="font-display text-base font-bold text-[#B91C1C] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{handbook.copy.headers.warningsTitle}</span>
                  </h2>
                  <div className="grid grid-cols-1 gap-2.5">
                    {handbook.warnings.map((w) => (
                      <div
                        key={w.id}
                        className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs sm:text-sm font-bold text-[#92400E]">{w.title}</div>
                          <button
                            type="button"
                            onClick={() => speakWithTag(`warn-${w.id}`, `${w.title}. ${w.explanation}`)}
                            aria-label={`${ui.listen} ${w.title}`}
                            className="no-print min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>{ui.listen}</span>
                          </button>
                        </div>
                        <p className="text-xs text-amber-950 leading-relaxed">{w.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Exact Chronological Order */}
                <div className="space-y-2.5">
                  <h2 className="font-display text-base font-bold text-[#0F2A4A]">
                    {handbook.copy.headers.stepOrderTitle}
                  </h2>
                  <div className="space-y-2.5">
                    {handbook.chronologicalSteps.map((st) => (
                      <div
                        key={st.stepNumber}
                        className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs sm:text-sm font-bold text-[#0F2A4A]">
                            {st.stepNumber}. {st.title}{' '}
                            <span className="font-mono text-[#15803D]">({st.dayWindow})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              speakWithTag(
                                `step-${st.stepNumber}`,
                                `${st.title}. ${st.plainAction}. ${st.whereToDo}`
                              )
                            }
                            className="no-print min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>{ui.listen}</span>
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {st.plainAction}
                        </p>
                        <div className="text-[11px] sm:text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1 pt-1">
                          <span>
                            <strong>{handbook.copy.headers.addressLabel}:</strong> {st.whereToDo}
                          </span>
                          <span className="font-mono text-[#15803D] font-semibold">
                            {st.feeHint}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* TAB 2: VISUAL COLOR-CODED DOCUMENT STATUS MAP */}
              <section
                className={`space-y-4 ${
                  activeGuideTab === 'documents' ? 'block' : 'hidden print:block'
                }`}
              >
                <DocumentStatusMap
                  nodes={docStatusHook.nodes}
                  statusMap={docStatusHook.statusMap}
                  counts={docStatusHook.counts}
                  profile={profile}
                  statePolicy={statePolicy}
                  language={language}
                  onCycleStatus={(docId) => docStatusHook.cycleDocStatus(docId)}
                  onSetStatus={(docId, nextStatus) => docStatusHook.setDocStatus(docId, nextStatus)}
                  variant="simple"
                />
              </section>

              {/* TAB 3: WHERE TO GO, EXACT DEPARTMENT ADDRESS, WHOM TO MEET & PAPERS TO CARRY */}
              <section
                className={`space-y-4 ${
                  activeGuideTab === 'offices' ? 'block' : 'hidden print:block'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200">
                  <p className="text-xs sm:text-sm text-slate-600">
                    {handbook.copy.headers.officesSubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      speakWithTag('offices-full', handbook.copy.spokenOfficesScript)
                    }
                    className="no-print min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSpeaking && speakingTag === 'offices-full' ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>{ui.stopAudio}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>{handbook.copy.headers.officesListenLabel}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-3">
                  {handbook.departments.map((dep) => (
                    <div
                      key={dep.id}
                      className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm sm:text-base font-bold text-[#0F2A4A]">
                            {dep.officeName}
                          </div>
                          <div className="text-xs font-semibold text-[#15803D]">
                            {dep.shortTag}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakWithTag(
                              `dep-${dep.id}`,
                              `${dep.officeName}. ${dep.fullAddressGuidance}. ${handbook.copy.headers.whomToMeetLabel}: ${dep.whomToMeet}. ${dep.whyVisit}`
                            )
                          }
                          className="no-print min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>{ui.listen}</span>
                        </button>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {dep.whyVisit}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="p-3 rounded-lg bg-white border border-stone-200 space-y-1">
                          <div className="font-bold text-[#0F2A4A] flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{handbook.copy.headers.addressLabel}</span>
                          </div>
                          <div className="text-slate-800">{dep.fullAddressGuidance}</div>
                        </div>

                        <div className="p-3 rounded-lg bg-white border border-stone-200 space-y-1">
                          <div className="font-bold text-[#15803D] flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>{handbook.copy.headers.whomToMeetLabel}</span>
                          </div>
                          <div className="text-slate-900 font-semibold">{dep.whomToMeet}</div>
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-white border border-stone-200 text-xs space-y-1">
                        <div className="font-bold text-slate-800">
                          {handbook.copy.headers.carryDocsLabel}:
                        </div>
                        <div className="text-slate-700">{dep.documentsToCarry.join(' · ')}</div>
                        <div className="text-[11px] text-slate-500 pt-1">
                          <strong>{handbook.copy.headers.timingsLabel}:</strong> {dep.timingsAndFee}
                        </div>
                      </div>

                      <div className="no-print flex flex-wrap items-center gap-3 pt-1">
                        <a
                          href={dep.mapsQueryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{handbook.copy.headers.openMapsBtn}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>

                        {dep.portalUrl && (
                          <a
                            href={dep.portalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-[#0F2A4A] inline-flex items-center gap-1.5"
                          >
                            <span>{handbook.copy.headers.visitPortalBtn}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Official Free Helplines */}
                <div className="p-4 rounded-xl bg-white border-2 border-[#0F2A4A]/20 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F2A4A]">
                    <PhoneCall className="w-4 h-4 text-[#15803D]" />
                    <span>{handbook.copy.headers.helplineTitle}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    {handbook.helplines.map((h, i) => (
                      <div key={i} className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200 space-y-1">
                        <div className="font-bold text-slate-900">{h.label}</div>
                        <div className="font-mono font-bold text-[#15803D]">{h.numberOrPortal}</div>
                        <div className="text-[11px] text-slate-600">{h.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* TAB 4: BUILT-IN VOICE Q&A ASSISTANT INSIDE SIMPLE MODE */}
              {activeGuideTab === 'askVoice' && (
                <section className="no-print space-y-4">
                  <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-3 text-center">
                    <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
                      {handbook.copy.headers.askVoiceTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600">
                      {handbook.copy.headers.askVoiceSub}
                    </p>

                    <button
                      type="button"
                      disabled={qaVoicePhase === 'transcribing' || qaLoading}
                      onClick={handleToggleQaMic}
                      className={`w-full min-h-[68px] px-6 py-3.5 rounded-2xl text-white text-base sm:text-lg font-bold flex items-center justify-center gap-2.5 shadow-sm cursor-pointer disabled:opacity-70 ${
                        isQaListening ? 'bg-[#B91C1C]' : 'bg-[#15803D] hover:bg-[#166534]'
                      }`}
                    >
                      {qaVoicePhase === 'transcribing' || qaLoading ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin" />
                          <span>{ui.transcribing}</span>
                        </>
                      ) : isQaListening ? (
                        <>
                          <Square className="w-6 h-6" />
                          <span>{handbook.copy.headers.askListeningLabel}</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-6 h-6" />
                          <span>
                            {handbook.copy.headers.askTapMicBtn} ({langInfo.nativeName})
                          </span>
                        </>
                      )}
                    </button>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitQaQuestion(qaInput);
                      }}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={qaInput}
                        onChange={(e) => setQaInput(e.target.value)}
                        placeholder={handbook.copy.headers.askPlaceholder}
                        className="flex-1 h-12 px-3.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                      />
                      <button
                        type="submit"
                        disabled={!qaInput.trim() || qaLoading}
                        className="min-h-[48px] px-4 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-40 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>{handbook.copy.headers.askSendBtn}</span>
                      </button>
                    </form>
                  </div>

                  {qaError && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-medium">
                      {qaError}
                    </div>
                  )}

                  {qaAnswer && (
                    <div className="p-4 rounded-xl bg-emerald-50/70 border-2 border-[#15803D]/30 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-[#0F2A4A]">{qaQuestionAsked}</div>
                        <button
                          type="button"
                          onClick={() => speakWithTag('qa-answer', qaAnswer)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-stone-300 text-xs font-bold text-[#0F2A4A] inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {isSpeaking && speakingTag === 'qa-answer' ? (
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
                      </div>
                      <div className="text-xs sm:text-sm text-slate-900 whitespace-pre-line leading-relaxed">
                        {qaAnswer}
                      </div>
                    </div>
                  )}

                  {/* Big Starter Questions */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-[#0F2A4A]" />
                      <span>{handbook.copy.headers.sampleQuestionsTitle}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {handbook.copy.sampleQuestions.map((sq, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={qaLoading}
                          onClick={() => void submitQaQuestion(sq)}
                          className="min-h-[52px] p-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-left text-xs sm:text-sm font-semibold text-[#0F2A4A] cursor-pointer transition-colors"
                        >
                          {sq}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* Bottom Print / Share / Start Over Action Strip */}
              <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[54px] px-4 py-3 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-5 h-5" />
                  <span>{ui.simplePrintBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareClick}
                  className="min-h-[54px] px-4 py-3 rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-50 text-slate-900 text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {shareCopied ? (
                    <>
                      <Check className="w-5 h-5 text-[#15803D]" />
                      <span className="text-[#15803D]">{ui.done}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-5 h-5 text-[#0F2A4A]" />
                      <span>{ui.simpleShareBtn}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStartOver}
                  className="min-h-[54px] px-4 py-3 rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-50 text-slate-900 text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5 text-slate-600" />
                  <span>{ui.simpleStartOver}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
