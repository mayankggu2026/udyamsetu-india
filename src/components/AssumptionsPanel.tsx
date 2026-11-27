import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, RotateCcw, Sliders } from 'lucide-react';
import {
  DEFAULT_SCHEME_RULES,
  INDICATIVE_VERIFY_NOTICE,
  SchemeRuleParameters,
} from '../data/schemeRules';
import { EnterpriseProfile, StackingResult, StatePolicyRecord } from '../types/msme';

interface AssumptionsPanelProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  schemeRules: SchemeRuleParameters;
  onChangeSchemeRules: (next: SchemeRuleParameters) => void;
  onResetSchemeRules: () => void;
}

export const AssumptionsPanel: React.FC<AssumptionsPanelProps> = ({
  profile,
  statePolicy,
  stacking,
  schemeRules,
  onChangeSchemeRules,
  onResetSchemeRules,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'assumptions' | 'parameters'>('assumptions');

  const isCustomRules =
    JSON.stringify(schemeRules) !== JSON.stringify(DEFAULT_SCHEME_RULES);

  const updateGroup = <K extends keyof SchemeRuleParameters>(
    group: K,
    field: keyof SchemeRuleParameters[K],
    val: number
  ) => {
    const safeVal = Number.isFinite(val) ? Math.max(0, val) : 0;
    onChangeSchemeRules({
      ...schemeRules,
      [group]: {
        ...schemeRules[group],
        [field]: safeVal,
      },
    });
  };

  return (
    <section
      aria-label="Assumptions Used and Configurable Scheme Parameters"
      className="no-print bg-[#F8F7F4] border-b border-stone-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="flex items-center gap-2 text-left text-xs text-slate-700 hover:text-[#0F2A4A] cursor-pointer min-h-[34px]"
          >
            <Info className="w-3.5 h-3.5 text-[#0F2A4A] shrink-0" aria-hidden="true" />
            <span className="font-bold text-[#0F2A4A]">Assumptions Used</span>
            <span className="hidden md:inline font-mono tabular-nums text-slate-600">
              · Capex ₹{profile.fixedCapexLakhs}L · WC ₹{profile.workingCapitalLakhs}L · Sales ₹
              {profile.projectedYear1SalesLakhs}L · Equity {stacking.promoterContributionPercent}% (₹
              {stacking.ownEquityLakhs.toFixed(2)}L) · Net Loan ₹
              {stacking.totalBankExposureLakhs.toFixed(2)}L
            </span>
            <span className="text-[11px] font-medium text-[#B45309] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
              {INDICATIVE_VERIFY_NOTICE}
            </span>
            {isCustomRules && (
              <span className="text-[11px] font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Custom Parameters Active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-[32px] px-2.5 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{expanded ? 'Hide Assumptions' : 'View Sources & Edit Rules'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {expanded && (
          <div className="mt-3 mb-2 bg-white border border-stone-200 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-200">
              <div className="inline-flex items-center p-1 bg-[#F8F7F4] border border-stone-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTab('assumptions')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    tab === 'assumptions'
                      ? 'bg-white text-[#0F2A4A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Assumptions Used ({stacking.assumptions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('parameters')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    tab === 'parameters'
                      ? 'bg-white text-[#0F2A4A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Configurable Scheme Parameters
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>
                  Single Source of Truth · Active for {statePolicy.name} across all 6 steps, PDFs &amp; Advisor
                </span>
                {isCustomRules && (
                  <button
                    type="button"
                    onClick={onResetSchemeRules}
                    className="px-2.5 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Reset Defaults
                  </button>
                )}
              </div>
            </div>

            {tab === 'assumptions' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-slate-500 font-semibold">
                      <th className="py-2 pr-3">Parameter / Metric</th>
                      <th className="py-2 px-3">Active Value</th>
                      <th className="py-2 px-3">Source</th>
                      <th className="py-2 pl-3">Formula &amp; Basis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {stacking.assumptions.map((item) => (
                      <tr key={item.id} className="hover:bg-stone-50/70">
                        <td className="py-2 pr-3 font-medium text-slate-900">{item.label}</td>
                        <td className="py-2 px-3 font-mono tabular-nums font-semibold text-[#0F2A4A]">
                          {item.value}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span className="font-semibold text-slate-700">{item.source}</span>
                          {item.indicative && (
                            <span className="block text-[10px] text-[#B45309]">
                              {INDICATIVE_VERIFY_NOTICE}
                            </span>
                          )}
                        </td>
                        <td className="py-2 pl-3 text-slate-600">{item.formula || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {/* 1. PMEGP Subsidy % */}
                <div className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 space-y-2.5">
                  <div className="font-bold text-[#0F2A4A]">PMEGP Subsidy % &amp; Project Caps</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-600">General Urban (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={schemeRules.pmegp.generalUrbanPct}
                        onChange={(e) => updateGroup('pmegp', 'generalUrbanPct', Number(e.target.value))}
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">General Rural (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={schemeRules.pmegp.generalRuralPct}
                        onChange={(e) => updateGroup('pmegp', 'generalRuralPct', Number(e.target.value))}
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Special Urban (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={schemeRules.pmegp.specialUrbanPct}
                        onChange={(e) => updateGroup('pmegp', 'specialUrbanPct', Number(e.target.value))}
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Special Rural (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={schemeRules.pmegp.specialRuralPct}
                        onChange={(e) => updateGroup('pmegp', 'specialRuralPct', Number(e.target.value))}
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Mfg Cap (₹L)</span>
                      <input
                        type="number"
                        min={5}
                        max={500}
                        value={schemeRules.pmegp.manufacturingMaxProjectLakhs}
                        onChange={(e) =>
                          updateGroup('pmegp', 'manufacturingMaxProjectLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Services Cap (₹L)</span>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={schemeRules.pmegp.servicesMaxProjectLakhs}
                        onChange={(e) =>
                          updateGroup('pmegp', 'servicesMaxProjectLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                  </div>
                </div>

                {/* 2. Promoter Contribution % */}
                <div className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 space-y-2.5">
                  <div className="font-bold text-[#0F2A4A]">Promoter Contribution %</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-600">PMEGP Special (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={schemeRules.promoterContribution.pmegpSpecialPct}
                        onChange={(e) =>
                          updateGroup('promoterContribution', 'pmegpSpecialPct', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">PMEGP General (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={schemeRules.promoterContribution.pmegpGeneralPct}
                        onChange={(e) =>
                          updateGroup('promoterContribution', 'pmegpGeneralPct', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Standard Special (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={schemeRules.promoterContribution.standardSpecialPct}
                        onChange={(e) =>
                          updateGroup('promoterContribution', 'standardSpecialPct', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Standard General (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={schemeRules.promoterContribution.standardGeneralPct}
                        onChange={(e) =>
                          updateGroup('promoterContribution', 'standardGeneralPct', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    PMEGP statutory norm: 5% Special / 10% General. {INDICATIVE_VERIFY_NOTICE}.
                  </p>
                </div>

                {/* 3. CGTMSE Cover % */}
                <div className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 space-y-2.5">
                  <div className="font-bold text-[#0F2A4A]">CGTMSE Guarantee Cover %</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-600">Micro ≤₹5L (%)</span>
                      <input
                        type="number"
                        min={50}
                        max={95}
                        value={schemeRules.cgtmse.microUpTo5LPct}
                        onChange={(e) => updateGroup('cgtmse', 'microUpTo5LPct', Number(e.target.value))}
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Special ≤₹500L (%)</span>
                      <input
                        type="number"
                        min={50}
                        max={95}
                        value={schemeRules.cgtmse.specialCategoryUpTo500LPct}
                        onChange={(e) =>
                          updateGroup('cgtmse', 'specialCategoryUpTo500LPct', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">General &gt;₹5L (%)</span>
                      <input
                        type="number"
                        min={50}
                        max={95}
                        value={schemeRules.cgtmse.generalAbove5LTo500LPct}
                        onChange={(e) =>
                          updateGroup('cgtmse', 'generalAbove5LTo500LPct', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Max Loan Cap (₹L)</span>
                      <input
                        type="number"
                        min={50}
                        max={1000}
                        value={schemeRules.cgtmse.maxEligibleLoanLakhs}
                        onChange={(e) =>
                          updateGroup('cgtmse', 'maxEligibleLoanLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                  </div>
                </div>

                {/* 4. GST Thresholds */}
                <div className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 space-y-2.5">
                  <div className="font-bold text-[#0F2A4A]">GST Registration Thresholds (₹ Lakhs)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-600">Standard Goods (₹L)</span>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={schemeRules.gstThresholds.standardGoodsLakhs}
                        onChange={(e) =>
                          updateGroup('gstThresholds', 'standardGoodsLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Standard Services (₹L)</span>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={schemeRules.gstThresholds.standardServicesLakhs}
                        onChange={(e) =>
                          updateGroup('gstThresholds', 'standardServicesLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Special State Goods (₹L)</span>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={schemeRules.gstThresholds.specialStateGoodsLakhs}
                        onChange={(e) =>
                          updateGroup('gstThresholds', 'specialStateGoodsLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Special State Services (₹L)</span>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={schemeRules.gstThresholds.specialStateServicesLakhs}
                        onChange={(e) =>
                          updateGroup('gstThresholds', 'specialStateServicesLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                  </div>
                </div>

                {/* 5. MSME Classification Limits */}
                <div className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 space-y-2.5 md:col-span-2">
                  <div className="font-bold text-[#0F2A4A]">
                    MSME Classification Limits (₹ Lakhs — Investment in P&amp;M / Annual Turnover)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-600">Micro Inv. Limit (₹L)</span>
                      <input
                        type="number"
                        min={10}
                        value={schemeRules.msmeClassification.microMaxInvestmentLakhs}
                        onChange={(e) =>
                          updateGroup('msmeClassification', 'microMaxInvestmentLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Micro Turnover (₹L)</span>
                      <input
                        type="number"
                        min={50}
                        value={schemeRules.msmeClassification.microMaxTurnoverLakhs}
                        onChange={(e) =>
                          updateGroup('msmeClassification', 'microMaxTurnoverLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Small Inv. Limit (₹L)</span>
                      <input
                        type="number"
                        min={100}
                        value={schemeRules.msmeClassification.smallMaxInvestmentLakhs}
                        onChange={(e) =>
                          updateGroup('msmeClassification', 'smallMaxInvestmentLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Small Turnover (₹L)</span>
                      <input
                        type="number"
                        min={500}
                        value={schemeRules.msmeClassification.smallMaxTurnoverLakhs}
                        onChange={(e) =>
                          updateGroup('msmeClassification', 'smallMaxTurnoverLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Medium Inv. Limit (₹L)</span>
                      <input
                        type="number"
                        min={500}
                        value={schemeRules.msmeClassification.mediumMaxInvestmentLakhs}
                        onChange={(e) =>
                          updateGroup('msmeClassification', 'mediumMaxInvestmentLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600">Medium Turnover (₹L)</span>
                      <input
                        type="number"
                        min={2000}
                        value={schemeRules.msmeClassification.mediumMaxTurnoverLakhs}
                        onChange={(e) =>
                          updateGroup('msmeClassification', 'mediumMaxTurnoverLakhs', Number(e.target.value))
                        }
                        className="w-full h-8 px-2 font-mono bg-white border border-stone-300 rounded-md"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
