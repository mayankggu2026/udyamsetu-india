import {
  AssumptionItem,
  DprFinancialSummary,
  DprYearProjection,
  EnterpriseProfile,
  StackedSchemeBreakdown,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import {
  classifyMsmeTier,
  DEFAULT_SCHEME_RULES,
  getCgtmseRule,
  getGstThresholdForState,
  getPmegpRule,
  getPromoterContributionRule,
  INDICATIVE_VERIFY_NOTICE,
  normalizeOwnership,
  SchemeRuleParameters,
} from '../data/schemeRules';

export function isSpecialCategory(cat: EnterpriseProfile['category']): boolean {
  return cat !== 'General';
}

export function isSpecialZone(zone: EnterpriseProfile['zone']): boolean {
  return (
    zone === 'Rural' ||
    zone === 'Aspirational District' ||
    zone === 'Backward Block' ||
    zone === 'North-East / Hill Region'
  );
}

export function calculatePolicyStack(
  profile: EnterpriseProfile,
  state: StatePolicyRecord,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES
): StackingResult {
  const totalProjectCostLakhs = Number(
    (profile.fixedCapexLakhs + profile.workingCapitalLakhs).toFixed(2)
  );
  const specialCat = isSpecialCategory(profile.category);
  const specialZone = isSpecialZone(profile.zone);
  const isNerOrJk = state.region === 'North-East' || state.code === 'JK' || state.code === 'LA';
  const breakdown: StackedSchemeBreakdown[] = [];
  const conflictNotices: string[] = [];

  // 1. Evaluate Eligible Central Capital Grant (PMEGP vs PMFME vs UNNATI/NCSS) from configurable rules
  let centralCapitalSubsidyLakhs = 0;
  let centralSchemeName = '';
  let centralFormula = 'No Central capital subsidy applicable for current tier/sector';
  let centralIsPmegp = false;

  const pmegpRule = getPmegpRule(profile.category, profile.zone, profile.sector, rules);
  const pmegpBase = Math.min(totalProjectCostLakhs, pmegpRule.maxProjectLakhs);
  const pmegpAmt = Number((pmegpBase * (pmegpRule.ratePct / 100)).toFixed(2));

  if (isNerOrJk && profile.fixedCapexLakhs >= 25) {
    const ratePct = specialZone || specialCat ? 50 : 30;
    centralCapitalSubsidyLakhs = Number(
      Math.min((profile.fixedCapexLakhs * ratePct) / 100, state.cisMaxCapLakhs).toFixed(2)
    );
    centralSchemeName =
      state.code === 'JK' ? 'NCSS 2021 (J&K Central CIS)' : 'UNNATI 2024 (NER Central CIS)';
    centralFormula = `min(Fixed Capex ₹${profile.fixedCapexLakhs}L × ${ratePct}%, Cap ₹${state.cisMaxCapLakhs}L) = ₹${centralCapitalSubsidyLakhs.toFixed(2)}L`;
  } else if (
    profile.sector === 'Agri & Food Processing' &&
    profile.tier === 'Micro' &&
    profile.fixedCapexLakhs <= 35
  ) {
    const pmfmeAmt = Number(Math.min(profile.fixedCapexLakhs * 0.35, 10).toFixed(2));
    if (pmegpAmt >= pmfmeAmt) {
      centralCapitalSubsidyLakhs = pmegpAmt;
      centralSchemeName = 'PMEGP Margin Money Grant';
      centralIsPmegp = true;
      centralFormula = `${pmegpRule.formula} = ${pmegpRule.ratePct}% × ₹${pmegpBase.toFixed(2)}L = ₹${pmegpAmt.toFixed(2)}L`;
      conflictNotices.push(
        `Conflict Resolved: PMEGP (₹${pmegpAmt.toFixed(2)}L) selected over PMFME (₹${pmfmeAmt.toFixed(
          2
        )}L) as Central capital grants cannot be double-dipped on the same machinery.`
      );
      breakdown.push({
        id: 'pmfme-alt',
        source: 'Central',
        name: 'PMFME (35% Food Subsidy)',
        benefitCategory: 'Capital Grant',
        estimatedBenefitLakhs: pmfmeAmt,
        status: 'Replaced by Higher Option',
        reason: 'Non-stackable with PMEGP on identical Plant & Machinery',
      });
    } else {
      centralCapitalSubsidyLakhs = pmfmeAmt;
      centralSchemeName = 'PMFME (35% Food Subsidy)';
      centralFormula = `min(Fixed Capex ₹${profile.fixedCapexLakhs}L × 35%, ₹10L cap) = ₹${pmfmeAmt.toFixed(2)}L`;
    }
  } else if (
    profile.tier === 'Micro' &&
    profile.sector !== 'Trading / Retail' &&
    totalProjectCostLakhs <= rules.pmegp.manufacturingMaxProjectLakhs + 10
  ) {
    centralCapitalSubsidyLakhs = pmegpAmt;
    centralSchemeName = 'PMEGP Margin Money Grant';
    centralIsPmegp = true;
    centralFormula = `${pmegpRule.formula} = ${pmegpRule.ratePct}% × ₹${pmegpBase.toFixed(2)}L = ₹${pmegpAmt.toFixed(2)}L`;
  }

  // 2. Evaluate State Capital Investment Subsidy (CIS)
  const baseStateCisRate =
    specialCat || specialZone ? state.cisPercentSpecial : state.cisPercentGeneral;
  const womenScStBonus =
    profile.category === 'Women-Owned (>=51%)' ||
    profile.category === 'SC' ||
    profile.category === 'ST'
      ? Number((state.womenScStTopUpPercent * 0.5).toFixed(2))
      : 0;
  const stateCisRate = Number((baseStateCisRate + womenScStBonus).toFixed(2));

  let stateCapitalSubsidyLakhs = Number(
    Math.min((profile.fixedCapexLakhs * stateCisRate) / 100, state.cisMaxCapLakhs).toFixed(2)
  );
  const stateCisFormula = `min(Fixed Capex ₹${profile.fixedCapexLakhs}L × ${stateCisRate}%, State Cap ₹${state.cisMaxCapLakhs}L) = ₹${stateCapitalSubsidyLakhs.toFixed(2)}L`;

  // Stacking rule: Single capital grant only (no double-dipping on same machinery)
  let effectiveCapitalSubsidyLakhs = 0;
  let capitalSubsidySchemeName = 'None';
  let capitalSubsidyFormula = '₹0.00L (No eligible capital grant selected)';
  let pmegpSelectedAsPrimary = false;

  if (centralCapitalSubsidyLakhs > 0 && stateCapitalSubsidyLakhs > 0) {
    if (isNerOrJk) {
      effectiveCapitalSubsidyLakhs = centralCapitalSubsidyLakhs;
      capitalSubsidySchemeName = centralSchemeName;
      capitalSubsidyFormula = centralFormula;
      stateCapitalSubsidyLakhs = 0;
      breakdown.push({
        id: 'central-cis',
        source: 'Central',
        name: centralSchemeName,
        benefitCategory: 'Capital Grant',
        estimatedBenefitLakhs: centralCapitalSubsidyLakhs,
        status: 'Stacked',
        reason: `Primary Central/Regional CIS applied on Plant & Machinery (${INDICATIVE_VERIFY_NOTICE})`,
      });
    } else if (stateCapitalSubsidyLakhs > centralCapitalSubsidyLakhs) {
      effectiveCapitalSubsidyLakhs = stateCapitalSubsidyLakhs;
      capitalSubsidySchemeName = `${state.name} State CIS (${stateCisRate}%)`;
      capitalSubsidyFormula = stateCisFormula;
      conflictNotices.push(
        `Conflict Resolved: ${state.name} State CIS (₹${stateCapitalSubsidyLakhs.toFixed(
          2
        )}L) exceeds ${centralSchemeName} (₹${centralCapitalSubsidyLakhs.toFixed(
          2
        )}L). State CIS + State Revenue Incentives selected to avoid double-dipping on the same machine.`
      );
      breakdown.push({
        id: 'central-cis-skipped',
        source: 'Central',
        name: centralSchemeName,
        benefitCategory: 'Capital Grant',
        estimatedBenefitLakhs: centralCapitalSubsidyLakhs,
        status: 'Replaced by Higher Option',
        reason: `Replaced by higher ${state.name} State CIS to avoid double-dipping on same machinery`,
      });
      breakdown.push({
        id: 'state-cis',
        source: 'State',
        name: `${state.name} State Capital Investment Subsidy (${stateCisRate}%)`,
        benefitCategory: 'Capital Grant',
        estimatedBenefitLakhs: stateCapitalSubsidyLakhs,
        status: 'Stacked',
        reason: `Higher CIS under ${state.policyName} (${INDICATIVE_VERIFY_NOTICE})`,
      });
    } else {
      effectiveCapitalSubsidyLakhs = centralCapitalSubsidyLakhs;
      capitalSubsidySchemeName = centralSchemeName;
      capitalSubsidyFormula = centralFormula;
      pmegpSelectedAsPrimary = centralIsPmegp;
      conflictNotices.push(
        `Stacking Rule Applied: ${centralSchemeName} (₹${centralCapitalSubsidyLakhs.toFixed(
          2
        )}L) is paired with ${state.name} Revenue Subsidies (Interest, SGST, Stamp Duty, Power), while State Capital CIS is excluded to comply with single-capital-grant rules.`
      );
      breakdown.push({
        id: 'central-cis',
        source: 'Central',
        name: centralSchemeName,
        benefitCategory: 'Capital Grant',
        estimatedBenefitLakhs: centralCapitalSubsidyLakhs,
        status: 'Stacked',
        reason: `Back-ended Central Capital Margin Money Grant (${INDICATIVE_VERIFY_NOTICE})`,
      });
      breakdown.push({
        id: 'state-cis-skipped',
        source: 'State',
        name: `${state.name} State CIS`,
        benefitCategory: 'Capital Grant',
        estimatedBenefitLakhs: stateCapitalSubsidyLakhs,
        status: 'Replaced by Higher Option',
        reason: 'Excluded alongside Central Capital Grant; State revenue incentives remain fully stackable',
      });
    }
  } else if (centralCapitalSubsidyLakhs > 0) {
    effectiveCapitalSubsidyLakhs = centralCapitalSubsidyLakhs;
    capitalSubsidySchemeName = centralSchemeName;
    capitalSubsidyFormula = centralFormula;
    pmegpSelectedAsPrimary = centralIsPmegp;
    breakdown.push({
      id: 'central-cis',
      source: 'Central',
      name: centralSchemeName,
      benefitCategory: 'Capital Grant',
      estimatedBenefitLakhs: centralCapitalSubsidyLakhs,
      status: 'Stacked',
      reason: `Central Capital Margin Money Grant (${INDICATIVE_VERIFY_NOTICE})`,
    });
  } else if (stateCapitalSubsidyLakhs > 0) {
    effectiveCapitalSubsidyLakhs = stateCapitalSubsidyLakhs;
    capitalSubsidySchemeName = `${state.name} State CIS (${stateCisRate}%)`;
    capitalSubsidyFormula = stateCisFormula;
    breakdown.push({
      id: 'state-cis',
      source: 'State',
      name: `${state.name} Capital Investment Subsidy (${stateCisRate}%)`,
      benefitCategory: 'Capital Grant',
      estimatedBenefitLakhs: stateCapitalSubsidyLakhs,
      status: 'Stacked',
      reason: `${state.policyName} Capital Grant (${INDICATIVE_VERIFY_NOTICE})`,
    });
  }

  // 3. Reconciled Promoter Equity, Gross Bank Sanction, Net Term Loan & WC Loan
  // Accounting identity: ownEquityLakhs + effectiveCapitalSubsidyLakhs + netTermLoanLakhs + workingCapitalLoanLakhs === totalProjectCostLakhs
  const promoterRule = getPromoterContributionRule(
    profile.category,
    pmegpSelectedAsPrimary,
    rules,
    profile.promoterContributionPctOverride
  );
  const promoterContributionPercent = promoterRule.pct;
  const ownEquityLakhs = Number(
    ((totalProjectCostLakhs * promoterContributionPercent) / 100).toFixed(2)
  );
  const grossBankLoanLakhs = Number(
    Math.max(0, totalProjectCostLakhs - ownEquityLakhs).toFixed(2)
  );
  const wcPromoterMarginLakhs = Number(
    ((profile.workingCapitalLakhs * promoterContributionPercent) / 100).toFixed(2)
  );
  const workingCapitalLoanLakhs = Number(
    Math.max(0, profile.workingCapitalLakhs - wcPromoterMarginLakhs).toFixed(2)
  );
  // Net Term Loan post back-ended subsidy adjustment (reconciles Total Outlay exactly)
  const netTermLoanLakhs = Number(
    Math.max(
      0,
      totalProjectCostLakhs - ownEquityLakhs - effectiveCapitalSubsidyLakhs - workingCapitalLoanLakhs
    ).toFixed(2)
  );
  const totalBankExposureLakhs = Number((netTermLoanLakhs + workingCapitalLoanLakhs).toFixed(2));
  const promoterContributionFormula = `₹${totalProjectCostLakhs.toFixed(2)}L × ${promoterContributionPercent}% = ₹${ownEquityLakhs.toFixed(2)}L (${promoterRule.sourceLabel})`;

  // 4. Stackable 5-Year State Revenue Subsidies (Interest + SGST + Stamp Duty + Power)
  const yearsForInterest = Math.min(5, state.interestSubsidyYears);
  const avgTermLoanBalance = Math.max(netTermLoanLakhs, grossBankLoanLakhs - workingCapitalLoanLakhs) * 0.6;
  const annualInterestSub = Math.min(
    (avgTermLoanBalance * state.interestSubsidyPercent) / 100,
    state.interestCapLakhsPerYear
  );
  const fiveYearInterestSavingsLakhs = Number((annualInterestSub * yearsForInterest).toFixed(2));

  breakdown.push({
    id: 'state-interest',
    source: 'State',
    name: `${state.name} Interest Subsidy (${state.interestSubsidyPercent}% p.a.)`,
    benefitCategory: '5-Yr Interest Savings',
    estimatedBenefitLakhs: fiveYearInterestSavingsLakhs,
    status: 'Stacked',
    reason: `Stackable for ${yearsForInterest} yrs (cap ₹${state.interestCapLakhsPerYear}L/yr · ${INDICATIVE_VERIFY_NOTICE})`,
  });

  // 5-Year Net SGST Reimbursement
  const isGoodsSector =
    profile.sector !== 'Services' && profile.sector !== 'IT & Electronics';
  const netSgstRate = isGoodsSector ? 0.025 : 0.015;
  const fiveYearTurnover = profile.projectedYear1SalesLakhs * 5.8;
  const rawFiveYearSgst = fiveYearTurnover * netSgstRate * (state.sgstReimbursementPercent / 100);
  const fiveYearSgstSavingsLakhs = Number(
    Math.min(rawFiveYearSgst, profile.fixedCapexLakhs * 0.85).toFixed(2)
  );

  breakdown.push({
    id: 'state-sgst',
    source: 'State',
    name: `${state.name} Net SGST Reimbursement (${state.sgstReimbursementPercent}%)`,
    benefitCategory: '5-Yr Tax Refund',
    estimatedBenefitLakhs: fiveYearSgstSavingsLakhs,
    status: 'Stacked',
    reason: `Capped up to 85% of Fixed Capex over ${state.sgstYears} yrs (${INDICATIVE_VERIFY_NOTICE})`,
  });

  // Stamp Duty & Registration Savings (6.5% stamp rate on ~35% land/shed/mortgage share of Capex)
  const stampDutyBase = profile.fixedCapexLakhs * 0.35 * 0.065;
  const stampDutySavingsLakhs = Number(
    (stampDutyBase * (state.stampDutyExemptionPercent / 100)).toFixed(2)
  );

  breakdown.push({
    id: 'state-stamp',
    source: 'State',
    name: `${state.name} Stamp Duty Waiver (${state.stampDutyExemptionPercent}%)`,
    benefitCategory: 'Upfront Fee Waiver',
    estimatedBenefitLakhs: stampDutySavingsLakhs,
    status: 'Stacked',
    reason: `Exemption on industrial land/shed deed & bank hypothecation (${INDICATIVE_VERIFY_NOTICE})`,
  });

  // 5-Year Power Tariff & Electricity Duty Savings
  const annualKwh = Math.max(12000, profile.fixedCapexLakhs * 1400);
  const fiveYearPowerSavingsLakhs = Number(
    (
      (annualKwh * state.powerSubsidyPerUnitInr * 5) / 100000 +
      profile.fixedCapexLakhs * 0.012 * Math.min(5, state.electricityDutyExemptionYears)
    ).toFixed(2)
  );

  breakdown.push({
    id: 'state-power',
    source: 'State',
    name: `${state.name} Power Subsidy (₹${state.powerSubsidyPerUnitInr.toFixed(2)}/unit + Duty Waiver)`,
    benefitCategory: '5-Yr Utility Savings',
    estimatedBenefitLakhs: fiveYearPowerSavingsLakhs,
    status: 'Stacked',
    reason: `${state.electricityDutyExemptionYears}-yr duty waiver + tariff rebate (${INDICATIVE_VERIFY_NOTICE})`,
  });

  // 5. CGTMSE Collateral-Free Guarantee (parameter-driven from rules.cgtmse)
  const cgtmseRule = getCgtmseRule(
    profile.tier,
    profile.category,
    profile.zone,
    isNerOrJk,
    totalBankExposureLakhs,
    rules
  );
  const cgtmseCoveragePercent = cgtmseRule.coverPct;
  const cgtmseAnnualFeeInr = cgtmseRule.eligible
    ? Math.round(totalBankExposureLakhs * 100000 * (cgtmseRule.agfPct / 100))
    : 0;

  if (cgtmseRule.eligible) {
    breakdown.push({
      id: 'cgtmse-cover',
      source: 'Central',
      name: `CGTMSE Collateral-Free Guarantee (${cgtmseCoveragePercent}% Cover)`,
      benefitCategory: 'Collateral Waiver',
      estimatedBenefitLakhs: 0,
      status: 'Advisory / Mandate',
      reason: `${cgtmseRule.reason} — Covers ₹${totalBankExposureLakhs.toFixed(2)}L net exposure (Est. AGF ₹${cgtmseAnnualFeeInr.toLocaleString('en-IN')}/yr · ${INDICATIVE_VERIFY_NOTICE})`,
    });
  }

  if (profile.tier !== 'Medium') {
    breakdown.push({
      id: 'gem-25',
      source: 'Central',
      name: 'GeM & Public Procurement Policy (25% MSE / 3% Women / 4% SC-ST)',
      benefitCategory: 'Govt Tender Quota',
      estimatedBenefitLakhs: 0,
      status: 'Advisory / Mandate',
      reason: 'Zero EMD + L1+15% Price Match Preference across Central Ministries & CPSEs',
    });
  }

  const totalFiveYearRevenueBenefitLakhs = Number(
    (
      fiveYearInterestSavingsLakhs +
      fiveYearSgstSavingsLakhs +
      stampDutySavingsLakhs +
      fiveYearPowerSavingsLakhs
    ).toFixed(2)
  );
  const totalCombinedBenefitLakhs = Number(
    (effectiveCapitalSubsidyLakhs + totalFiveYearRevenueBenefitLakhs).toFixed(2)
  );

  // 6. Single Canonical Monthly EMI calculation (used across Module 1, Module 2, DPR PDF & Advisor)
  const principalInr = Math.max(0, netTermLoanLakhs) * 100000;
  const totalMonths = Math.max(12, profile.loanTenureYears * 12);
  const nominalMonthlyRate = profile.interestRatePercent / 12 / 100;
  const nominalFactor = Math.pow(1 + nominalMonthlyRate, totalMonths);
  const nominalMonthlyEmiInr =
    principalInr <= 0
      ? 0
      : nominalMonthlyRate > 0 && nominalFactor > 1
      ? Math.round((principalInr * nominalMonthlyRate * nominalFactor) / (nominalFactor - 1))
      : Math.round(principalInr / totalMonths);

  const effectiveInterestRatePercent = Math.max(
    4,
    Number((profile.interestRatePercent - state.interestSubsidyPercent * 0.5).toFixed(2))
  );
  const effMonthlyRate = effectiveInterestRatePercent / 12 / 100;
  const effFactor = Math.pow(1 + effMonthlyRate, totalMonths);
  const effectiveMonthlyEmiInr =
    principalInr <= 0
      ? 0
      : effMonthlyRate > 0 && effFactor > 1
      ? Math.round((principalInr * effMonthlyRate * effFactor) / (effFactor - 1))
      : Math.round(principalInr / totalMonths);

  const monthlySubsidyReliefInr = Math.max(0, nominalMonthlyEmiInr - effectiveMonthlyEmiInr);
  const totalTermLoanPayableLakhs = Number(((nominalMonthlyEmiInr * totalMonths) / 100000).toFixed(2));
  const totalTermLoanInterestLakhs = Number(
    Math.max(0, totalTermLoanPayableLakhs - netTermLoanLakhs).toFixed(2)
  );

  // 7. Build Transparent "Assumptions Used" Audit Ledger
  const gstInfo = getGstThresholdForState(state.code, rules);
  const tierCheck = classifyMsmeTier(profile.fixedCapexLakhs, profile.projectedYear1SalesLakhs, rules);
  const canonicalOwnership = normalizeOwnership(profile.ownership, profile.category, profile.fixedCapexLakhs);

  const assumptions: AssumptionItem[] = [
    {
      id: 'profile-capex',
      label: 'Fixed Capex (Plant, Machinery & Shed)',
      value: `₹${profile.fixedCapexLakhs.toFixed(2)}L`,
      source: 'Profile',
      formula: 'Central Enterprise Profile input',
    },
    {
      id: 'profile-wc',
      label: 'Working Capital Requirement',
      value: `₹${profile.workingCapitalLakhs.toFixed(2)}L`,
      source: 'Profile',
      formula: 'Central Enterprise Profile input',
    },
    {
      id: 'total-outlay',
      label: 'Total Project Cost',
      value: `₹${totalProjectCostLakhs.toFixed(2)}L`,
      source: 'Calculated Formula',
      formula: `Capex ₹${profile.fixedCapexLakhs.toFixed(2)}L + WC ₹${profile.workingCapitalLakhs.toFixed(2)}L`,
    },
    {
      id: 'profile-sales',
      label: 'Projected Year-1 Sales',
      value: `₹${profile.projectedYear1SalesLakhs.toFixed(2)}L/yr`,
      source: 'Profile',
      formula: 'Central Enterprise Profile input (14% annual growth in 5-Yr DPR)',
    },
    {
      id: 'profile-ownership',
      label: 'Firm Structure & MSME Classification',
      value: `${canonicalOwnership} · ${profile.tier} (Rule check: ${tierCheck.tier})`,
      source: 'Scheme Parameter',
      formula: tierCheck.formula,
      indicative: true,
    },
    {
      id: 'promoter-equity',
      label: `Promoter Contribution (${promoterContributionPercent}%)`,
      value: `₹${ownEquityLakhs.toFixed(2)}L`,
      source: 'Scheme Parameter',
      formula: promoterContributionFormula,
      indicative: true,
    },
    {
      id: 'capital-subsidy',
      label: `Capital Subsidy (${capitalSubsidySchemeName})`,
      value: `₹${effectiveCapitalSubsidyLakhs.toFixed(2)}L`,
      source: pmegpSelectedAsPrimary || capitalSubsidySchemeName.includes('PMFME') || capitalSubsidySchemeName.includes('UNNATI') || capitalSubsidySchemeName.includes('NCSS') ? 'Scheme Parameter' : 'State Policy',
      formula: capitalSubsidyFormula,
      indicative: true,
    },
    {
      id: 'bank-loan',
      label: 'Gross Sanction / Post-Subsidy Net Bank Exposure',
      value: `Gross ₹${grossBankLoanLakhs.toFixed(2)}L · Net ₹${totalBankExposureLakhs.toFixed(2)}L (TL ₹${netTermLoanLakhs.toFixed(2)}L + WC ₹${workingCapitalLoanLakhs.toFixed(2)}L)`,
      source: 'Calculated Formula',
      formula: `Equity ₹${ownEquityLakhs.toFixed(2)}L + Capital Subsidy ₹${effectiveCapitalSubsidyLakhs.toFixed(2)}L + Net TL ₹${netTermLoanLakhs.toFixed(2)}L + WC Loan ₹${workingCapitalLoanLakhs.toFixed(2)}L = ₹${totalProjectCostLakhs.toFixed(2)}L`,
      indicative: true,
    },
    {
      id: 'cgtmse',
      label: 'CGTMSE Guarantee Cover & Annual Fee (AGF)',
      value: cgtmseRule.eligible
        ? `${cgtmseCoveragePercent}% cover · Est. AGF ₹${cgtmseAnnualFeeInr.toLocaleString('en-IN')}/yr`
        : 'Outside CGTMSE scope',
      source: 'Scheme Parameter',
      formula: cgtmseRule.formula,
      indicative: true,
    },
    {
      id: 'emi',
      label: `Monthly Term Loan EMI (${profile.loanTenureYears} yrs @ ${profile.interestRatePercent}%)`,
      value: `Bank ₹${nominalMonthlyEmiInr.toLocaleString('en-IN')}/mo · Post-${state.code} Subsidy ₹${effectiveMonthlyEmiInr.toLocaleString('en-IN')}/mo`,
      source: 'Calculated Formula',
      formula: `Reducing-balance EMI on Net TL ₹${netTermLoanLakhs.toFixed(2)}L; effective rate = max(4%, ${profile.interestRatePercent}% - 0.5×${state.interestSubsidyPercent}%) = ${effectiveInterestRatePercent}%`,
      indicative: true,
    },
    {
      id: 'gst-threshold',
      label: `GST Registration Threshold (${state.name})`,
      value: `₹${gstInfo.goodsLakhs}L Goods / ₹${gstInfo.servicesLakhs}L Services`,
      source: 'Scheme Parameter',
      formula: `${gstInfo.ruleLabel}; Day-1 mandatory for inter-state sales or e-commerce`,
      indicative: true,
    },
  ];

  return {
    totalProjectCostLakhs,
    centralCapitalSubsidyLakhs,
    stateCapitalSubsidyLakhs,
    effectiveCapitalSubsidyLakhs,
    capitalSubsidySchemeName,
    capitalSubsidyFormula,
    fiveYearInterestSavingsLakhs,
    fiveYearSgstSavingsLakhs,
    stampDutySavingsLakhs,
    fiveYearPowerSavingsLakhs,
    totalFiveYearRevenueBenefitLakhs,
    totalCombinedBenefitLakhs,
    ownEquityLakhs,
    promoterContributionPercent,
    promoterContributionFormula,
    grossBankLoanLakhs,
    netTermLoanLakhs,
    workingCapitalLoanLakhs,
    totalBankExposureLakhs,
    cgtmseAnnualFeeInr,
    cgtmseCoveragePercent,
    cgtmseReason: cgtmseRule.reason,
    cgtmseFormula: cgtmseRule.formula,
    nominalMonthlyEmiInr,
    effectiveMonthlyEmiInr,
    effectiveInterestRatePercent,
    monthlySubsidyReliefInr,
    totalTermLoanInterestLakhs,
    totalTermLoanPayableLakhs,
    estimatedMonthlyEmiInr: effectiveMonthlyEmiInr,
    indicativeNotice: INDICATIVE_VERIFY_NOTICE,
    assumptions,
    conflictNotices,
    breakdown,
  };
}

export function generateDprProjections(
  profile: EnterpriseProfile,
  stacking: StackingResult,
  _state: StatePolicyRecord
): DprFinancialSummary {
  // Nayak Committee Norm: 25% of Year-1 Projected Turnover = Total Working Capital
  // 20% from Bank CC/OD + 5% Promoter Margin
  const nayakTotalWcLakhs = Number((profile.projectedYear1SalesLakhs * 0.25).toFixed(2));
  const nayakBankLimitLakhs = Number((profile.projectedYear1SalesLakhs * 0.2).toFixed(2));
  const nayakPromoterMarginLakhs = Number((profile.projectedYear1SalesLakhs * 0.05).toFixed(2));

  const years: DprYearProjection[] = [];
  let openingLoan = stacking.netTermLoanLakhs;
  const annualPrincipal = Number(
    (stacking.netTermLoanLakhs / Math.max(1, profile.loanTenureYears)).toFixed(2)
  );
  let assetBlock = profile.fixedCapexLakhs;
  // Use the EXACT same effective interest rate computed in StackingResult
  const effectiveInterestRate = stacking.effectiveInterestRatePercent / 100;
  const wcRate = profile.interestRatePercent / 100;

  // Sector gross margin & opex ratios
  const cogsRatio =
    profile.sector === 'Services' || profile.sector === 'IT & Electronics'
      ? 0.36
      : profile.sector === 'Trading / Retail'
      ? 0.74
      : 0.61;
  const opexRatio =
    profile.sector === 'Services' || profile.sector === 'IT & Electronics' ? 0.34 : 0.17;

  let cumulativePatPlusDep = 0;

  for (let y = 1; y <= 5; y++) {
    const growthMultiplier = Math.pow(1.14, y - 1);
    const revenueLakhs = Number((profile.projectedYear1SalesLakhs * growthMultiplier).toFixed(2));
    const cogsLakhs = Number((revenueLakhs * cogsRatio).toFixed(2));
    const grossProfitLakhs = Number((revenueLakhs - cogsLakhs).toFixed(2));
    const operatingExpensesLakhs = Number((revenueLakhs * opexRatio).toFixed(2));
    const ebitdaLakhs = Number((grossProfitLakhs - operatingExpensesLakhs).toFixed(2));

    // Blended 13% WDV Depreciation
    const depreciationLakhs = Number((assetBlock * 0.13).toFixed(2));
    assetBlock = Math.max(0, assetBlock - depreciationLakhs);

    const principalRepaymentLakhs = Number(
      Math.min(
        openingLoan,
        y === profile.loanTenureYears ? openingLoan : annualPrincipal
      ).toFixed(2)
    );
    const avgLoanForYear = Math.max(0, openingLoan - principalRepaymentLakhs * 0.5);
    const interestOnTermLoanLakhs = Number((avgLoanForYear * effectiveInterestRate).toFixed(2));
    const interestOnWcLakhs = Number((stacking.workingCapitalLoanLakhs * wcRate * 0.85).toFixed(2));

    const pbtLakhs = Number(
      (ebitdaLakhs - depreciationLakhs - interestOnTermLoanLakhs - interestOnWcLakhs).toFixed(2)
    );
    const taxLakhs = pbtLakhs > 0 ? Number((pbtLakhs * 0.2).toFixed(2)) : 0;
    const patLakhs = Number((pbtLakhs - taxLakhs).toFixed(2));

    const cashAvailableForDebt = patLakhs + depreciationLakhs + interestOnTermLoanLakhs;
    const debtService = principalRepaymentLakhs + interestOnTermLoanLakhs;
    const dscr = debtService > 0 ? Number((cashAvailableForDebt / debtService).toFixed(2)) : 3.5;

    openingLoan = Number(Math.max(0, openingLoan - principalRepaymentLakhs).toFixed(2));
    cumulativePatPlusDep += patLakhs + depreciationLakhs;

    years.push({
      year: y,
      revenueLakhs,
      cogsLakhs,
      grossProfitLakhs,
      operatingExpensesLakhs,
      ebitdaLakhs,
      depreciationLakhs,
      interestOnTermLoanLakhs,
      interestOnWcLakhs,
      pbtLakhs,
      taxLakhs,
      patLakhs,
      principalRepaymentLakhs,
      dscr,
      closingTermLoanLakhs: openingLoan,
    });
  }

  const averageDscr = Number(
    (years.reduce((acc, y) => acc + y.dscr, 0) / years.length).toFixed(2)
  );
  const minimumDscr = Number(Math.min(...years.map((y) => y.dscr)).toFixed(2));

  // Year 1 Break-Even Point: Fixed Costs (Opex + Y1 Depreciation + Y1 Total Interest) / Contribution Margin Ratio
  const y1 = years[0];
  const contributionMarginRatio = Math.max(0.12, 1 - cogsRatio);
  const fixedCostsY1 =
    y1.operatingExpensesLakhs +
    y1.depreciationLakhs +
    y1.interestOnTermLoanLakhs +
    y1.interestOnWcLakhs;
  const breakEvenSalesLakhs = Number((fixedCostsY1 / contributionMarginRatio).toFixed(2));
  const breakEvenPercent = Number(
    Math.min(98, Math.max(18, (breakEvenSalesLakhs / Math.max(1, y1.revenueLakhs)) * 100)).toFixed(
      1
    )
  );

  const equityBase = Math.max(
    1,
    stacking.ownEquityLakhs + stacking.effectiveCapitalSubsidyLakhs * 0.5
  );
  const debtEquityRatio = Number((stacking.totalBankExposureLakhs / equityBase).toFixed(2));
  const avgAnnualCashInflow = cumulativePatPlusDep / 5;
  const paybackPeriodYears = Number(
    Math.min(
      9.9,
      Math.max(1.2, stacking.totalProjectCostLakhs / Math.max(1, avgAnnualCashInflow))
    ).toFixed(1)
  );

  let bankabilityGrade: DprFinancialSummary['bankabilityGrade'] = 'Standard Bankable';
  if (averageDscr >= 1.75 && minimumDscr >= 1.35 && breakEvenPercent <= 65) {
    bankabilityGrade = 'Strong Bankable';
  } else if (minimumDscr < 1.15 || breakEvenPercent > 82) {
    bankabilityGrade = 'Needs Equity / Tenure Tuning';
  }

  return {
    years,
    nayakTotalWcLakhs,
    nayakBankLimitLakhs,
    nayakPromoterMarginLakhs,
    averageDscr,
    minimumDscr,
    breakEvenPercent,
    breakEvenSalesLakhs,
    debtEquityRatio,
    paybackPeriodYears,
    bankabilityGrade,
  };
}

export interface SubsidyOptimizationScenario {
  id: string;
  title: string;
  rationale: string;
  deltaBenefitLakhs: number;
  newTotalBenefitLakhs: number;
  cgtmseDeltaPct: number;
  patch: Partial<EnterpriseProfile>;
}

export function computeSubsidyOptimizations(
  profile: EnterpriseProfile,
  state: StatePolicyRecord,
  current: StackingResult,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES
): SubsidyOptimizationScenario[] {
  const candidates: Array<{
    id: string;
    title: string;
    rationale: string;
    patch: Partial<EnterpriseProfile>;
  }> = [];

  if (profile.zone === 'Urban / Metro') {
    candidates.push({
      id: 'opt-rural',
      title: 'Locate Unit in Rural / Backward Block',
      rationale: `Unlocks PMEGP ${rules.pmegp.generalRuralPct}%–${rules.pmegp.specialRuralPct}% Rural capital grant bracket (vs ${rules.pmegp.generalUrbanPct}%–${rules.pmegp.specialUrbanPct}% Urban) plus State Special-Category CIS rates.`,
      patch: { zone: 'Rural' },
    });
    candidates.push({
      id: 'opt-aspirational',
      title: 'Locate in Aspirational District',
      rationale: `Combines highest rural capital grant tier with ${rules.cgtmse.specialCategoryUpTo500LPct}% CGTMSE collateral-free guarantee coverage and concessional AGF.`,
      patch: { zone: 'Aspirational District' },
    });
  } else if (profile.zone !== 'Industrial Park') {
    candidates.push({
      id: 'opt-park',
      title: `Move to ${state.industrialParkName.split(' ')[0]} Industrial Park`,
      rationale: `Qualifies for ${state.landShedRebatePercent}% industrial land rebate, ready 3-phase power, and ${state.stampDutyExemptionPercent}% Stamp Duty exemption.`,
      patch: { zone: 'Industrial Park' },
    });
  }

  if (profile.category === 'General') {
    candidates.push({
      id: 'opt-women',
      title: 'Structure as Women-Owned (≥51% Stake)',
      rationale: `Adds +${state.womenScStTopUpPercent}% State CIS/land top-up, raises CGTMSE cover to ${rules.cgtmse.specialCategoryUpTo500LPct}%, and qualifies for Stand-Up India & 3% GeM Women procurement quota.`,
      patch: { category: 'Women-Owned (>=51%)' },
    });
  }

  if (profile.tier !== 'Micro' && profile.fixedCapexLakhs <= 55) {
    candidates.push({
      id: 'opt-micro',
      title: `Right-Size Initial Phase to Micro Tier (≤₹${rules.pmegp.manufacturingMaxProjectLakhs}L)`,
      rationale: `Enters PMEGP/PMFME Central capital grant eligibility (up to ${rules.pmegp.specialRuralPct}%) alongside State interest and SGST subsidies.`,
      patch: { tier: 'Micro', fixedCapexLakhs: Math.min(profile.fixedCapexLakhs, 45) },
    });
  }

  const results: SubsidyOptimizationScenario[] = [];
  for (const c of candidates) {
    const simulatedProfile: EnterpriseProfile = { ...profile, ...c.patch };
    const simStack = calculatePolicyStack(simulatedProfile, state, rules);
    const deltaBenefitLakhs = Number(
      (simStack.totalCombinedBenefitLakhs - current.totalCombinedBenefitLakhs).toFixed(2)
    );
    const cgtmseDeltaPct = simStack.cgtmseCoveragePercent - current.cgtmseCoveragePercent;
    if (deltaBenefitLakhs > 0.25 || cgtmseDeltaPct > 0) {
      results.push({
        id: c.id,
        title: c.title,
        rationale: c.rationale,
        deltaBenefitLakhs: Math.max(0, deltaBenefitLakhs),
        newTotalBenefitLakhs: simStack.totalCombinedBenefitLakhs,
        cgtmseDeltaPct,
        patch: c.patch,
      });
    }
  }

  return results
    .sort((a, b) => b.deltaBenefitLakhs - a.deltaBenefitLakhs || b.cgtmseDeltaPct - a.cgtmseDeltaPct)
    .slice(0, 3);
}
