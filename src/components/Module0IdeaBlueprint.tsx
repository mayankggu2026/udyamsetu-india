import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  FileCheck2,
  Hash,
  Landmark,
  Lightbulb,
  MapPin,
  Mic,
  MicOff,
  Phone,
  Receipt,
  ShieldAlert,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EnterpriseOwnership,
  EnterpriseProfile,
  IdeaBlueprintResponse,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import {
  DEFAULT_SCHEME_RULES,
  INDICATIVE_VERIFY_NOTICE,
  normalizeOwnership,
  OWNERSHIP_OPTIONS,
  SchemeRuleParameters,
  withIndefiniteArticle,
} from '../data/schemeRules';
import {
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeech,
  VoiceInputPhase,
} from '../utils/speech';
import { InlineSkeletonLines } from './SkeletonLoader';
import { StepFooterBar } from './JourneyStepper';
import { MsmeFaqSection } from './MsmeFaqSection';
import { AnalysisModeBadge } from './AnalysisModeBadge';

interface Module0IdeaBlueprintProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  stacking?: StackingResult;
  schemeRules?: SchemeRuleParameters;
  language: LanguageCode;
  onApplyProfilePatch: (patch: Partial<EnterpriseProfile>) => void;
  onGoToStacker: () => void;
  onGoToLegalMap: () => void;
  onOpenLiveVoice: () => void;
  onIdeaGenerated: () => void;
}

const STARTER_IDEAS = [
  {
    label: 'Spice & Flour Processing Mill',
    idea: 'Start a turmeric, masala & wheat flour processing mill in a rural block with ₹20 Lakh budget',
    budget: 20,
  },
  {
    label: 'Boutique Garment Stitching Unit',
    idea: 'Set up an apparel & school uniform stitching unit with 12 industrial sewing machines for ₹15 Lakhs',
    budget: 15,
  },
  {
    label: 'EV Two-Wheeler Service & Charging Hub',
    idea: 'Open an electric two-wheeler repair garage and fast battery charging station in town for ₹18 Lakhs',
    budget: 18,
  },
  {
    label: 'Dairy Paneer & Cold Storage Unit',
    idea: 'Establish a village milk chilling, paneer & dahi packaging unit with FSSAI license for ₹30 Lakhs',
    budget: 30,
  },
];

export const Module0IdeaBlueprint: React.FC<Module0IdeaBlueprintProps> = ({
  profile,
  statePolicy,
  stacking,
  schemeRules = DEFAULT_SCHEME_RULES,
  language,
  onApplyProfilePatch,
  onGoToStacker,
  onGoToLegalMap,
  onOpenLiveVoice,
  onIdeaGenerated,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);
  const voiceSupported = isVoiceInputSupported();
  const canonicalOwnership = normalizeOwnership(
    profile.ownership,
    profile.category,
    profile.fixedCapexLakhs
  );

  const [ideaText, setIdeaText] = useState(
    `Start ${withIndefiniteArticle(profile.sector)} unit (${profile.enterpriseName || 'New MSME'}) in ${profile.district || statePolicy.name}`
  );
  const [entityPreference, setEntityPreference] = useState<EnterpriseOwnership>(canonicalOwnership);
  const [budgetLakhs, setBudgetLakhs] = useState<number>(
    Math.max(2, Number((profile.fixedCapexLakhs + profile.workingCapitalLakhs).toFixed(2)))
  );
  const [blueprint, setBlueprint] = useState<IdeaBlueprintResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState(false);

  // Voice input & TTS states
  const [isListeningIdea, setIsListeningIdea] = useState(false);
  const [isListeningFollowUp, setIsListeningFollowUp] = useState(false);
  const [voicePhase, setVoicePhase] = useState<VoiceInputPhase>('idle');
  const [followUpText, setFollowUpText] = useState('');
  const [voiceStatusMsg, setVoiceStatusMsg] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [doneMilestones, setDoneMilestones] = useState<Record<string, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem('udyamsetu_idea_checklist_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const stopVoiceRef = useRef<(() => void) | null>(null);
  const hasAutoLoadedRef = useRef(false);

  // Keep Step 01 budget and ownership strictly synced with central EnterpriseProfile
  useEffect(() => {
    const profileOutlay = Math.max(
      2,
      Number((profile.fixedCapexLakhs + profile.workingCapitalLakhs).toFixed(2))
    );
    setBudgetLakhs(profileOutlay);
    setEntityPreference(canonicalOwnership);
  }, [profile.fixedCapexLakhs, profile.workingCapitalLakhs, canonicalOwnership]);

  const toggleMilestoneDone = (key: string) => {
    setDoneMilestones((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem('udyamsetu_idea_checklist_v1', JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const buildClientFallbackBlueprint = (
    queryIdea: string,
    ownershipChoice: EnterpriseOwnership
  ): IdeaBlueprintResponse => {
    const isCorporate =
      ownershipChoice === 'Private Limited Company' ||
      ownershipChoice === 'One Person Company (OPC)';
    const isLlp = ownershipChoice === 'LLP';
    const day1Action = isCorporate
      ? `Incorporate ${ownershipChoice} via MCA SPICe+ (COI, MOA/AOA, Corporate PAN/TAN)`
      : isLlp
      ? 'Incorporate LLP via MCA FiLLiP & file LLP Agreement + Firm PAN'
      : ownershipChoice === 'Partnership Firm'
      ? 'Execute Partnership Deed on Stamp Paper & obtain Firm PAN + ROF'
      : ownershipChoice === 'SHG / FPO / Cooperative'
      ? 'Register FPO / Cooperative / SHG & pass Authorized Signatory Resolution'
      : 'Establish Proprietorship Proof (Shop & Establishment Act / Municipal Trade License)';

    const day1Why = isCorporate
      ? 'Required by banks before opening a Corporate Current Account and submitting loan files under a company structure.'
      : isLlp
      ? 'LLP Certificate of Incorporation and LLP Agreement are required before opening the firm Current Account.'
      : ownershipChoice === 'Partnership Firm'
      ? 'Banks require the signed Partnership Deed and Firm PAN before opening a Partnership Current Account.'
      : ownershipChoice === 'SHG / FPO / Cooperative'
      ? 'Banks require the entity registration certificate and group resolution before opening the collective account.'
      : 'For a Proprietorship, banks require 2 firm proofs (Udyam + Shop Act/Trade License) to open a Current Account.';

    return {
      source: 'rule-engine',
      analysisMode: 'quick_estimate',
      suggestedEnterpriseName: profile.enterpriseName || `Proposed ${profile.sector} Unit`,
      detectedSector: profile.sector,
      suggestedTier: profile.tier,
      recommendedEntityType: ownershipChoice,
      recommendedCapexLakhs: profile.fixedCapexLakhs,
      recommendedWcLakhs: profile.workingCapitalLakhs,
      recommendedSalesLakhs: profile.projectedYear1SalesLakhs,
      businessSummary: `Offline rule-based setup roadmap for ${withIndefiniteArticle(profile.sector)} unit (${ownershipChoice}) in ${profile.district || statePolicy.name}, ${statePolicy.name}. Project outlay: ₹${(profile.fixedCapexLakhs + profile.workingCapitalLakhs).toFixed(2)}L (Capex ₹${profile.fixedCapexLakhs}L + WC ₹${profile.workingCapitalLakhs}L, Year-1 Sales ₹${profile.projectedYear1SalesLakhs}L). ${INDICATIVE_VERIFY_NOTICE}`,
      nicCodes: [
        {
          code: '1061 / 1079',
          description: `${profile.sector} manufacturing / processing activity`,
          negativeListCheck:
            'Verify final 5-digit NIC 2008 code on udyamregistration.gov.in and confirm non-negative list eligibility with DIC.',
        },
      ],
      chronologicalSequence: [
        {
          order: 'Day 1–3',
          action: day1Action,
          whyOrderMatters: day1Why,
          portalOrOffice: isCorporate || isLlp ? 'mca.gov.in (MCA V3 Portal)' : statePolicy.nodalPortal,
          approxCostAndFee: isCorporate || isLlp ? '₹4,000 – ₹12,000 Govt/DSC Fee' : '₹500 – ₹2,500 Govt Fee',
        },
        {
          order: 'Day 4–5',
          action: `Free Udyam MSME Registration (₹0 Govt Fee) & Open ${ownershipChoice} Current Account`,
          whyOrderMatters:
            'Udyam is 100% free on udyamregistration.gov.in — never pay an agent for Udyam registration.',
          portalOrOffice: 'udyamregistration.gov.in & Scheduled Bank Branch',
          approxCostAndFee: '₹0 (Official Govt Portal)',
        },
        {
          order: 'Day 6–15',
          action: 'Finalize Land/Rent Agreement, Proforma Machinery Quotes & Apply for Sectoral NOCs',
          whyOrderMatters:
            'Banks require formal GST machinery quotations and clear premise proof before sanctioning term loans.',
          portalOrOffice: `${statePolicy.nodalAgency} Single Window`,
          approxCostAndFee: 'Actual statutory fees only',
        },
        {
          order: 'Day 16–30',
          action: 'Submit DPR & Subsidy Application BEFORE Buying Machinery',
          whyOrderMatters:
            'CRITICAL: Machinery purchased before bank loan sanction / subsidy approval is NOT eligible for PMEGP capital subsidy.',
          portalOrOffice: 'kviconline.gov.in / jansamarth.in / District Industries Centre (DIC)',
          approxCostAndFee: '₹0 Application Fee',
        },
      ],
      registrationSteps: [
        {
          stepTitle: `1. ${ownershipChoice} Legal Formation`,
          documentsRequired: ['Promoter PAN & Aadhaar', 'Premise Rent Agreement / Ownership Proof', 'Passport Photo & Utility Bill'],
          whereToSubmit: isCorporate || isLlp ? 'MCA V3 Portal (mca.gov.in)' : `${statePolicy.nodalAgency} / Municipal Portal`,
          portalUrl: isCorporate || isLlp ? 'https://www.mca.gov.in/' : statePolicy.nodalPortal,
          timelineDays: isCorporate || isLlp ? '7–14 Days' : '2–5 Days',
        },
        {
          stepTitle: '2. Udyam MSME Registration (₹0 Free)',
          documentsRequired: ['Aadhaar linked to Mobile', 'PAN & Bank Account Details', 'NIC Activity Code'],
          whereToSubmit: 'Official Ministry of MSME Udyam Portal',
          portalUrl: 'https://udyamregistration.gov.in/',
          timelineDays: 'Same Day (Instant)',
        },
        {
          stepTitle: '3. Bank Current Account & JanSamarth / DIC Filing',
          documentsRequired: ['Entity Proof & Udyam Certificate', 'Bankable DPR & Proforma Quotes', 'KYC Documents'],
          whereToSubmit: `Local Scheduled Bank Branch & DIC (${profile.district || statePolicy.name})`,
          portalUrl: 'https://www.jansamarth.in/',
          timelineDays: '5–15 Days',
        },
      ],
      landAndLocationCriteria: {
        landTypeAllowed: `Approved Industrial Area (${statePolicy.industrialParkName}), Commercial Zone, or Gram Panchayat NOC premise in ${statePolicy.name}.`,
        cluOrNaRule: 'Agricultural land requires NA/CLU conversion before industrial construction unless exempted under state agro-processing rules.',
        powerAndShedNorms: 'Verify commercial/industrial 3-phase power load sanction with State DISCOM before ordering machinery.',
        zoneRecommendation: `Selected zone: ${profile.zone}. Verify exact block/taluka category with ${statePolicy.nodalAgency}.`,
        documentsNeeded: ['Registered Lease/Rent Deed or Sale Deed', 'Latest Electricity Bill / Property Tax Receipt', 'Site Layout Plan'],
      },
      nocAndLicenses: [
        {
          nocName: 'State Pollution Control Board (SPCB) Consent to Establish (CTE)',
          authorityAndPlace: `${statePolicy.name} Pollution Control Board via ${statePolicy.nodalAgency}`,
          applicabilityRule: 'Mandatory before machinery setup for Green/Orange/Red manufacturing; White category needs simple intimation.',
          documentsRequired: ['Site Map', 'Machinery & Raw Material List', 'Udyam Certificate'],
          priority: 'Sector / Pollution Specific',
        },
      ],
      gstRegistrationGuide: {
        isMandatoryOrRecommended: `Depends on goods vs services & inter-state sales (Projected Sales: ₹${profile.projectedYear1SalesLakhs}L)`,
        thresholdNote: `Standard GST threshold: ₹${schemeRules.gstThresholds.standardGoodsLakhs}L for goods (₹${schemeRules.gstThresholds.specialStateGoodsLakhs}L in special-category states) and ₹${schemeRules.gstThresholds.standardServicesLakhs}L for services (₹${schemeRules.gstThresholds.specialStateServicesLakhs}L in special-category states). Mandatory from ₹1 for inter-state taxable sales. ${INDICATIVE_VERIFY_NOTICE}`,
        steps: [
          '1. Visit gst.gov.in (₹0 official government fee — never pay an agent).',
          '2. Generate TRN using PAN, Email, and Mobile OTP.',
          '3. Upload entity proof, promoter KYC, and premise rent/utility proof.',
          '4. Complete Aadhaar authentication to receive ARN.',
          '5. Download GSTIN certificate once verified.',
        ],
        documentsRequired: ['PAN & Aadhaar', 'Premise Rent/Ownership + Electricity Bill', 'Bank Account Proof'],
        portalAndOffice: 'Official GST Portal (gst.gov.in) — ₹0 Govt Fee',
      },
      officesToVisit: [
        {
          officeName: `District Industries Centre (DIC) — ${profile.district || statePolicy.name}`,
          purpose: `Verify ${statePolicy.policyName} subsidy eligibility, PMEGP/State CIS caps, and single-window NOCs`,
          whereToGo: `${profile.district || statePolicy.name} DIC Helpdesk / ${statePolicy.nodalAgency}`,
          whomToMeet: 'General Manager (GM-DIC) or MSME Facilitation Officer',
          documentsToCarry: ['Udyam Certificate', 'Bankable DPR (Step 03)', 'GST Machinery Proforma Quotes'],
        },
        {
          officeName: 'Scheduled Commercial Bank Branch (MSME Desk)',
          purpose: 'Term Loan + Working Capital appraisal, CGTMSE cover filing, and PMEGP/JanSamarth sanction BEFORE buying machinery',
          whereToGo: `Nearest Public Sector / Scheduled Bank Branch in ${profile.district || statePolicy.name}`,
          whomToMeet: 'Branch Manager / MSME Credit Officer',
          documentsToCarry: ['DPR & Cash Flow', 'Entity Proof & KYC', 'Premise Lease/Ownership Proof'],
        },
      ],
      postSetupGrowthAndProtections: {
        gemOnboarding: `Register free as an MSE seller on gem.gov.in using Udyam to access the 25% mandatory public procurement quota (3% Women / 4% SC-ST). Query: ${queryIdea}`,
        tredsAndSamadhaan: 'Protect receivables using MSMED Act 45-day payment mandate (MSME Samadhaan) and TReDS invoice discounting (RXIL / M1xchange / Invoicemart).',
        ipTrademarkRebate: 'Claim 50% official government fee rebate on Trademark filing (₹4,500 instead of ₹9,000) using your Udyam certificate.',
        zedAndQuality: 'Enroll for MSME Sustainable (ZED) Bronze certification (80% Micro subsidy) for preferential bank interest concessions.',
        edpTraining: 'Complete mandatory online/RSETI Entrepreneurship Development Programme (EDP) before PMEGP margin money release.',
      },
    };
  };

  const generateBlueprint = async (
    overrideIdea?: string,
    overrideBudget?: number,
    overrideEntity?: EnterpriseOwnership
  ) => {
    const queryIdea = (overrideIdea ?? ideaText).trim();
    if (!queryIdea) return;

    const effectiveEntity = overrideEntity ?? entityPreference;
    const effectiveBudget = overrideBudget ?? budgetLakhs;
    const useActiveProfileNumbers = overrideBudget === undefined;

    setLoading(true);
    setError(null);
    setAppliedBanner(false);

    try {
      const res = await fetch('/api/ai/idea-blueprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ideaText: queryIdea,
          entityPreference: effectiveEntity,
          budgetLakhs: effectiveBudget,
          useActiveProfileNumbers,
          schemeRules,
          languageCode: language,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          profile,
          statePolicy,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate startup blueprint');
      setBlueprint(data as IdeaBlueprintResponse);
      onIdeaGenerated();
    } catch {
      setBlueprint(buildClientFallbackBlueprint(queryIdea, effectiveEntity));
      setError('Live AI service is temporarily unreachable — showing verified offline rule-based roadmap.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasAutoLoadedRef.current) return;
    hasAutoLoadedRef.current = true;
    generateBlueprint();
    return () => {
      stopVoiceRef.current?.();
      stopSpeech();
    };
  }, []);

  const handleToggleVoiceIdea = () => {
    if (isListeningIdea) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setIsListeningIdea(false);
      return;
    }

    if (!voiceSupported) {
      setVoiceStatusMsg(
        'Browser speech recognition is unavailable here. Use the Live Voice Advisor button or type your idea.'
      );
      return;
    }

    setVoiceStatusMsg(`Listening in ${langInfo.englishName} (${langInfo.nativeName})... Speak your business idea.`);
    setIsListeningIdea(true);

    stopVoiceRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setIdeaText(transcript);
        setVoiceStatusMsg(`Captured: "${transcript}"`);
        generateBlueprint(transcript, budgetLakhs);
      },
      () => {
        setIsListeningIdea(false);
        setVoicePhase('idle');
        stopVoiceRef.current = null;
      },
      (err) => {
        setIsListeningIdea(false);
        setVoicePhase('idle');
        stopVoiceRef.current = null;
        if (err === 'not-allowed') {
          setVoiceStatusMsg('Microphone permission denied. Please allow mic access or type your idea.');
        } else {
          setVoiceStatusMsg(`Voice input stopped (${err}). You can speak again or type below.`);
        }
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME startup business idea and sector',
        onInterim: (interim) => setVoiceStatusMsg(interim),
        onPhaseChange: (phase, detail) => {
          setVoicePhase(phase);
          if (phase === 'recording-fallback') setVoiceStatusMsg(`${ui.recordingFallback}${detail ? ` (${detail})` : ''}`);
          if (phase === 'transcribing') setVoiceStatusMsg(ui.transcribing);
        },
      }
    );
  };

  const handleSpeakSection = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeech();
      setSpeakingId(null);
      return;
    }
    speakText(
      text,
      langInfo.speechLang,
      () => setSpeakingId(id),
      () => setSpeakingId(null)
    );
  };

  const handleToggleFollowUpVoice = () => {
    if (isListeningFollowUp) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setIsListeningFollowUp(false);
      return;
    }
    if (!voiceSupported) {
      setVoiceStatusMsg('Speech recognition is unavailable here. Type your follow-up or tap Live Voice Advisor.');
      return;
    }
    setIsListeningFollowUp(true);
    setVoiceStatusMsg(`Listening for follow-up refinement in ${langInfo.nativeName}...`);
    stopVoiceRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setFollowUpText(transcript);
        const combinedIdea = `${ideaText}. Additional requirement: ${transcript}`;
        setIdeaText(combinedIdea);
        setVoiceStatusMsg(`Refining blueprint with: "${transcript}"`);
        generateBlueprint(combinedIdea, budgetLakhs);
      },
      () => {
        setIsListeningFollowUp(false);
        setVoicePhase('idle');
        stopVoiceRef.current = null;
      },
      (err) => {
        setIsListeningFollowUp(false);
        setVoicePhase('idle');
        stopVoiceRef.current = null;
        if (err === 'not-allowed') {
          setVoiceStatusMsg('Microphone permission denied. Type your clarification below.');
        }
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME follow-up refinement details',
        onInterim: (interim) => setVoiceStatusMsg(interim),
        onPhaseChange: (phase) => {
          setVoicePhase(phase);
          if (phase === 'transcribing') setVoiceStatusMsg(ui.transcribing);
        },
      }
    );
  };

  const handleApplyBlueprintToProfile = (andContinue: boolean) => {
    if (!blueprint) return;
    const nextOwnership = normalizeOwnership(
      blueprint.recommendedEntityType || entityPreference,
      profile.category,
      blueprint.recommendedCapexLakhs
    );
    onApplyProfilePatch({
      enterpriseName: blueprint.suggestedEnterpriseName || profile.enterpriseName,
      sector: blueprint.detectedSector,
      tier: blueprint.suggestedTier,
      ownership: nextOwnership,
      fixedCapexLakhs: blueprint.recommendedCapexLakhs,
      workingCapitalLakhs: blueprint.recommendedWcLakhs,
      projectedYear1SalesLakhs: blueprint.recommendedSalesLakhs,
    });
    setAppliedBanner(true);
    if (andContinue) {
      onGoToStacker();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const fullAudioSummary = blueprint
    ? [
        blueprint.businessSummary,
        `Recommended Entity: ${blueprint.recommendedEntityType}.`,
        blueprint.nicCodes?.length
          ? `NIC Codes: ${blueprint.nicCodes.map((n) => `${n.code} for ${n.description}`).join('. ')}.`
          : '',
        `Key Registrations: ${blueprint.registrationSteps.map((s) => `${s.stepTitle} at ${s.whereToSubmit}`).join('. ')}.`,
        `Land Criteria: ${blueprint.landAndLocationCriteria.landTypeAllowed} ${blueprint.landAndLocationCriteria.cluOrNaRule}.`,
        `Required NOCs: ${blueprint.nocAndLicenses.map((n) => `${n.nocName} from ${n.authorityAndPlace}`).join('. ')}.`,
        `GST Guidance: ${blueprint.gstRegistrationGuide.isMandatoryOrRecommended} ${blueprint.gstRegistrationGuide.thresholdNote}.`,
        blueprint.chronologicalSequence?.length
          ? `Important Sequence: ${blueprint.chronologicalSequence.map((c) => `${c.order}: ${c.action}`).join('. ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' ')
    : '';

  return (
    <div className="space-y-6">
      {/* Voice-First Idea Launcher Hero */}
      <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-4 border-b border-stone-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D]">
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>{ui.ideaTab} · {statePolicy.name} ({langInfo.nativeName})</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2A4A]">
              {ui.step1Heading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              {ui.step1Sub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoiceIdea}
              aria-pressed={isListeningIdea}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                isListeningIdea
                  ? 'bg-[#B91C1C] text-white shadow-sm animate-pulse'
                  : 'bg-[#15803D] hover:bg-[#166534] text-white'
              }`}
            >
              {isListeningIdea ? (
                <MicOff className="w-4 h-4 shrink-0" />
              ) : (
                <Mic className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isListeningIdea
                  ? voicePhase === 'recording-fallback'
                    ? ui.tapStopSend
                    : voicePhase === 'transcribing'
                    ? ui.transcribing
                    : ui.stopAudio
                  : `${ui.speakIdeaBtn} (${langInfo.nativeName})`}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#0F2A4A] bg-[#0F2A4A]/5 hover:bg-[#0F2A4A]/10 text-[#0F2A4A] text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>{ui.talkLiveAdvisorBtn}</span>
            </button>
          </div>
        </div>

        {/* Voice Feedback Banner */}
        {(isListeningIdea || voiceStatusMsg) && (
          <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {isListeningIdea && (
                <span className="flex items-end gap-1 h-4" aria-hidden="true">
                  <span className="w-1 h-2 bg-[#15803D] rounded-full animate-bounce" />
                  <span className="w-1 h-4 bg-[#15803D] rounded-full animate-pulse" />
                  <span className="w-1 h-3 bg-[#15803D] rounded-full animate-bounce" />
                </span>
              )}
              <span className="text-xs font-medium text-slate-800">
                {voiceStatusMsg}
              </span>
            </div>
            {isListeningIdea && (
              <button
                type="button"
                onClick={handleToggleVoiceIdea}
                className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer whitespace-nowrap"
              >
                {ui.tapStopSend}
              </button>
            )}
          </div>
        )}

        {/* Idea Input + Parameters */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Quick Starter Ideas:</span>
            {STARTER_IDEAS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setIdeaText(sample.idea);
                  setBudgetLakhs(sample.budget);
                  generateBlueprint(sample.idea, sample.budget);
                }}
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#F8F7F4] hover:bg-stone-100 border border-stone-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-6">
              <label htmlFor="idea-input" className="block text-xs font-semibold text-slate-700 mb-1">
                {ui.ideaInputLabel} ({langInfo.nativeName})
              </label>
              <textarea
                id="idea-input"
                rows={2}
                value={ideaText}
                onChange={(e) => setIdeaText(e.target.value)}
                placeholder="e.g. I want to start a packaged masala & cold-pressed oil unit in my village with ₹20 lakh budget..."
                className="w-full p-3 text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="idea-budget" className="block text-xs font-semibold text-slate-700 mb-1">
                {ui.budgetLabel}
              </label>
              <input
                id="idea-budget"
                type="number"
                min={2}
                max={1000}
                value={budgetLakhs}
                onChange={(e) => setBudgetLakhs(Math.max(2, Number(e.target.value) || 10))}
                className="w-full h-11 px-3 font-mono tabular-nums text-sm border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="idea-entity" className="block text-xs font-semibold text-slate-700 mb-1">
                {ui.entityLabel}
              </label>
              <select
                id="idea-entity"
                value={entityPreference}
                onChange={(e) => {
                  const nextOwnership = e.target.value as EnterpriseOwnership;
                  setEntityPreference(nextOwnership);
                  onApplyProfilePatch({ ownership: nextOwnership });
                }}
                className="w-full h-11 px-2.5 text-xs sm:text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
              >
                {OWNERSHIP_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <button
                type="button"
                disabled={loading || !ideaText.trim()}
                onClick={() => generateBlueprint()}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{loading ? '...' : ui.buildRoadmap}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {loading && (
        <div className="bg-white border border-stone-200 rounded-xl p-6">
          <InlineSkeletonLines
            label={`Preparing MSME registration, land/CLU criteria, NOCs & GST roadmap in ${langInfo.nativeName}...`}
          />
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && blueprint && (
        <div dir={langInfo.rtl ? 'rtl' : 'ltr'} className="space-y-6">
          {/* Action & Auto-Profile Sync Strip */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span>{statePolicy.name}</span>
                  <AnalysisModeBadge
                    mode={blueprint.analysisMode}
                    source={blueprint.source}
                    language={language}
                  />
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  {blueprint.suggestedEnterpriseName}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed max-w-3xl">
                  {blueprint.businessSummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSpeakSection('full-blueprint', fullAudioSummary)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-xs sm:text-sm font-semibold text-[#0F2A4A] flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {speakingId === 'full-blueprint' ? (
                    <>
                      <VolumeX className="w-4 h-4 text-[#B91C1C]" />
                      <span>{ui.stopAudio}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-[#15803D]" />
                      <span>{ui.listen} ({langInfo.nativeName})</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleApplyBlueprintToProfile(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>{ui.applyIdeaToStacker}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Canonical Central Profile Figures (Single Source of Truth across all tabs) */}
            <div className="pt-3 border-t border-stone-200 grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
              <div>
                <span className="text-slate-500">{ui.sectorLabel}</span>
                <div className="font-semibold text-slate-900 mt-0.5">{profile.sector}</div>
              </div>
              <div>
                <span className="text-slate-500">Structure</span>
                <div className="font-semibold text-slate-900 mt-0.5">{canonicalOwnership}</div>
              </div>
              <div>
                <span className="text-slate-500">{ui.tierLabel}</span>
                <div className="font-semibold text-slate-900 mt-0.5">{profile.tier}</div>
              </div>
              <div>
                <span className="text-slate-500">{ui.capexLabel}</span>
                <div className="font-mono tabular-nums font-semibold text-[#0F2A4A] mt-0.5">
                  ₹{profile.fixedCapexLakhs.toFixed(2)}L
                </div>
              </div>
              <div>
                <span className="text-slate-500">{ui.wcLabel}</span>
                <div className="font-mono tabular-nums font-semibold text-[#0F2A4A] mt-0.5">
                  ₹{profile.workingCapitalLakhs.toFixed(2)}L
                </div>
              </div>
              <div>
                <span className="text-slate-500">{ui.salesLabel}</span>
                <div className="font-mono tabular-nums font-semibold text-[#15803D] mt-0.5">
                  ₹{profile.projectedYear1SalesLakhs.toFixed(2)}L/yr
                </div>
              </div>
            </div>

            {stacking && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 bg-[#F8F7F4] border border-stone-200 rounded-lg px-3 py-2">
                <span className="font-mono tabular-nums">
                  Outlay ₹{stacking.totalProjectCostLakhs.toFixed(2)}L · Equity ₹{stacking.ownEquityLakhs.toFixed(2)}L ({stacking.promoterContributionPercent}%) · Capital Subsidy ₹{stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L · Bank Exposure ₹{stacking.totalBankExposureLakhs.toFixed(2)}L
                </span>
                <span className="font-semibold text-[#B45309]">{INDICATIVE_VERIFY_NOTICE}</span>
              </div>
            )}

            {(Math.abs(blueprint.recommendedCapexLakhs - profile.fixedCapexLakhs) > 0.01 ||
              Math.abs(blueprint.recommendedWcLakhs - profile.workingCapitalLakhs) > 0.01 ||
              Math.abs(blueprint.recommendedSalesLakhs - profile.projectedYear1SalesLakhs) > 0.01) && (
              <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                <span>
                  This idea estimate suggests Capex ₹{blueprint.recommendedCapexLakhs}L / WC ₹{blueprint.recommendedWcLakhs}L / Sales ₹{blueprint.recommendedSalesLakhs}L (your active profile is ₹{profile.fixedCapexLakhs}L / ₹{profile.workingCapitalLakhs}L / ₹{profile.projectedYear1SalesLakhs}L).
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyBlueprintToProfile(false)}
                  className="px-2.5 py-1 rounded-md bg-[#0F2A4A] text-white font-semibold hover:bg-[#163A63] cursor-pointer whitespace-nowrap"
                >
                  Sync Estimate to Central Profile
                </button>
              </div>
            )}

            {appliedBanner && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#15803D] font-medium">
                Central enterprise profile updated — all tabs, DPR, and PDF now reflect these exact numbers.
              </div>
            )}

            {/* 2-Way Voice Follow-Up & Refinement Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!followUpText.trim()) return;
                const combined = `${ideaText}. Additional requirement: ${followUpText.trim()}`;
                setIdeaText(combined);
                setFollowUpText('');
                generateBlueprint(combined, budgetLakhs);
              }}
              className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center gap-2"
            >
              <button
                type="button"
                onClick={handleToggleFollowUpVoice}
                aria-pressed={isListeningFollowUp}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                  isListeningFollowUp
                    ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                    : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
                }`}
              >
                {isListeningFollowUp ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{isListeningFollowUp ? 'Listening...' : `Speak Follow-Up (${langInfo.nativeName})`}</span>
              </button>
              <input
                type="text"
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                placeholder='Refine by voice or text (e.g., "Rented shed 1500 sq ft, women-owned, exporting outside state")'
                className="flex-1 h-10 px-3 text-xs bg-[#F8F7F4] border border-stone-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
              />
              <button
                type="submit"
                disabled={!followUpText.trim() || loading}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Refine Blueprint
              </button>
            </form>
          </div>

          {/* 0. Chronological Day 1-45 Sequence + Scam / Sanction Order Safeguards */}
          {blueprint.chronologicalSequence && blueprint.chronologicalSequence.length > 0 && (
            <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
                <div>
                  <div className="text-xs font-semibold text-[#B45309] flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>Exact Day-1 to Day-45 Launch Order &amp; Subsidy Disqualification Safeguards</span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 mt-1">
                    {ui.chronologicalHeading}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSection(
                      'chronological-seq',
                      blueprint.chronologicalSequence
                        .map((c) => `${c.order}: ${c.action}. Why: ${c.whyOrderMatters}. Fee: ${c.approxCostAndFee}`)
                        .join('. ')
                    )
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {speakingId === 'chronological-seq' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'chronological-seq' ? ui.stopAudio : ui.listen}</span>
                </button>
              </div>

              <div className="divide-y divide-stone-200">
                {blueprint.chronologicalSequence.map((stepItem, idx) => {
                  const key = `seq-${idx}`;
                  const checked = Boolean(doneMilestones[key]);
                  return (
                    <div key={key} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleMilestoneDone(key)}
                        aria-pressed={checked}
                        aria-label={`Mark ${stepItem.action} as done`}
                        className="mt-0.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md hover:bg-stone-100 cursor-pointer shrink-0"
                      >
                        {checked ? (
                          <CheckSquare className="w-5 h-5 text-[#15803D]" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className={`text-sm font-bold ${checked ? 'line-through text-slate-400' : 'text-[#0F2A4A]'}`}>
                            <span className="font-mono text-xs mr-2 text-[#15803D]">{stepItem.order}</span>
                            {stepItem.action}
                          </div>
                          <span className="text-[11px] font-mono font-semibold text-slate-700 bg-[#F8F7F4] border border-stone-200 px-2 py-0.5 rounded">
                            {stepItem.approxCostAndFee}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          <span className="font-semibold text-slate-800">Why Order Matters: </span>
                          {stepItem.whyOrderMatters}
                        </p>
                        <div className="text-[11px] font-medium text-[#0F2A4A]">
                          Portal / Office: {stepItem.portalOrOffice}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 0b. NIC 2008 Activity Codes & PMEGP Negative List Warning */}
          {blueprint.nicCodes && blueprint.nicCodes.length > 0 && (
            <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <Hash className="w-4 h-4 text-[#0F2A4A]" />
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {ui.nicHeading}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSection(
                      'nic-codes',
                      blueprint.nicCodes
                        .map((n) => `NIC Code ${n.code}: ${n.description}. Eligibility: ${n.negativeListCheck}`)
                        .join('. ')
                    )
                  }
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1 cursor-pointer"
                >
                  {speakingId === 'nic-codes' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'nic-codes' ? ui.stopAudio : ui.listen}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {blueprint.nicCodes.map((nic, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1.5">
                    <div className="font-mono text-xs font-bold text-[#0F2A4A]">NIC Code: {nic.code}</div>
                    <div className="text-xs font-semibold text-slate-900">{nic.description}</div>
                    <div className="text-xs text-[#15803D] leading-relaxed">{nic.negativeListCheck}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 1. Firm & MSME (Udyam) Registration Steps + Submission Offices */}
          <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
              <div>
                <div className="text-xs font-semibold text-[#0F2A4A] flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4" />
                  <span>Step 1 of Setup · Selected Structure: {canonicalOwnership}</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 mt-1">
                  {ui.regHeading}
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleSpeakSection(
                    'reg-steps',
                    blueprint.registrationSteps
                      .map((s) => `${s.stepTitle}. Submit at ${s.whereToSubmit}. Documents: ${s.documentsRequired.join(', ')}`)
                      .join('. ')
                  )
                }
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
              >
                {speakingId === 'reg-steps' ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                )}
                <span>{speakingId === 'reg-steps' ? ui.stopAudio : ui.listen}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {blueprint.registrationSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[#0F2A4A]">
                        {step.stepTitle}
                      </h4>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      Timeline: {step.timelineDays}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-800 mb-1">
                        Documents Required:
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {step.documentsRequired.map((doc, dIdx) => (
                          <li key={dIdx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                            <span>{doc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-stone-200 space-y-1.5 text-xs">
                    <div>
                      <span className="font-semibold text-slate-800">Where to Go / Submit: </span>
                      <span className="text-slate-600">{step.whereToSubmit}</span>
                    </div>
                    {step.portalUrl && (
                      <a
                        href={step.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0F2A4A] hover:underline"
                      >
                        Official Portal <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Land, Shed & CLU/NA Criteria + 3. GST Registration Guide (Side-by-Side 2-Col) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Land & Shed Criteria */}
            <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0F2A4A]" />
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {ui.landHeading}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSection(
                      'land-guide',
                      `${blueprint.landAndLocationCriteria.landTypeAllowed}. ${blueprint.landAndLocationCriteria.cluOrNaRule}. ${blueprint.landAndLocationCriteria.powerAndShedNorms}`
                    )
                  }
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1 cursor-pointer"
                >
                  {speakingId === 'land-guide' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'land-guide' ? ui.stopAudio : ui.listen}</span>
                </button>
              </div>

              <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
                  <div className="text-xs font-bold text-[#0F2A4A] mb-1">Permitted Land / Zone</div>
                  <p>{blueprint.landAndLocationCriteria.landTypeAllowed}</p>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-900 mb-1">
                    NA / CLU Agricultural Land Conversion Rule
                  </div>
                  <p className="text-xs text-slate-600">{blueprint.landAndLocationCriteria.cluOrNaRule}</p>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-900 mb-1">
                    Power Load &amp; Shed Norms
                  </div>
                  <p className="text-xs text-slate-600">
                    {blueprint.landAndLocationCriteria.powerAndShedNorms}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950">
                  <span className="font-semibold">Subsidy Location Tip: </span>
                  {blueprint.landAndLocationCriteria.zoneRecommendation}
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-900 mb-1">
                    Land / Rent Proofs to Keep Ready:
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {blueprint.landAndLocationCriteria.documentsNeeded.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* How to Take GST Registration */}
            <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#0F2A4A]" />
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {ui.gstHeading}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSection(
                      'gst-guide',
                      `${blueprint.gstRegistrationGuide.isMandatoryOrRecommended}. ${blueprint.gstRegistrationGuide.thresholdNote}. Steps: ${blueprint.gstRegistrationGuide.steps.join('. ')}`
                    )
                  }
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1 cursor-pointer"
                >
                  {speakingId === 'gst-guide' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'gst-guide' ? ui.stopAudio : ui.listen}</span>
                </button>
              </div>

              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-950 leading-relaxed">
                <div className="font-bold mb-0.5">
                  {blueprint.gstRegistrationGuide.isMandatoryOrRecommended}
                </div>
                <div>{blueprint.gstRegistrationGuide.thresholdNote}</div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-900 mb-1.5">
                  5-Step Filing Process on gst.gov.in (₹0 Govt Fee):
                </div>
                <ol className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                  {blueprint.gstRegistrationGuide.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-900 mb-1">
                  GST Registration Documents:
                </div>
                <ul className="space-y-1 text-xs text-slate-600">
                  {blueprint.gstRegistrationGuide.documentsRequired.map((d, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2.5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">{blueprint.gstRegistrationGuide.portalAndOffice}</span>
                <a
                  href="https://www.gst.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F2A4A] hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  gst.gov.in <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </section>
          </div>

          {/* 4. Required NOCs & Sectoral Clearances */}
          <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#B45309]" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {ui.nocHeading}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Check these clearances before signing heavy machinery orders or starting operations
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleSpeakSection(
                    'noc-guide',
                    blueprint.nocAndLicenses
                      .map((n) => `${n.nocName} from ${n.authorityAndPlace}. Rule: ${n.applicabilityRule}`)
                      .join('. ')
                  )
                }
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
              >
                {speakingId === 'noc-guide' ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                )}
                <span>{speakingId === 'noc-guide' ? ui.stopAudio : ui.listen}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {blueprint.nocAndLicenses.map((noc, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-slate-900">{noc.nocName}</h4>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        noc.priority === 'Mandatory Before Start'
                          ? 'text-[#B91C1C]'
                          : noc.priority === 'Sector / Pollution Specific'
                          ? 'text-[#B45309]'
                          : 'text-[#0F2A4A]'
                      }`}
                    >
                      {noc.priority}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#0F2A4A]">
                    Authority / Office: {noc.authorityAndPlace}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{noc.applicabilityRule}</p>
                  <div className="text-xs text-slate-700 pt-1">
                    <span className="font-semibold">Docs Needed: </span>
                    {noc.documentsRequired.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Physical Offices & Portals to Visit */}
          <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#0F2A4A]" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {ui.officesHeading} · {profile.district || statePolicy.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Exact departments, local address clues, whom to meet, and papers to take inside
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSection(
                      'offices-guide',
                      blueprint.officesToVisit
                        .map(
                          (o) =>
                            `${o.officeName}. Where: ${o.whereToGo}. ${
                              o.whomToMeet ? `Whom to meet: ${o.whomToMeet}.` : ''
                            } Purpose: ${o.purpose}. ${
                              o.documentsToCarry?.length
                                ? `Carry: ${o.documentsToCarry.join(', ')}.`
                                : ''
                            }`
                        )
                        .join(' ')
                    )
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {speakingId === 'offices-guide' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'offices-guide' ? ui.stopAudio : ui.listen}</span>
                </button>

                <button
                  type="button"
                  onClick={onGoToLegalMap}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#0F2A4A] text-[#0F2A4A] hover:bg-[#0F2A4A] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Find Exact {profile.district || statePolicy.code} Offices on Google Maps</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {blueprint.officesToVisit.map((off, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2"
                >
                  <div className="text-sm font-bold text-[#0F2A4A]">{off.officeName}</div>
                  <div className="text-xs text-slate-600 leading-relaxed">{off.purpose}</div>
                  <div className="text-xs text-slate-800 pt-1">
                    <span className="font-semibold">Where to Go: </span>
                    <span>{off.whereToGo}</span>
                  </div>
                  {off.whomToMeet && (
                    <div className="text-xs text-[#15803D]">
                      <span className="font-bold">Whom to Meet: </span>
                      <span>{off.whomToMeet}</span>
                    </div>
                  )}
                  {off.documentsToCarry && off.documentsToCarry.length > 0 && (
                    <div className="text-xs text-slate-700 pt-1 border-t border-stone-200">
                      <span className="font-semibold">Papers to Carry: </span>
                      <span>{off.documentsToCarry.join(' · ')}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 6. Post-Setup Market Access, 45-Day Payment Protection, IP Rebates & EDP Training */}
          {blueprint.postSetupGrowthAndProtections && (
            <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#15803D]" />
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Post-Setup Protections, GeM Quota, 50% IP Rebate &amp; EDP Training
                    </h3>
                    <p className="text-xs text-slate-500">
                      Essential MSME benefits to activate immediately after registration
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeakSection(
                      'post-setup-growth',
                      `GeM Market: ${blueprint.postSetupGrowthAndProtections.gemOnboarding}. Payment Protection: ${blueprint.postSetupGrowthAndProtections.tredsAndSamadhaan}. IP Rebate: ${blueprint.postSetupGrowthAndProtections.ipTrademarkRebate}. ZED Quality: ${blueprint.postSetupGrowthAndProtections.zedAndQuality}. EDP Training: ${blueprint.postSetupGrowthAndProtections.edpTraining}`
                    )
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {speakingId === 'post-setup-growth' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'post-setup-growth' ? ui.stopAudio : ui.listen}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1">
                  <div className="font-bold text-[#0F2A4A]">GeM 25% MSE Procurement &amp; Zero EMD</div>
                  <p className="text-slate-600 leading-relaxed">
                    {blueprint.postSetupGrowthAndProtections.gemOnboarding}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1">
                  <div className="font-bold text-[#0F2A4A]">TReDS &amp; 45-Day Buyer Payment Law</div>
                  <p className="text-slate-600 leading-relaxed">
                    {blueprint.postSetupGrowthAndProtections.tredsAndSamadhaan}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1">
                  <div className="font-bold text-[#0F2A4A]">50% Trademark &amp; 80% Patent Rebate</div>
                  <p className="text-slate-600 leading-relaxed">
                    {blueprint.postSetupGrowthAndProtections.ipTrademarkRebate}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1">
                  <div className="font-bold text-[#15803D]">MSME Sustainable (ZED) 100% Subsidy</div>
                  <p className="text-slate-600 leading-relaxed">
                    {blueprint.postSetupGrowthAndProtections.zedAndQuality}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-1 md:col-span-2 lg:col-span-2">
                  <div className="font-bold text-[#B45309]">Mandatory EDP Training (RSETI / KVIC)</div>
                  <p className="text-slate-600 leading-relaxed">
                    {blueprint.postSetupGrowthAndProtections.edpTraining}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      <MsmeFaqSection
        language={language}
        statePolicy={statePolicy}
        profile={profile}
        onOpenLiveVoice={onOpenLiveVoice}
      />

      <StepFooterBar
        nextLabel={`${ui.next}: ${ui.stackerTab}`}
        nextHint={ui.stackerHint}
        onNext={() => {
          if (blueprint) {
            handleApplyBlueprintToProfile(true);
          } else {
            onGoToStacker();
          }
        }}
      />
    </div>
  );
};
