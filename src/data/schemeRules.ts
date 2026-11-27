import {
  ApplicantCategory,
  EnterpriseOwnership,
  LocationZone,
  MsmeSector,
  MsmeTier,
} from '../types/msme';

export const INDICATIVE_VERIFY_NOTICE = 'Indicative, verify with DIC / your bank';
export const ADVISOR_CONFIRMATION_FOOTER =
  'Confirm with your District Industries Centre or bank before paying anything.';

export interface SchemeRuleParameters {
  pmegp: {
    generalUrbanPct: number;
    generalRuralPct: number;
    specialUrbanPct: number;
    specialRuralPct: number;
    manufacturingMaxProjectLakhs: number;
    servicesMaxProjectLakhs: number;
  };
  promoterContribution: {
    pmegpSpecialPct: number;
    pmegpGeneralPct: number;
    standardSpecialPct: number;
    standardGeneralPct: number;
  };
  cgtmse: {
    microUpTo5LPct: number;
    generalAbove5LTo500LPct: number;
    specialCategoryUpTo500LPct: number;
    maxEligibleLoanLakhs: number;
    agfConcessionalPct: number;
    agfStandardPct: number;
  };
  gstThresholds: {
    standardGoodsLakhs: number;
    standardServicesLakhs: number;
    specialStateGoodsLakhs: number;
    specialStateServicesLakhs: number;
  };
  msmeClassification: {
    microMaxInvestmentLakhs: number;
    microMaxTurnoverLakhs: number;
    smallMaxInvestmentLakhs: number;
    smallMaxTurnoverLakhs: number;
    mediumMaxInvestmentLakhs: number;
    mediumMaxTurnoverLakhs: number;
  };
}

export const DEFAULT_SCHEME_RULES: SchemeRuleParameters = {
  pmegp: {
    generalUrbanPct: 15,
    generalRuralPct: 25,
    specialUrbanPct: 25,
    specialRuralPct: 35,
    manufacturingMaxProjectLakhs: 50,
    servicesMaxProjectLakhs: 20,
  },
  promoterContribution: {
    pmegpSpecialPct: 5,
    pmegpGeneralPct: 10,
    standardSpecialPct: 10,
    standardGeneralPct: 15,
  },
  cgtmse: {
    microUpTo5LPct: 85,
    generalAbove5LTo500LPct: 75,
    specialCategoryUpTo500LPct: 85,
    maxEligibleLoanLakhs: 500,
    agfConcessionalPct: 0.85,
    agfStandardPct: 1.1,
  },
  gstThresholds: {
    standardGoodsLakhs: 40,
    standardServicesLakhs: 20,
    specialStateGoodsLakhs: 20,
    specialStateServicesLakhs: 10,
  },
  msmeClassification: {
    microMaxInvestmentLakhs: 250,
    microMaxTurnoverLakhs: 1000,
    smallMaxInvestmentLakhs: 2500,
    smallMaxTurnoverLakhs: 10000,
    mediumMaxInvestmentLakhs: 12500,
    mediumMaxTurnoverLakhs: 50000,
  },
};

export const SPECIAL_CATEGORY_GST_STATES = new Set<string>([
  'AR',
  'AS',
  'HP',
  'JK',
  'LA',
  'ML',
  'MN',
  'MZ',
  'NL',
  'SK',
  'TR',
  'UK',
]);

export const OWNERSHIP_OPTIONS: EnterpriseOwnership[] = [
  'Proprietorship',
  'Partnership Firm',
  'LLP',
  'Private Limited Company',
  'One Person Company (OPC)',
  'SHG / FPO / Cooperative',
];

export function normalizeOwnership(
  ownership?: string,
  category?: ApplicantCategory,
  fixedCapexLakhs?: number
): EnterpriseOwnership {
  if (ownership) {
    const clean = ownership.trim();
    const exact = OWNERSHIP_OPTIONS.find((o) => o.toLowerCase() === clean.toLowerCase());
    if (exact) return exact;
    const lower = clean.toLowerCase();
    if (lower.includes('shg') || lower.includes('fpo') || lower.includes('coop')) {
      return 'SHG / FPO / Cooperative';
    }
    if (lower.includes('private') || lower.includes('pvt')) {
      return 'Private Limited Company';
    }
    if (lower.includes('opc') || lower.includes('one person')) {
      return 'One Person Company (OPC)';
    }
    if (lower.includes('llp')) {
      return 'LLP';
    }
    if (lower.includes('partner')) {
      return 'Partnership Firm';
    }
    if (lower.includes('proprietor')) {
      return 'Proprietorship';
    }
  }
  if (category === 'SHG / FPO / Cooperative') return 'SHG / FPO / Cooperative';
  if (typeof fixedCapexLakhs === 'number' && fixedCapexLakhs > 60) {
    return 'Private Limited Company';
  }
  return 'Proprietorship';
}

export function getGstThresholdForState(
  stateCode: string,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES
): {
  isSpecialState: boolean;
  goodsLakhs: number;
  servicesLakhs: number;
  ruleLabel: string;
} {
  const code = (stateCode || '').toUpperCase();
  const isSpecialState = SPECIAL_CATEGORY_GST_STATES.has(code);
  const goodsLakhs = isSpecialState
    ? rules.gstThresholds.specialStateGoodsLakhs
    : rules.gstThresholds.standardGoodsLakhs;
  const servicesLakhs = isSpecialState
    ? rules.gstThresholds.specialStateServicesLakhs
    : rules.gstThresholds.standardServicesLakhs;

  return {
    isSpecialState,
    goodsLakhs,
    servicesLakhs,
    ruleLabel: isSpecialState
      ? `Special Category / Hill State GST Threshold: ₹${goodsLakhs}L (Goods) / ₹${servicesLakhs}L (Services)`
      : `Standard All-India GST Threshold: ₹${goodsLakhs}L (Goods) / ₹${servicesLakhs}L (Services)`,
  };
}

export function classifyMsmeTier(
  fixedCapexLakhs: number,
  projectedSalesLakhs: number,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES
): { tier: MsmeTier; formula: string } {
  const m = rules.msmeClassification;
  if (fixedCapexLakhs <= m.microMaxInvestmentLakhs && projectedSalesLakhs <= m.microMaxTurnoverLakhs) {
    return {
      tier: 'Micro',
      formula: `Investment ₹${fixedCapexLakhs}L ≤ ₹${m.microMaxInvestmentLakhs}L & Turnover ₹${projectedSalesLakhs}L ≤ ₹${m.microMaxTurnoverLakhs}L → Micro`,
    };
  }
  if (fixedCapexLakhs <= m.smallMaxInvestmentLakhs && projectedSalesLakhs <= m.smallMaxTurnoverLakhs) {
    return {
      tier: 'Small',
      formula: `Investment ₹${fixedCapexLakhs}L ≤ ₹${m.smallMaxInvestmentLakhs}L & Turnover ₹${projectedSalesLakhs}L ≤ ₹${m.smallMaxTurnoverLakhs}L → Small`,
    };
  }
  return {
    tier: 'Medium',
    formula: `Above Small threshold (≤₹${m.mediumMaxInvestmentLakhs}L Inv / ≤₹${m.mediumMaxTurnoverLakhs}L Turnover) → Medium`,
  };
}

export function getPmegpRule(
  category: ApplicantCategory,
  zone: LocationZone,
  sector: MsmeSector,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES
): {
  ratePct: number;
  maxProjectLakhs: number;
  isRuralOrSpecialArea: boolean;
  isSpecialCategory: boolean;
  formula: string;
} {
  const isSpecialCategory = category !== 'General';
  const isUrban = zone === 'Urban / Metro' || zone === 'Industrial Park';
  const isService = sector === 'Services' || sector === 'Trading / Retail';
  const maxProjectLakhs = isService
    ? rules.pmegp.servicesMaxProjectLakhs
    : rules.pmegp.manufacturingMaxProjectLakhs;

  const ratePct = isSpecialCategory
    ? isUrban
      ? rules.pmegp.specialUrbanPct
      : rules.pmegp.specialRuralPct
    : isUrban
    ? rules.pmegp.generalUrbanPct
    : rules.pmegp.generalRuralPct;

  const areaLabel = isUrban ? 'Urban / Industrial Park' : 'Rural / Backward / Hill';
  const catLabel = isSpecialCategory ? 'Special Category' : 'General Category';

  return {
    ratePct,
    maxProjectLakhs,
    isRuralOrSpecialArea: !isUrban,
    isSpecialCategory,
    formula: `PMEGP (${catLabel}, ${areaLabel}) = ${ratePct}% × min(Total Project Cost, ₹${maxProjectLakhs}L cap)`,
  };
}

export function getPromoterContributionRule(
  category: ApplicantCategory,
  isPmegpSelected: boolean,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES,
  overridePct?: number
): {
  pct: number;
  sourceLabel: string;
  formula: string;
} {
  if (typeof overridePct === 'number' && Number.isFinite(overridePct) && overridePct >= 5 && overridePct <= 50) {
    return {
      pct: Number(overridePct.toFixed(1)),
      sourceLabel: 'Custom Profile Override',
      formula: `Total Project Cost × ${Number(overridePct.toFixed(1))}% (Custom Promoter Margin)`,
    };
  }

  const isSpecial = category !== 'General';
  if (isPmegpSelected) {
    const pct = isSpecial
      ? rules.promoterContribution.pmegpSpecialPct
      : rules.promoterContribution.pmegpGeneralPct;
    return {
      pct,
      sourceLabel: isSpecial ? 'PMEGP Special Category Rule' : 'PMEGP General Category Rule',
      formula: `Total Project Cost × ${pct}% (${isSpecial ? 'PMEGP Special Category 5% norm' : 'PMEGP General Category 10% norm'})`,
    };
  }

  const pct = isSpecial
    ? rules.promoterContribution.standardSpecialPct
    : rules.promoterContribution.standardGeneralPct;
  return {
    pct,
    sourceLabel: isSpecial ? 'Standard Bank Special Category Margin' : 'Standard Bank General Margin',
    formula: `Total Project Cost × ${pct}% (${isSpecial ? 'Special Category bank margin' : 'General Category bank margin'})`,
  };
}

export function getCgtmseRule(
  tier: MsmeTier,
  category: ApplicantCategory,
  zone: LocationZone,
  isNerOrJk: boolean,
  bankExposureLakhs: number,
  rules: SchemeRuleParameters = DEFAULT_SCHEME_RULES
): {
  eligible: boolean;
  coverPct: number;
  agfPct: number;
  reason: string;
  formula: string;
} {
  if (tier === 'Medium' || bankExposureLakhs > rules.cgtmse.maxEligibleLoanLakhs) {
    return {
      eligible: false,
      coverPct: 0,
      agfPct: 0,
      reason:
        tier === 'Medium'
          ? 'Medium enterprises are outside CGTMSE Micro & Small (MSE) guarantee scope.'
          : `Exposure ₹${bankExposureLakhs.toFixed(2)}L exceeds CGTMSE ceiling of ₹${rules.cgtmse.maxEligibleLoanLakhs}L.`,
      formula: 'Not eligible under CGTMSE (MSE limit ≤₹500L)',
    };
  }

  const isCgtmseSpecial =
    category === 'Women-Owned (>=51%)' ||
    category === 'SC' ||
    category === 'ST' ||
    category === 'Divyangjan (PwD)' ||
    isNerOrJk ||
    zone === 'Aspirational District';

  if (isCgtmseSpecial) {
    return {
      eligible: true,
      coverPct: rules.cgtmse.specialCategoryUpTo500LPct,
      agfPct: rules.cgtmse.agfConcessionalPct,
      reason: `Priority MSE (${category}${isNerOrJk ? ' / NER-J&K' : zone === 'Aspirational District' ? ' / Aspirational District' : ''}) up to ₹${rules.cgtmse.maxEligibleLoanLakhs}L`,
      formula: `CGTMSE Priority Slab = ${rules.cgtmse.specialCategoryUpTo500LPct}% cover on ₹${bankExposureLakhs.toFixed(2)}L; Est. AGF = ₹${bankExposureLakhs.toFixed(2)}L × ${rules.cgtmse.agfConcessionalPct}%`,
    };
  }

  if (tier === 'Micro' && bankExposureLakhs <= 5) {
    return {
      eligible: true,
      coverPct: rules.cgtmse.microUpTo5LPct,
      agfPct: rules.cgtmse.agfConcessionalPct,
      reason: 'Micro Enterprise credit facility up to ₹5 Lakh',
      formula: `CGTMSE Micro ≤₹5L Slab = ${rules.cgtmse.microUpTo5LPct}% cover on ₹${bankExposureLakhs.toFixed(2)}L; Est. AGF = ₹${bankExposureLakhs.toFixed(2)}L × ${rules.cgtmse.agfConcessionalPct}%`,
    };
  }

  return {
    eligible: true,
    coverPct: rules.cgtmse.generalAbove5LTo500LPct,
    agfPct: rules.cgtmse.agfStandardPct,
    reason: `Standard MSE facility (>₹5L to ₹${rules.cgtmse.maxEligibleLoanLakhs}L)`,
    formula: `CGTMSE Standard Slab = ${rules.cgtmse.generalAbove5LTo500LPct}% cover on ₹${bankExposureLakhs.toFixed(2)}L; Est. AGF = ₹${bankExposureLakhs.toFixed(2)}L × ${rules.cgtmse.agfStandardPct}%`,
  };
}

/**
 * Returns the phrase prefixed with grammatically accurate "a" or "an".
 * Examples:
 * - "Agri & Food Processing" -> "an Agri & Food Processing"
 * - "EV & Green Energy" -> "an EV & Green Energy"
 * - "IT & Electronics" -> "an IT & Electronics"
 * - "Manufacturing" -> "a Manufacturing"
 * - "Unit" -> "a Unit"
 */
export function withIndefiniteArticle(phrase: string): string {
  const trimmed = phrase.trim();
  if (!trimmed) return '';
  const firstWord = trimmed.split(/\s+/)[0] ?? '';
  const lower = firstWord.toLowerCase();

  // Acronyms spoken with a leading vowel sound (EV, IT, FPO, MSME, SHG, LLP, OPC, SC, ST, NGO, LED)
  if (/^(ev|it|fpo|msme|shg|llp|opc|sc|st|ngo|led|r&d|ai)\b/i.test(firstWord)) {
    return `an ${trimmed}`;
  }
  // Exceptions starting with a vowel letter but consonant sound ("unit", "uniform", "user", "european", "one")
  if (/^(uni[a-z]*|use[a-z]*|eur[a-z]*|one\b|once\b|ut\b)/i.test(lower)) {
    return `a ${trimmed}`;
  }
  // Silent 'h' words ("hour", "honest", "heir")
  if (/^(hour|honest|heir|honor|honour)/i.test(lower)) {
    return `an ${trimmed}`;
  }
  return /^[aeiou]/i.test(lower) ? `an ${trimmed}` : `a ${trimmed}`;
}
