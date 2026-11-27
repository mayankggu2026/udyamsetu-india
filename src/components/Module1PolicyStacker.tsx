import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Languages,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CentralScheme,
  EnterpriseProfile,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import { CENTRAL_SCHEMES } from '../data/centralSchemes';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { DEFAULT_SCHEME_RULES, SchemeRuleParameters } from '../data/schemeRules';
import { computeSubsidyOptimizations } from '../utils/calculations';
import { buildSafeAdvisorFallback } from '../utils/advisorRules';
import {
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeech,
} from '../utils/speech';
import { StateSubsidyChatbot } from './StateSubsidyChatbot';
import { JargonTooltip } from './JargonTooltip';
import { InlineSkeletonLines } from './SkeletonLoader';
import { StepFooterBar } from './JourneyStepper';
import { AnalysisModeBadge } from './AnalysisModeBadge';

interface Module1PolicyStackerProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  schemeRules?: SchemeRuleParameters;
  language: LanguageCode;
  onBackToIdea: () => void;
  onGoToDpr: () => void;
  onOpenLiveVoice: () => void;
  onApplyProfilePatch?: (patch: Partial<EnterpriseProfile>) => void;
}

interface TranslatedCardState {
  title: string;
  summary: string;
  items: string[];
  loading: boolean;
}

export const Module1PolicyStacker: React.FC<Module1PolicyStackerProps> = ({
  profile,
  statePolicy,
  stacking,
  schemeRules = DEFAULT_SCHEME_RULES,
  language,
  onBackToIdea,
  onGoToDpr,
  onOpenLiveVoice,
  onApplyProfilePatch,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, TranslatedCardState>>({});

  // Multilingual Advisory state
  const [question, setQuestion] = useState('');
  const [advisoryAnswer, setAdvisoryAnswer] = useState<string | null>(null);
  const [advisorySource, setAdvisorySource] = useState<string | null>(null);
  const [advisorySources, setAdvisorySources] = useState<{ title: string; uri: string }[]>([]);
  const [advisoryLoading, setAdvisoryLoading] = useState(false);
  const [advisoryError, setAdvisoryError] = useState<string | null>(null);
  const [listeningVoice, setListeningVoice] = useState(false);

  // AI Subsidy Maximizer state
  const [optNarrative, setOptNarrative] = useState<string | null>(null);
  const [optAnalysisMode, setOptAnalysisMode] = useState<'full_ai' | 'quick_estimate' | 'cached_ai' | undefined>(undefined);
  const [optLoading, setOptLoading] = useState(false);
  const [previousSnapshot, setPreviousSnapshot] = useState<Partial<EnterpriseProfile> | null>(null);

  const optimizationScenarios = useMemo(
    () => computeSubsidyOptimizations(profile, statePolicy, stacking, schemeRules),
    [profile, statePolicy, stacking, schemeRules]
  );

  const eligibleSchemes = useMemo(() => {
    return CENTRAL_SCHEMES.filter((s) => {
      const tierOk = s.tiers.includes(profile.tier);
      const sectorOk = s.sectors === 'All' || s.sectors.includes(profile.sector);
      const catOk = s.categories === 'All' || s.categories.includes(profile.category);
      return tierOk && sectorOk && catOk;
    });
  }, [profile.tier, profile.sector, profile.category]);

  const handleRunOptimizerBrief = async () => {
    setOptLoading(true);
    try {
      const res = await fetch('/api/ai/optimize-stack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          statePolicy,
          currentTotalBenefitLakhs: stacking.totalCombinedBenefitLakhs,
          scenarios: optimizationScenarios,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
        }),
      });
      const data = await res.json();
      setOptNarrative(data.narrative || null);
      setOptAnalysisMode(data.analysisMode || (data.source === 'gemini' ? 'full_ai' : 'quick_estimate'));
    } catch {
      if (optimizationScenarios[0]) {
        setOptNarrative(
          `${optimizationScenarios[0].title}: +₹${optimizationScenarios[0].deltaBenefitLakhs.toFixed(2)}L. ${optimizationScenarios[0].rationale}`
        );
        setOptAnalysisMode('quick_estimate');
      }
    } finally {
      setOptLoading(false);
    }
  };

  const handleApplyOptimization = (patch: Partial<EnterpriseProfile>) => {
    if (!onApplyProfilePatch) return;
    setPreviousSnapshot({
      zone: profile.zone,
      category: profile.category,
      tier: profile.tier,
      fixedCapexLakhs: profile.fixedCapexLakhs,
    });
    onApplyProfilePatch(patch);
  };

  const handleSpeak = (id: string, text: string) => {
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

  const handleTranslateCard = async (
    cardId: string,
    title: string,
    summary: string,
    items: string[]
  ) => {
    if (language === 'en') return;
    setTranslations((prev) => ({
      ...prev,
      [cardId]: { title, summary, items, loading: true },
    }));

    try {
      const res = await fetch('/api/ai/translate-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cacheKey: cardId,
          targetLanguageCode: language,
          targetLanguageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          title,
          summary,
          items,
        }),
      });
      const data = await res.json();
      setTranslations((prev) => ({
        ...prev,
        [cardId]: {
          title: data.title || title,
          summary: data.summary || summary,
          items: Array.isArray(data.items) ? data.items : items,
          loading: false,
        },
      }));
    } catch {
      setTranslations((prev) => ({
        ...prev,
        [cardId]: { title, summary, items, loading: false },
      }));
    }
  };

  const handleAskAdvisor = async (customQuery?: string) => {
    const q = (customQuery ?? question).trim();
    if (!q) return;
    setAdvisoryLoading(true);
    setAdvisoryError(null);

    const stackingSummaryPayload = {
      effectiveCapitalSubsidyLakhs: stacking.effectiveCapitalSubsidyLakhs,
      centralCapitalSubsidyLakhs: stacking.centralCapitalSubsidyLakhs,
      stateCapitalSubsidyLakhs: stacking.stateCapitalSubsidyLakhs,
      totalFiveYearRevenueBenefitLakhs: stacking.totalFiveYearRevenueBenefitLakhs,
      totalBankExposureLakhs: stacking.totalBankExposureLakhs,
      netTermLoanLakhs: stacking.netTermLoanLakhs,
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
        body: JSON.stringify({
          question: q,
          languageCode: language,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          profile,
          statePolicy,
          schemeRules,
          stackingSummary: stackingSummaryPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Advisory request failed');
      setAdvisoryAnswer(data.answer);
      setAdvisorySource(data.source);
      setAdvisorySources(Array.isArray(data.sources) ? data.sources : []);
    } catch {
      const safeFallback = buildSafeAdvisorFallback({
        question: q,
        profile,
        statePolicy,
        stackingSummary: stackingSummaryPayload,
        schemeRules,
      });
      setAdvisoryAnswer(safeFallback);
      setAdvisorySource('rule-engine');
      setAdvisorySources([]);
      setAdvisoryError('Offline rule-based guidance shown (live AI advisor temporarily unavailable).');
    } finally {
      setAdvisoryLoading(false);
    }
  };

  const handleVoiceQuestion = () => {
    if (listeningVoice) return;
    setListeningVoice(true);
    startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setQuestion(transcript);
        handleAskAdvisor(transcript);
      },
      () => setListeningVoice(false),
      (err) => {
        setAdvisoryError(err);
        setListeningVoice(false);
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME policy subsidy question',
      }
    );
  };

  const stateCardKey = `state-${statePolicy.code}`;
  const stateTranslated = translations[`${stateCardKey}::${language}`];
  const activeStateTitle =
    language !== 'en' && stateTranslated ? stateTranslated.title : statePolicy.policyName;
  const activeStateHighlights =
    language !== 'en' && stateTranslated ? stateTranslated.items : statePolicy.highlights;
  const activeStateNotes =
    language !== 'en' && stateTranslated ? stateTranslated.summary : statePolicy.stackingNotes;

  return (
    <div className="space-y-6">
      {/* 4-Column De-Densified KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 flex items-center">
            <span>{ui.totalCombinedBenefit}</span>
            <JargonTooltip termKey="CIS" align="left" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#0F2A4A]">
            ₹{stacking.totalCombinedBenefitLakhs.toFixed(2)}L
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {stacking.capitalSubsidySchemeName}: ₹{stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L + 5-Yr ₹
            {stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono leading-snug">
            {stacking.capitalSubsidyFormula}
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 flex items-center">
            <span>{ui.netTermLoan}</span>
            <JargonTooltip termKey="EMI" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
            ₹{stacking.netTermLoanLakhs.toFixed(2)}L
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            Bank EMI ₹{stacking.nominalMonthlyEmiInr.toLocaleString('en-IN')}/mo · Post-subsidy ₹
            {stacking.effectiveMonthlyEmiInr.toLocaleString('en-IN')}/mo
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono leading-snug">
            Equity ₹{stacking.ownEquityLakhs.toFixed(2)}L ({stacking.promoterContributionPercent}%) · {stacking.promoterContributionFormula}
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 flex items-center">
            <span>CGTMSE Collateral Cover</span>
            <JargonTooltip termKey="CGTMSE" />
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#15803D]">
            {profile.tier === 'Medium' ? 'RBI Norms' : `${stacking.cgtmseCoveragePercent}% Cover`}
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            {profile.tier === 'Medium'
              ? `Exposure ₹${stacking.totalBankExposureLakhs.toFixed(2)}L`
              : `Annual Fee ~₹${stacking.cgtmseAnnualFeeInr.toLocaleString('en-IN')}/yr`}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono leading-snug">
            {stacking.cgtmseFormula}
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 flex items-center">
              <span>{ui.stateBenefit}</span>
              <JargonTooltip termKey="SGST" align="right" />
            </div>
            <div className="mt-1.5 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#B45309]">
              ₹{stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L
            </div>
          </div>
          <div className="mt-1 space-y-1">
            <div className="text-xs text-slate-600">
              Interest, Net SGST &amp; power duty relief
            </div>
            <div className="text-[11px] font-semibold text-[#B45309]">
              {stacking.indicativeNotice}
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace: Stacking Ledger + AI Multilingual Policy Advisor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Stacking Conflict Resolver + Breakdown Table */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  {ui.step2Heading} · {statePolicy.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Project Cost ₹{stacking.totalProjectCostLakhs.toFixed(2)}L · Single-capital-grant conflict rules enforced automatically
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleSpeak(
                    'waterfall-summary',
                    `For your ${profile.tier} ${profile.sector} enterprise in ${statePolicy.name}, total combined central and state benefits are ${stacking.totalCombinedBenefitLakhs} lakh rupees, including ${stacking.effectiveCapitalSubsidyLakhs} lakh capital subsidy and ${stacking.totalFiveYearRevenueBenefitLakhs} lakh five-year state savings. Net term loan is ${stacking.netTermLoanLakhs} lakh rupees with estimated EMI of ${stacking.estimatedMonthlyEmiInr} rupees per month.`
                  )
                }
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                {speakingId === 'waterfall-summary' ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>{ui.stopAudio}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                    <span>{ui.listen}</span>
                  </>
                )}
              </button>
            </div>

            {/* Conflict Notices (Clean hairline boxes, no border-l-4) */}
            {stacking.conflictNotices.length > 0 && (
              <div className="mt-3 space-y-2">
                {stacking.conflictNotices.map((notice, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-950 leading-relaxed"
                  >
                    <span className="font-semibold">Stacking Rule Note: </span>
                    {notice}
                  </div>
                ))}
              </div>
            )}

            {/* Breakdown Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3">{ui.colScheme}</th>
                    <th className="py-2 px-2">{ui.colSource}</th>
                    <th className="py-2 px-2">{ui.colStatus}</th>
                    <th className="py-2 pl-2 text-right">{ui.colBenefit} (₹ L)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {stacking.breakdown.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900">
                          {row.source} · {row.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{row.reason}</div>
                      </td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 whitespace-nowrap">
                        {row.benefitCategory}
                      </td>
                      <td className="py-2.5 px-2 text-xs whitespace-nowrap">
                        {row.status === 'Stacked' ? (
                          <span className="font-semibold text-[#15803D]">Stacked</span>
                        ) : row.status === 'Replaced by Higher Option' ? (
                          <span className="text-slate-400">Replaced</span>
                        ) : (
                          <span className="font-semibold text-[#0F2A4A]">Mandate</span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {row.estimatedBenefitLakhs > 0
                          ? `₹${row.estimatedBenefitLakhs.toFixed(2)}L`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Visual Project Funding & 5-Yr Subsidy Mix Bar */}
            {(() => {
              const totalScale = Math.max(
                1,
                stacking.effectiveCapitalSubsidyLakhs +
                  stacking.totalFiveYearRevenueBenefitLakhs +
                  stacking.ownEquityLakhs +
                  stacking.netTermLoanLakhs
              );
              const capGrantPct = Math.round(
                (stacking.effectiveCapitalSubsidyLakhs / totalScale) * 100
              );
              const revSubPct = Math.round(
                (stacking.totalFiveYearRevenueBenefitLakhs / totalScale) * 100
              );
              const equityPct = Math.round((stacking.ownEquityLakhs / totalScale) * 100);
              const loanPct = Math.max(0, 100 - capGrantPct - revSubPct - equityPct);

              return (
                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Funding &amp; Incentive Mix
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      Combined Subsidies vs. Debt &amp; Equity
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100">
                    <div
                      className="bg-[#15803D] h-full transition-all"
                      style={{ width: `${capGrantPct}%` }}
                      title={`Capital Grant ₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L`}
                    />
                    <div
                      className="bg-[#D97706] h-full transition-all"
                      style={{ width: `${revSubPct}%` }}
                      title={`5-Yr State Revenue Savings ₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L`}
                    />
                    <div
                      className="bg-slate-400 h-full transition-all"
                      style={{ width: `${equityPct}%` }}
                      title={`Promoter Equity ₹${stacking.ownEquityLakhs.toFixed(2)}L`}
                    />
                    <div
                      className="bg-[#0F2A4A] h-full transition-all"
                      style={{ width: `${loanPct}%` }}
                      title={`Net Term Loan ₹${stacking.netTermLoanLakhs.toFixed(2)}L`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#15803D]" />
                      Capital Grant ₹{stacking.effectiveCapitalSubsidyLakhs.toFixed(1)}L
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
                      5-Yr State Savings ₹{stacking.totalFiveYearRevenueBenefitLakhs.toFixed(1)}L
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-slate-400" />
                      Own Equity ₹{stacking.ownEquityLakhs.toFixed(1)}L
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#0F2A4A]" />
                      Net Term Loan ₹{stacking.netTermLoanLakhs.toFixed(1)}L
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Sources:</span>
              <a
                href="https://www.kviconline.gov.in/pmegpeportal/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                kviconline.gov.in
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://udyamregistration.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                udyamregistration.gov.in
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={statePolicy.nodalPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                {statePolicy.nodalAgency}
              </a>
            </div>
          </div>

          {/* Interactive AI Subsidy Maximizer */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {ui.optimizerHeading}
                  </h3>
                  {optAnalysisMode && (
                    <AnalysisModeBadge mode={optAnalysisMode} language={language} />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tests eligible zone, category, and tier structures against Central &amp; {statePolicy.name} rules
                </p>
              </div>
              <div className="flex items-center gap-2">
                {previousSnapshot && onApplyProfilePatch && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyProfilePatch(previousSnapshot);
                      setPreviousSnapshot(null);
                    }}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revert</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRunOptimizerBrief}
                  disabled={optLoading}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{optLoading ? 'Analyzing...' : 'AI Strategy Brief'}</span>
                </button>
              </div>
            </div>

            {optLoading && (
              <InlineSkeletonLines
                label={`Testing legal optimization paths for ${statePolicy.name}...`}
              />
            )}

            {!optLoading && optNarrative && (
              <div
                dir={langInfo.rtl ? 'rtl' : 'ltr'}
                className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200 text-xs text-slate-800 leading-relaxed"
              >
                {optNarrative}
              </div>
            )}

            {optimizationScenarios.length === 0 ? (
              <p className="text-xs text-[#15803D] font-medium">
                Your current unit structure already captures the maximum eligible Central + {statePolicy.name} subsidy bracket.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {optimizationScenarios.map((scen) => (
                  <div
                    key={scen.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-slate-900">{scen.title}</span>
                        <span className="font-mono tabular-nums text-xs font-bold text-[#15803D]">
                          {scen.deltaBenefitLakhs > 0
                            ? `+₹${scen.deltaBenefitLakhs.toFixed(2)}L Extra`
                            : `+${scen.cgtmseDeltaPct}% CGTMSE Cover`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {scen.rationale}
                      </p>
                    </div>
                    {onApplyProfilePatch && (
                      <button
                        type="button"
                        onClick={() => handleApplyOptimization(scen.patch)}
                        className="shrink-0 min-h-[34px] px-3 py-1.5 rounded-lg border border-[#0F2A4A] text-[#0F2A4A] hover:bg-[#0F2A4A] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Apply Change
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* State / UT Policy Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">
                  {statePolicy.name} ({statePolicy.isUT ? 'Union Territory' : 'State'}) · Nodal:{' '}
                  {statePolicy.nodalAgency}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 mt-1">
                  {activeStateTitle}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {language !== 'en' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTranslateCard(
                        `${stateCardKey}::${language}`,
                        statePolicy.policyName,
                        statePolicy.stackingNotes,
                        statePolicy.highlights
                      )
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>
                      {stateTranslated?.loading ? 'Translating...' : ui.translateCard}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      'state-policy',
                      `${activeStateTitle}. ${activeStateHighlights.join('. ')}. ${activeStateNotes}`
                    )
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {speakingId === 'state-policy' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                  <span>{speakingId === 'state-policy' ? ui.stopAudio : ui.listen}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs border-y border-slate-100 py-3">
              <div>
                <span className="text-slate-500">Capital Subsidy (CIS)</span>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {statePolicy.cisPercentGeneral}%–{statePolicy.cisPercentSpecial}% (Cap ₹
                  {statePolicy.cisMaxCapLakhs}L)
                </div>
              </div>
              <div>
                <span className="text-slate-500">Interest Subsidy</span>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {statePolicy.interestSubsidyPercent}% p.a. ({statePolicy.interestSubsidyYears} yrs)
                </div>
              </div>
              <div>
                <span className="text-slate-500">Net SGST Refund</span>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {statePolicy.sgstReimbursementPercent}% ({statePolicy.sgstYears} yrs)
                </div>
              </div>
              <div>
                <span className="text-slate-500">Stamp Duty Waiver</span>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {statePolicy.stampDutyExemptionPercent}% Exemption
                </div>
              </div>
              <div>
                <span className="text-slate-500">Power Rebate</span>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  ₹{statePolicy.powerSubsidyPerUnitInr.toFixed(2)}/unit ·{' '}
                  {statePolicy.electricityDutyExemptionYears}y Duty Free
                </div>
              </div>
              <div>
                <span className="text-slate-500">Industrial Land Rebate</span>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {statePolicy.landShedRebatePercent}% (+{statePolicy.womenScStTopUpPercent}% Women/SC/ST)
                </div>
              </div>
            </div>

            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {activeStateHighlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-600 leading-relaxed">{activeStateNotes}</p>

            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Park: {statePolicy.industrialParkName} · Valid till {statePolicy.validUntil}
              </span>
              <a
                href={statePolicy.nodalPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0F2A4A] hover:underline inline-flex items-center gap-1"
              >
                State Portal <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Multilingual AI Policy Advisor + Eligible Central Schemes */}
        <div className="lg:col-span-5 space-y-5">
          {/* AI Policy Advisor */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  {ui.askAdvisor} ({langInfo.nativeName})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Grounded in {statePolicy.name}, {profile.tier} {profile.sector}, {profile.category}, ₹
                  {profile.fixedCapexLakhs}L Capex.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenLiveVoice}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Live Voice Call</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                `Can I stack ${statePolicy.name} subsidy with CGTMSE?`,
                `What documents do I need for ₹${profile.fixedCapexLakhs}L loan?`,
                `How do Women/SC/ST quotas apply on GeM?`,
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuestion(sample);
                    handleAskAdvisor(sample);
                  }}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md text-slate-700 text-left cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAskAdvisor();
                }}
                placeholder={`Ask in ${langInfo.englishName} or ${langInfo.nativeName}...`}
                className="flex-1 h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F2A4A]"
              />
              {isVoiceInputSupported() && (
                <button
                  type="button"
                  onClick={handleVoiceQuestion}
                  aria-label="Voice input question"
                  className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center cursor-pointer ${
                    listeningVoice
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {listeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                disabled={advisoryLoading || !question.trim()}
                onClick={() => handleAskAdvisor()}
                className="min-h-[40px] px-4 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{advisoryLoading ? 'Thinking...' : 'Ask'}</span>
              </button>
            </div>

            {advisoryLoading && (
              <div className="mt-4">
                <InlineSkeletonLines
                  label={`Preparing ${langInfo.nativeName} guidance grounded in ${statePolicy.name} rules...`}
                />
              </div>
            )}

            {advisoryError && (
              <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {advisoryError}
              </div>
            )}

            {!advisoryLoading && advisoryAnswer && (
              <div
                dir={langInfo.rtl ? 'rtl' : 'ltr'}
                className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200">
                  <span className="text-xs font-semibold text-slate-700">
                    Policy Guidance ({langInfo.nativeName}) ·{' '}
                    {advisorySource === 'gemini' ? 'AI Verified' : 'Rule Engine Verified'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSpeak('advisory-answer', advisoryAnswer)}
                    className="text-xs font-medium text-[#0F2A4A] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {speakingId === 'advisory-answer' ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" /> {ui.stopAudio}
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" /> {ui.listen}
                      </>
                    )}
                  </button>
                </div>
                <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {advisoryAnswer}
                </div>
                {advisorySources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-600">
                      Google Search Sources
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      {advisorySources.map((src) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0F2A4A] hover:underline inline-flex items-center gap-1"
                        >
                          <span className="truncate max-w-[220px]">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Eligible Central Schemes List */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Eligible Central Schemes &amp; Mandates ({eligibleSchemes.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Filtered for {profile.tier} · {profile.sector} · {profile.category}
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {eligibleSchemes.map((scheme: CentralScheme) => {
                const tKey = `scheme-${scheme.id}::${language}`;
                const tState = translations[tKey];
                const title = language !== 'en' && tState ? tState.title : `${scheme.shortName} — ${scheme.fullName}`;
                const summary = language !== 'en' && tState ? tState.summary : scheme.summary;
                const docs = language !== 'en' && tState ? tState.items : scheme.documentsRequired;

                return (
                  <div key={scheme.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-slate-500">
                          {scheme.ministry} · {scheme.subsidyType}
                        </div>
                        <h3 className="font-display text-sm font-bold text-slate-900 mt-0.5">
                          {title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {language !== 'en' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleTranslateCard(
                                tKey,
                                `${scheme.shortName} — ${scheme.fullName}`,
                                scheme.summary,
                                scheme.documentsRequired
                              )
                            }
                            className="px-2.5 py-1 rounded-md border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {tState?.loading ? '...' : ui.translateCard}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(`scheme-${scheme.id}`, `${title}. ${summary}`)
                          }
                          aria-label={`Listen to ${scheme.shortName}`}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {speakingId === `scheme-${scheme.id}` ? (
                            <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="mt-1.5 text-xs font-semibold text-[#15803D]">
                      {scheme.subsidyHighlight}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{summary}</p>
                    <div className="mt-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">Checklist: </span>
                      {docs.join(' · ')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <StepFooterBar
        prevLabel={`${ui.back}: ${ui.ideaTab}`}
        onPrev={onBackToIdea}
        nextLabel={`${ui.next}: ${ui.dprTab}`}
        nextHint={ui.dprHint}
        onNext={onGoToDpr}
      />

      <StateSubsidyChatbot
        profile={profile}
        statePolicy={statePolicy}
        stacking={stacking}
        schemeRules={schemeRules}
        language={language}
        onOpenLiveVoice={onOpenLiveVoice}
      />
    </div>
  );
};
