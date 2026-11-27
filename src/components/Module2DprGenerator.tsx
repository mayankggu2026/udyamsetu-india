import React, { useMemo, useRef, useState } from 'react';
import { Calculator, FileDown, Mic, MicOff, Printer, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  AiAuditResponse,
  DprFinancialSummary,
  EnterpriseProfile,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { isVoiceInputSupported, speakText, startVoiceRecognition, stopSpeech } from '../utils/speech';
import { parseProfileVoiceCommand } from '../utils/voiceProfileParser';
import { JargonTooltip } from './JargonTooltip';
import { AiSkeletonCard } from './SkeletonLoader';
import { StepFooterBar } from './JourneyStepper';
import { DprCashFlowCharts } from './DprCashFlowCharts';
import { LoanAmortizationTimeline } from './LoanAmortizationTimeline';
import { downloadProfessionalDprPdf } from '../utils/dprPdf';
import { AnalysisModeBadge } from './AnalysisModeBadge';

interface Module2DprGeneratorProps {
  profile: EnterpriseProfile;
  onChangeProfile: (updated: EnterpriseProfile) => void;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  dpr: DprFinancialSummary;
  language: LanguageCode;
  onBackToStacker?: () => void;
  onGoToCompliance?: () => void;
  onAuditComplete?: () => void;
}

const TENURE_OPTIONS = [3, 5, 7, 10, 12];
const RATE_PRESETS = [
  { label: 'Concessional 8.5%', rate: 8.5 },
  { label: 'PSU EBLR 9.75%', rate: 9.75 },
  { label: 'Commercial 11.5%', rate: 11.5 },
  { label: 'NBFC 13.5%', rate: 13.5 },
];

export const Module2DprGenerator: React.FC<Module2DprGeneratorProps> = ({
  profile,
  onChangeProfile,
  statePolicy,
  stacking,
  dpr,
  language,
  onBackToStacker,
  onGoToCompliance,
  onAuditComplete,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);

  const [auditResult, setAuditResult] = useState<AiAuditResponse | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [speakingAudit, setSpeakingAudit] = useState(false);
  const [speakingBrief, setSpeakingBrief] = useState(false);
  const [listeningLoanVoice, setListeningLoanVoice] = useState(false);
  const [loanVoiceNote, setLoanVoiceNote] = useState<string | null>(null);
  const stopLoanRecRef = useRef<(() => void) | null>(null);

  const emiBreakdown = useMemo(() => {
    const principalLakhs = Math.max(0, stacking.netTermLoanLakhs);
    const totalPayableLakhs = stacking.totalTermLoanPayableLakhs;
    const totalInterestLakhs = stacking.totalTermLoanInterestLakhs;
    const principalSharePct =
      totalPayableLakhs > 0 ? Math.round((principalLakhs / totalPayableLakhs) * 100) : 100;

    const y1 = dpr.years[0];
    const y1DebtServiceLakhs = y1
      ? Number((y1.principalRepaymentLakhs + y1.interestOnTermLoanLakhs).toFixed(2))
      : 0;
    const y1CashForDebtLakhs = y1
      ? Number((y1.patLakhs + y1.depreciationLakhs + y1.interestOnTermLoanLakhs).toFixed(2))
      : 0;

    return {
      nominalEmiInr: stacking.nominalMonthlyEmiInr,
      effectiveEmiInr: stacking.effectiveMonthlyEmiInr,
      effectiveRatePct: stacking.effectiveInterestRatePercent,
      totalPayableLakhs,
      totalInterestLakhs,
      principalSharePct,
      interestSharePct: Math.max(0, 100 - principalSharePct),
      y1DebtServiceLakhs,
      y1CashForDebtLakhs,
      monthlySubsidyReliefInr: stacking.monthlySubsidyReliefInr,
    };
  }, [
    stacking.netTermLoanLakhs,
    stacking.nominalMonthlyEmiInr,
    stacking.effectiveMonthlyEmiInr,
    stacking.effectiveInterestRatePercent,
    stacking.totalTermLoanInterestLakhs,
    stacking.totalTermLoanPayableLakhs,
    stacking.monthlySubsidyReliefInr,
    dpr.years,
  ]);

  const runUnderwritingAudit = async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/ai/audit-dpr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          statePolicy,
          stacking,
          dprSummary: {
            averageDscr: dpr.averageDscr,
            minimumDscr: dpr.minimumDscr,
            breakEvenPercent: dpr.breakEvenPercent,
            debtEquityRatio: dpr.debtEquityRatio,
            nayakTotalWcLakhs: dpr.nayakTotalWcLakhs,
          },
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Audit failed');
      setAuditResult(data);
      onAuditComplete?.();
    } catch {
      const score =
        dpr.averageDscr >= 1.75 && dpr.minimumDscr >= 1.25
          ? 84
          : dpr.averageDscr >= 1.35
          ? 74
          : 61;
      setAuditResult({
        source: 'rule-engine',
        analysisMode: 'quick_estimate',
        verdict: `${dpr.bankabilityGrade} (Offline Rule-Based Pre-Appraisal) — ${stacking.indicativeNotice}`,
        bankabilityScore: score,
        strengths: [
          `5-Year Average DSCR is ${dpr.averageDscr.toFixed(2)}x (Min ${dpr.minimumDscr.toFixed(2)}x vs RBI comfort ≥ 1.25x).`,
          `Debt-Equity Ratio is ${dpr.debtEquityRatio.toFixed(2)}:1 with Promoter Equity ₹${stacking.ownEquityLakhs.toFixed(2)}L (${stacking.promoterContributionPercent}%) and Capital Subsidy ₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L.`,
          `CGTMSE collateral-free cover assessed at ${stacking.cgtmseCoveragePercent}% (${stacking.cgtmseReason}).`,
        ],
        riskFlags: [
          dpr.minimumDscr < 1.25
            ? 'Year-1 DSCR is below 1.25x — consider extending loan tenure or seeking a 6-month moratorium.'
            : 'Verify machinery proforma invoices match the exact ₹' + profile.fixedCapexLakhs.toFixed(2) + 'L Capex in this DPR.',
          'Do NOT purchase machinery before bank loan sanction and PMEGP/state approval, or capital subsidy eligibility will be forfeited.',
        ],
        remediationPlan: [
          'Keep Udyam Registration (₹0 free), GST/exemption proof, and valid premise rent/sale deed ready.',
          'Submit DPR via JanSamarth / DIC along with GST vendor proforma quotations.',
          'Confirm final subsidy caps and bank credit norms with your District Industries Centre (DIC) or bank before paying anything.',
        ],
        recommendedSchemePath: `${stacking.capitalSubsidySchemeName} + ${statePolicy.policyName} + CGTMSE (${stacking.cgtmseCoveragePercent}%)`,
      });
      setAuditError('Offline rule-based pre-appraisal shown (live AI audit service temporarily unavailable).');
      onAuditComplete?.();
    } finally {
      setAuditLoading(false);
    }
  };

  const toggleSpeakAudit = () => {
    if (!auditResult) return;
    if (speakingAudit) {
      stopSpeech();
      setSpeakingAudit(false);
      return;
    }
    const text = `${auditResult.verdict}. Score ${auditResult.bankabilityScore} out of 100. Strengths: ${auditResult.strengths.join(
      '. '
    )}. Risk Flags: ${auditResult.riskFlags.join('. ')}.`;
    speakText(
      text,
      langInfo.speechLang,
      () => {
        setSpeakingBrief(false);
        setSpeakingAudit(true);
      },
      () => setSpeakingAudit(false)
    );
  };

  const toggleSpeakDprBrief = () => {
    if (speakingBrief) {
      stopSpeech();
      setSpeakingBrief(false);
      return;
    }
    const brief = `5-Year DPR Summary for ${profile.enterpriseName || 'your unit'} in ${statePolicy.name}. Bankability Status: ${dpr.bankabilityGrade}. Net Term Loan: ${stacking.netTermLoanLakhs.toFixed(2)} Lakhs for ${profile.loanTenureYears} years at ${profile.interestRatePercent} percent. Standard Monthly EMI is ₹${emiBreakdown.nominalEmiInr.toLocaleString('en-IN')}, and after ${statePolicy.code} interest subsidy it drops to ₹${emiBreakdown.effectiveEmiInr.toLocaleString('en-IN')}. 5-Year Average DSCR is ${dpr.averageDscr.toFixed(2)}, Break-Even is ${dpr.breakEvenPercent} percent, and Payback Period is ${dpr.paybackPeriodYears} years.`;
    speakText(
      brief,
      langInfo.speechLang,
      () => {
        setSpeakingAudit(false);
        setSpeakingBrief(true);
      },
      () => setSpeakingBrief(false)
    );
  };

  const handleToggleLoanVoice = () => {
    if (listeningLoanVoice) {
      stopLoanRecRef.current?.();
      stopLoanRecRef.current = null;
      setListeningLoanVoice(false);
      return;
    }
    if (!isVoiceInputSupported()) {
      setLoanVoiceNote('Speech recognition unavailable. Use the sliders below.');
      return;
    }
    setListeningLoanVoice(true);
    setLoanVoiceNote(`Listening (${langInfo.nativeName}) — Say tenure & rate e.g. "Tenure 7 years, interest rate 9.5 percent"`);
    stopLoanRecRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        const parsed = parseProfileVoiceCommand(transcript, profile);
        if (parsed.matchedAny) {
          onChangeProfile(parsed.updatedProfile);
          const msg = parsed.appliedChanges.join(', ');
          setLoanVoiceNote(`Applied: ${msg}`);
          speakText(`Updated ${msg}`, langInfo.speechLang);
        } else {
          setLoanVoiceNote(`Heard "${transcript}". Say e.g. "Loan tenure 7 years and interest rate 9.5 percent".`);
        }
      },
      () => {
        setListeningLoanVoice(false);
        stopLoanRecRef.current = null;
      },
      (err) => {
        setListeningLoanVoice(false);
        stopLoanRecRef.current = null;
        setLoanVoiceNote(`Voice stopped (${err}).`);
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'Loan tenure years and bank interest rate percent',
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Summary Strip */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">{ui.bankabilityLabel}</div>
            <div
              className={`h-10 px-3 rounded-lg border flex items-center text-xs font-semibold ${
                dpr.bankabilityGrade === 'Strong Bankable'
                  ? 'bg-emerald-50 border-emerald-200 text-[#15803D]'
                  : dpr.bankabilityGrade === 'Standard Bankable'
                  ? 'bg-slate-50 border-slate-200 text-[#0F2A4A]'
                  : 'bg-amber-50 border-amber-200 text-[#B45309]'
              }`}
            >
              {dpr.bankabilityGrade}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 mb-1 flex items-center">
              <span>{ui.nayakWcLabel}</span>
              <JargonTooltip termKey="NAYAK" />
            </div>
            <div className="h-10 px-3 rounded-lg bg-[#F8F7F4] border border-stone-200 flex items-center font-mono tabular-nums text-xs font-semibold text-slate-900">
              ₹{dpr.nayakBankLimitLakhs.toFixed(1)}L CC + ₹{dpr.nayakPromoterMarginLakhs.toFixed(1)}L
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">{ui.netTermLoan}</div>
            <div className="h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center font-mono tabular-nums text-xs font-semibold text-[#0F2A4A]">
              ₹{stacking.netTermLoanLakhs.toFixed(2)}L ({profile.loanTenureYears} yrs @ {profile.interestRatePercent}%)
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleSpeakDprBrief}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-200 bg-[#F8F7F4] text-[#0F2A4A] text-xs font-semibold hover:bg-stone-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {speakingBrief ? (
              <VolumeX className="w-4 h-4 text-[#B91C1C]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#15803D]" />
            )}
            <span>{speakingBrief ? ui.stopAudio : `${ui.listen} (${langInfo.nativeName})`}</span>
          </button>

          <button
            type="button"
            onClick={runUnderwritingAudit}
            disabled={auditLoading}
            className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg bg-[#0F2A4A] text-white text-xs sm:text-sm font-semibold hover:bg-[#163A63] disabled:opacity-50 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>{auditLoading ? '...' : ui.runAuditBtn}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadProfessionalDprPdf(
                profile,
                statePolicy,
                stacking,
                dpr,
                {
                  nominalEmiInr: emiBreakdown.nominalEmiInr,
                  effectiveEmiInr: emiBreakdown.effectiveEmiInr,
                  effectiveRatePct: emiBreakdown.effectiveRatePct,
                  totalInterestLakhs: emiBreakdown.totalInterestLakhs,
                  totalPayableLakhs: emiBreakdown.totalPayableLakhs,
                },
                auditResult,
                language
              )
            }
            className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg border border-[#0F2A4A] bg-white text-[#0F2A4A] text-xs sm:text-sm font-semibold hover:bg-[#0F2A4A]/5 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>{ui.downloadPdf}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-stone-50 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{ui.print}</span>
          </button>
        </div>
      </div>

      {/* Interactive Repayment & EMI Calculator (Dynamically drives DSCR & 5-Year Cash Flow) */}
      <section
        aria-label="Interactive Repayment and EMI Calculator"
        className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F2A4A]/8 text-[#0F2A4A] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Repayment &amp; EMI Calculator
              </h3>
              <p className="text-xs text-slate-500">
                Tune loan tenure and bank interest rate — DSCR, break-even, and 5-year cash flows update live below.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleLoanVoice}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                listeningLoanVoice
                  ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                  : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
              }`}
            >
              {listeningLoanVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{listeningLoanVoice ? 'Listening...' : 'Speak Loan Terms'}</span>
            </button>

            <div className="text-xs font-mono tabular-nums text-slate-600 flex items-center flex-wrap gap-1">
              <span>Min DSCR:</span>
              <span
                className={`font-bold ${
                  dpr.minimumDscr >= 1.25 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {dpr.minimumDscr.toFixed(2)}x
              </span>
              <span>· Avg DSCR:</span>
              <span className="font-bold text-[#0F2A4A]">{dpr.averageDscr.toFixed(2)}x</span>
              <JargonTooltip termKey="DSCR" align="right" />
            </div>
          </div>
        </div>

        {loanVoiceNote && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
            {loanVoiceNote}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Controls: Sliders + Presets */}
          <div className="lg:col-span-7 space-y-4">
            {/* Loan Tenure Slider + Quick Year Selectors */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700" htmlFor="dpr-tenure">
                  Repayment Tenure (Years)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="dpr-tenure"
                    type="number"
                    min={1}
                    max={15}
                    value={profile.loanTenureYears}
                    onChange={(e) =>
                      onChangeProfile({
                        ...profile,
                        loanTenureYears: Math.min(15, Math.max(1, Number(e.target.value) || 5)),
                      })
                    }
                    className="w-16 h-8 px-2 text-right font-mono tabular-nums text-sm font-semibold bg-white border border-slate-200 rounded-md"
                  />
                  <span className="text-xs text-slate-500">yrs ({profile.loanTenureYears * 12} EMIs)</span>
                </div>
              </div>

              <input
                type="range"
                aria-label="Adjust Loan Tenure in Years"
                min={1}
                max={15}
                step={1}
                value={profile.loanTenureYears}
                onChange={(e) =>
                  onChangeProfile({ ...profile, loanTenureYears: Number(e.target.value) })
                }
                className="w-full accent-[#0F2A4A] cursor-pointer"
              />

              <div className="flex flex-wrap items-center gap-1.5">
                {TENURE_OPTIONS.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => onChangeProfile({ ...profile, loanTenureYears: yr })}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                      profile.loanTenureYears === yr
                        ? 'bg-[#0F2A4A] text-white font-semibold'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {yr} Yrs
                  </button>
                ))}
              </div>
            </div>

            {/* Bank Interest Rate Slider + Benchmark Rate Presets */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700" htmlFor="dpr-rate">
                  Bank Interest Rate (% p.a.)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="dpr-rate"
                    type="number"
                    step={0.25}
                    min={5}
                    max={18}
                    value={profile.interestRatePercent}
                    onChange={(e) =>
                      onChangeProfile({
                        ...profile,
                        interestRatePercent: Math.min(18, Math.max(5, Number(e.target.value) || 9.5)),
                      })
                    }
                    className="w-20 h-8 px-2 text-right font-mono tabular-nums text-sm font-semibold bg-white border border-slate-200 rounded-md"
                  />
                  <span className="text-xs text-slate-500">% p.a.</span>
                </div>
              </div>

              <input
                type="range"
                aria-label="Adjust Bank Interest Rate"
                min={5}
                max={18}
                step={0.25}
                value={profile.interestRatePercent}
                onChange={(e) =>
                  onChangeProfile({ ...profile, interestRatePercent: Number(e.target.value) })
                }
                className="w-full accent-[#0F2A4A] cursor-pointer"
              />

              <div className="flex flex-wrap items-center gap-1.5">
                {RATE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChangeProfile({ ...profile, interestRatePercent: preset.rate })
                    }
                    className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                      profile.interestRatePercent === preset.rate
                        ? 'bg-[#0F2A4A] text-white font-semibold'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Live Output Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-medium text-slate-500 flex items-center">
                  <span>Monthly Term EMI (Bank Rate)</span>
                  <JargonTooltip termKey="EMI" align="left" />
                </div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-[#0F2A4A]">
                  ₹{emiBreakdown.nominalEmiInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {profile.interestRatePercent}% · {profile.loanTenureYears * 12} months
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Effective EMI (Post {statePolicy.code} Subsidy)
                </div>
                <div className="mt-1 font-mono tabular-nums text-xl font-bold text-[#15803D]">
                  ₹{emiBreakdown.effectiveEmiInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#15803D] font-mono tabular-nums">
                  Saves ₹{emiBreakdown.monthlySubsidyReliefInr.toLocaleString('en-IN')}/mo (~{emiBreakdown.effectiveRatePct}%)
                </div>
              </div>
            </div>

            {/* Principal vs Total Interest Stacked Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Principal:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    ₹{stacking.netTermLoanLakhs.toFixed(2)}L ({emiBreakdown.principalSharePct}%)
                  </span>
                </span>
                <span className="text-slate-600">
                  Total Interest:{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#B45309]">
                    ₹{emiBreakdown.totalInterestLakhs.toFixed(2)}L ({emiBreakdown.interestSharePct}%)
                  </span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-amber-200 overflow-hidden flex">
                <div
                  className="bg-[#0F2A4A] h-full transition-all"
                  style={{ width: `${emiBreakdown.principalSharePct}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                Total Term Loan Outflow: ₹{emiBreakdown.totalPayableLakhs.toFixed(2)}L over {profile.loanTenureYears} yrs
              </div>
            </div>

            {/* Year-1 Debt Service vs Cash Flow Cushion */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
              <div>
                <div className="text-slate-500">Yr-1 Debt Service vs Cash Flow</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  ₹{emiBreakdown.y1DebtServiceLakhs.toFixed(2)}L due vs ₹{emiBreakdown.y1CashForDebtLakhs.toFixed(2)}L cash
                </div>
              </div>
              <div className="text-right">
                <div className="text-slate-500 inline-flex items-center justify-end">
                  <span>Payback</span>
                  <JargonTooltip termKey="PAYBACK" align="right" />
                </div>
                <div className="font-mono tabular-nums font-bold text-[#0F2A4A] mt-0.5">
                  {dpr.paybackPeriodYears} yrs
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Pre-Underwriting Appraisal Result */}
      {auditLoading && (
        <div className="no-print">
          <AiSkeletonCard
            rows={3}
            label={`Running credit underwriting audit against RBI & ${statePolicy.name} norms...`}
          />
        </div>
      )}

      {auditError && (
        <div className="no-print p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {auditError}
        </div>
      )}

      {!auditLoading && auditResult && (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{ui.runAuditBtn}</span>
                <AnalysisModeBadge
                  mode={auditResult.analysisMode}
                  source={auditResult.source}
                  language={language}
                />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                {auditResult.verdict}
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs text-slate-500">Appraisal Score</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#0F2A4A]">
                  {auditResult.bankabilityScore}/100
                </div>
              </div>
              <button
                type="button"
                onClick={toggleSpeakAudit}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                {speakingAudit ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                )}
                <span>{speakingAudit ? ui.stopAudio : ui.listen}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs font-semibold text-[#15803D] mb-2">Credit Strengths</div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                {auditResult.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#B45309] mb-2">Underwriting Risk Flags</div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                {auditResult.riskFlags.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#0F2A4A] mb-2">
                Pre-Submission Remediation
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                {auditResult.remediationPlan.map((p, i) => (
                  <li key={i}>• {p}</li>
                ))}
              </ul>
              <div className="mt-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Recommended Route: </span>
                {auditResult.recommendedSchemePath}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bankable DPR Document Container (Styled for Screen + A4 Print) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        {/* DPR Header */}
        <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-500">
              {ui.step3Heading}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
              {profile.enterpriseName || 'Proposed MSME Unit'}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Promoter: {profile.promoterName || 'Applicant'} · Structure: {profile.ownership || 'Proprietorship'} · {profile.district}, {statePolicy.name} ({profile.zone}) ·{' '}
              {profile.tier} {profile.sector} · Category: {profile.category}
            </p>
            <p className="text-[11px] font-semibold text-[#B45309] mt-0.5">
              {stacking.indicativeNotice}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600 sm:text-right">
            <div>Udyam: {profile.existingUdyamNumber || 'Pending Registration'}</div>
            <div>GSTIN: {profile.existingGstin || 'To Be Applied / Exempt'}</div>
          </div>
        </div>

        {/* Key Banking Ratios Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500 flex items-center">
              <span>{ui.avgDscrLabel}</span>
              <JargonTooltip termKey="DSCR" align="left" />
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-[#0F2A4A]">
              {dpr.averageDscr.toFixed(2)}x
            </div>
            <div className="text-[11px] text-slate-500">Benchmark ≥ 1.25x</div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500 flex items-center">
              <span>Minimum DSCR</span>
              <JargonTooltip termKey="MIN_DSCR" />
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
              {dpr.minimumDscr.toFixed(2)}x
            </div>
            <div className="text-[11px] text-slate-500">Year-1 cushion</div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500 flex items-center">
              <span>{ui.bepLabel}</span>
              <JargonTooltip termKey="BEP" />
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
              {dpr.breakEvenPercent}%
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums">
              ₹{dpr.breakEvenSalesLakhs.toFixed(1)}L Sales
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500 flex items-center">
              <span>Debt-Equity Ratio</span>
              <JargonTooltip termKey="DEBT_EQUITY" align="right" />
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
              {dpr.debtEquityRatio.toFixed(2)}:1
            </div>
            <div className="text-[11px] text-slate-500">Norm ≤ 3.00:1</div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500 flex items-center">
              <span>Payback Period</span>
              <JargonTooltip termKey="PAYBACK" align="right" />
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
              {dpr.paybackPeriodYears} yrs
            </div>
            <div className="text-[11px] text-slate-500">Post-tax cash flow</div>
          </div>
        </div>

        {/* Project Cost & Means of Finance + Nayak Committee Working Capital */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print-break-inside-avoid">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              1. Project Cost &amp; Means of Finance (₹ Lakhs)
            </h3>
            <table className="w-full text-xs border-collapse border border-slate-200">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-2 text-slate-600">Fixed Capital Expenditure (P&amp;M / Shed)</td>
                  <td className="p-2 text-right font-mono tabular-nums font-semibold">
                    ₹{profile.fixedCapexLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">Working Capital Requirement</td>
                  <td className="p-2 text-right font-mono tabular-nums font-semibold">
                    ₹{profile.workingCapitalLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="p-2 text-slate-900">Total Project Outlay</td>
                  <td className="p-2 text-right font-mono tabular-nums">
                    ₹{stacking.totalProjectCostLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">
                    Promoter Own Contribution ({stacking.promoterContributionPercent}%)
                  </td>
                  <td className="p-2 text-right font-mono tabular-nums">
                    ₹{stacking.ownEquityLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">
                    Eligible Capital Subsidy ({stacking.capitalSubsidySchemeName})
                  </td>
                  <td className="p-2 text-right font-mono tabular-nums text-[#15803D] font-semibold">
                    ₹{stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">
                    Net Bank Term Loan + WC Cash Credit (TL ₹{stacking.netTermLoanLakhs.toFixed(2)}L + WC ₹{stacking.workingCapitalLoanLakhs.toFixed(2)}L)
                  </td>
                  <td className="p-2 text-right font-mono tabular-nums font-semibold text-[#0F2A4A]">
                    ₹{stacking.totalBankExposureLakhs.toFixed(2)}L
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="mt-1.5 text-[11px] font-mono text-slate-500">
              {stacking.capitalSubsidyFormula} · {stacking.promoterContributionFormula}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              2. Nayak Committee Working Capital Assessment
            </h3>
            <table className="w-full text-xs border-collapse border border-slate-200">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-2 text-slate-600">Projected Year-1 Gross Turnover</td>
                  <td className="p-2 text-right font-mono tabular-nums font-semibold">
                    ₹{profile.projectedYear1SalesLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">Gross Working Capital (25% of Turnover)</td>
                  <td className="p-2 text-right font-mono tabular-nums font-semibold">
                    ₹{dpr.nayakTotalWcLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">Minimum Bank CC/OD Finance (20% of Sales)</td>
                  <td className="p-2 text-right font-mono tabular-nums font-semibold text-[#0F2A4A]">
                    ₹{dpr.nayakBankLimitLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">Borrower Margin (5% of Sales)</td>
                  <td className="p-2 text-right font-mono tabular-nums">
                    ₹{dpr.nayakPromoterMarginLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">5-Yr State Interest / SGST / Power Cushion</td>
                  <td className="p-2 text-right font-mono tabular-nums text-[#15803D] font-semibold">
                    ₹{stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L
                  </td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-600">
                    <span className="inline-flex items-center">
                      <span>Security Norm Applied</span>
                      <JargonTooltip termKey="CGTMSE" align="left" />
                    </span>
                  </td>
                  <td className="p-2 text-right font-semibold text-slate-900">
                    CGTMSE ({stacking.cgtmseCoveragePercent}%) / RBI ₹10L Waiver
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Recharts 5-Year Cash Flow & DSCR Sustainability Charts */}
        <DprCashFlowCharts dpr={dpr} />

        {/* Animated 5-Year Loan Amortization Lifecycle (Principal vs Interest) */}
        <LoanAmortizationTimeline
          dpr={dpr}
          netTermLoanLakhs={stacking.netTermLoanLakhs}
          loanTenureYears={profile.loanTenureYears}
          interestRatePercent={profile.interestRatePercent}
        />

        {/* 5-Year Projected P&L, Depreciation, Loan Amortization & DSCR */}
        <div className="print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            3. 5-Year Projected P&amp;L, Depreciation, Loan Amortization &amp; DSCR (₹ Lakhs)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="p-2 text-left">Metric</th>
                  {dpr.years.map((y) => (
                    <th key={y.year} className="p-2 text-right font-mono">
                      {ui.colYear} {y.year}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                <tr>
                  <td className="p-2 font-sans text-slate-700 font-medium">{ui.colRevenue}</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right font-semibold text-slate-900">
                      {y.revenueLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">Raw Material / Direct Cost</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-600">
                      {y.cogsLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">Operating Expenses (Power/Staff/Admin)</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-600">
                      {y.operatingExpensesLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/60">
                  <td className="p-2 font-sans text-slate-900 font-semibold">
                    <span className="inline-flex items-center">
                      <span>{ui.colEbitda}</span>
                      <JargonTooltip termKey="EBITDA" align="left" />
                    </span>
                  </td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right font-semibold text-slate-900">
                      {y.ebitdaLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">Depreciation (WDV 13%)</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-600">
                      {y.depreciationLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">{ui.colInterest}</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-600">
                      {(y.interestOnTermLoanLakhs + y.interestOnWcLakhs).toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">Estimated Income Tax</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-600">
                      {y.taxLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="p-2 font-sans text-slate-900">
                    <span className="inline-flex items-center">
                      <span>{ui.colPat}</span>
                      <JargonTooltip termKey="PAT" align="left" />
                    </span>
                  </td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-[#15803D]">
                      {y.patLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">Term Loan Principal Repaid</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-700">
                      {y.principalRepaymentLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-sans text-slate-600">Closing Term Loan Balance</td>
                  {dpr.years.map((y) => (
                    <td key={y.year} className="p-2 text-right text-slate-600">
                      {y.closingTermLoanLakhs.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#0F2A4A]/5 font-bold">
                  <td className="p-2 font-sans text-[#0F2A4A]">
                    <span className="inline-flex items-center">
                      <span>{ui.colDscr}</span>
                      <JargonTooltip termKey="DSCR" align="left" />
                    </span>
                  </td>
                  {dpr.years.map((y) => (
                    <td
                      key={y.year}
                      className={`p-2 text-right ${
                        y.dscr >= 1.25 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {y.dscr.toFixed(2)}x
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <StepFooterBar
        prevLabel={`${ui.back}: ${ui.stackerTab}`}
        onPrev={onBackToStacker}
        nextLabel={`${ui.next}: ${ui.complianceTab}`}
        nextHint={ui.complianceHint}
        onNext={onGoToCompliance}
      />
    </div>
  );
};
