export type LanguageCode =
  | 'en' | 'hi' | 'bn' | 'mr' | 'te' | 'ta' | 'gu' | 'kn' | 'ml' | 'or'
  | 'pa' | 'as' | 'ur' | 'mai' | 'sa' | 'sat' | 'ne' | 'sd' | 'kok'
  | 'doi' | 'mni' | 'brx' | 'ks';

export type CoreUiLanguageCode =
  | 'en' | 'hi' | 'bn' | 'mr' | 'te' | 'ta' | 'gu' | 'kn' | 'ml' | 'pa' | 'or';

export type LanguageRegion = 'All' | 'All-India' | 'North' | 'West' | 'South' | 'East' | 'North-East';

export interface LanguageInfo {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  script: string;
  region: Exclude<LanguageRegion, 'All'>;
  speechLang: string;
  rtl?: boolean;
  supportLevel: 'full' | 'fallback';
  fallbackLanguageCode?: LanguageCode;
}

export type MsmeTier = 'Micro' | 'Small' | 'Medium';

export type MsmeSector =
  | 'Manufacturing'
  | 'Services'
  | 'Trading / Retail'
  | 'Agri & Food Processing'
  | 'Textiles & Apparel'
  | 'EV & Green Energy'
  | 'IT & Electronics'
  | 'Handicrafts & Khadi';

export type ApplicantCategory =
  | 'General'
  | 'Women-Owned (>=51%)'
  | 'SC'
  | 'ST'
  | 'OBC'
  | 'Divyangjan (PwD)'
  | 'Ex-Servicemen'
  | 'Minorities'
  | 'Youth / First-Time Entrepreneur'
  | 'SHG / FPO / Cooperative';

export type LocationZone =
  | 'Rural'
  | 'Urban / Metro'
  | 'Aspirational District'
  | 'Backward Block'
  | 'North-East / Hill Region'
  | 'Industrial Park';

export type EnterpriseOwnership =
  | 'Proprietorship'
  | 'Partnership Firm'
  | 'LLP'
  | 'Private Limited Company'
  | 'One Person Company (OPC)'
  | 'SHG / FPO / Cooperative';

export type UserMode = 'self' | 'advisor';

export type ActiveModule = 'idea' | 'stacker' | 'dpr' | 'compliance' | 'legal' | 'radar';

export interface EnterpriseProfile {
  enterpriseName: string;
  promoterName: string;
  stateCode: string;
  district: string;
  zone: LocationZone;
  category: ApplicantCategory;
  tier: MsmeTier;
  sector: MsmeSector;
  ownership?: EnterpriseOwnership;
  fixedCapexLakhs: number;
  workingCapitalLakhs: number;
  projectedYear1SalesLakhs: number;
  loanTenureYears: number;
  interestRatePercent: number;
  promoterContributionPctOverride?: number;
  existingUdyamNumber: string;
  existingGstin: string;
}

export interface AssumptionItem {
  id: string;
  label: string;
  value: string;
  source: 'Profile' | 'Scheme Parameter' | 'State Policy' | 'Calculated Formula';
  formula?: string;
  indicative?: boolean;
}

export interface CentralScheme {
  id: string;
  shortName: string;
  fullName: string;
  ministry: string;
  maxProjectCapLakhs: number | null;
  subsidyType: 'Capital Grant' | 'Interest Subvention' | 'Credit Guarantee' | 'Certification / Lean' | 'Procurement Mandate' | 'Regulatory Norm';
  summary: string;
  eligibilityRules: string[];
  subsidyHighlight: string;
  documentsRequired: string[];
  officialPortal: string;
  stackableWithPMEGP: boolean;
  sectors: MsmeSector[] | 'All';
  categories: ApplicantCategory[] | 'All';
  tiers: MsmeTier[];
}

export interface StatePolicyRecord {
  code: string;
  name: string;
  isUT: boolean;
  region: 'North' | 'West' | 'South' | 'East' | 'North-East' | 'Central';
  policyName: string;
  validUntil: string;
  nodalAgency: string;
  nodalPortal: string;
  industrialParkName: string;
  cisPercentGeneral: number;
  cisPercentSpecial: number;
  cisMaxCapLakhs: number;
  interestSubsidyPercent: number;
  interestSubsidyYears: number;
  interestCapLakhsPerYear: number;
  sgstReimbursementPercent: number;
  sgstYears: number;
  stampDutyExemptionPercent: number;
  powerSubsidyPerUnitInr: number;
  electricityDutyExemptionYears: number;
  landShedRebatePercent: number;
  womenScStTopUpPercent: number;
  stackingNotes: string;
  highlights: string[];
}

export interface StackedSchemeBreakdown {
  id: string;
  source: 'Central' | 'State';
  name: string;
  benefitCategory: string;
  estimatedBenefitLakhs: number;
  status: 'Stacked' | 'Replaced by Higher Option' | 'Advisory / Mandate';
  reason: string;
}

export interface StackingResult {
  totalProjectCostLakhs: number;
  centralCapitalSubsidyLakhs: number;
  stateCapitalSubsidyLakhs: number;
  effectiveCapitalSubsidyLakhs: number;
  capitalSubsidySchemeName: string;
  capitalSubsidyFormula: string;
  fiveYearInterestSavingsLakhs: number;
  fiveYearSgstSavingsLakhs: number;
  stampDutySavingsLakhs: number;
  fiveYearPowerSavingsLakhs: number;
  totalFiveYearRevenueBenefitLakhs: number;
  totalCombinedBenefitLakhs: number;
  ownEquityLakhs: number;
  promoterContributionPercent: number;
  promoterContributionFormula: string;
  grossBankLoanLakhs: number;
  netTermLoanLakhs: number;
  workingCapitalLoanLakhs: number;
  totalBankExposureLakhs: number;
  cgtmseAnnualFeeInr: number;
  cgtmseCoveragePercent: number;
  cgtmseReason: string;
  cgtmseFormula: string;
  nominalMonthlyEmiInr: number;
  effectiveMonthlyEmiInr: number;
  effectiveInterestRatePercent: number;
  monthlySubsidyReliefInr: number;
  totalTermLoanInterestLakhs: number;
  totalTermLoanPayableLakhs: number;
  estimatedMonthlyEmiInr: number;
  indicativeNotice: string;
  assumptions: AssumptionItem[];
  conflictNotices: string[];
  breakdown: StackedSchemeBreakdown[];
}

export interface DprYearProjection {
  year: number;
  revenueLakhs: number;
  cogsLakhs: number;
  grossProfitLakhs: number;
  operatingExpensesLakhs: number;
  ebitdaLakhs: number;
  depreciationLakhs: number;
  interestOnTermLoanLakhs: number;
  interestOnWcLakhs: number;
  pbtLakhs: number;
  taxLakhs: number;
  patLakhs: number;
  principalRepaymentLakhs: number;
  dscr: number;
  closingTermLoanLakhs: number;
}

export interface DprFinancialSummary {
  years: DprYearProjection[];
  nayakTotalWcLakhs: number;
  nayakBankLimitLakhs: number;
  nayakPromoterMarginLakhs: number;
  averageDscr: number;
  minimumDscr: number;
  breakEvenPercent: number;
  breakEvenSalesLakhs: number;
  debtEquityRatio: number;
  paybackPeriodYears: number;
  bankabilityGrade: 'Strong Bankable' | 'Standard Bankable' | 'Needs Equity / Tenure Tuning';
}

export interface ComplianceCheckItem {
  id: string;
  title: string;
  authority: string;
  weight: number;
  critical: boolean;
  description: string;
  remediationSteps: string[];
  portalUrl: string;
}

export interface ObjectionScript {
  id: string;
  bankObjection: string;
  rbiOrGovtCircular: string;
  counterScript: string;
  evidenceToAttach: string;
}

export interface LivePolicyWindow {
  id: string;
  stateOrCentral: string;
  stateCode: string;
  title: string;
  category: 'Central Subsidy' | 'State CIS & Tax' | 'Public Procurement Quota' | 'Credit Guarantee' | 'Green & Tech Grant';
  status: 'Active Window' | 'Rolling Open' | 'Priority Quota';
  deadlineOrCycle: string;
  maxBenefit: string;
  targetGroup: string;
  actionSummary: string;
}

export interface DemoPreset {
  id: string;
  label: string;
  subtitle: string;
  profile: EnterpriseProfile;
}

export interface AiAuditResponse {
  verdict: string;
  bankabilityScore: number;
  strengths: string[];
  riskFlags: string[];
  remediationPlan: string[];
  recommendedSchemePath: string;
  source: 'gemini' | 'rule-engine';
  analysisMode?: 'full_ai' | 'quick_estimate' | 'cached_ai';
}

export interface IdeaRegistrationStep {
  stepTitle: string;
  documentsRequired: string[];
  whereToSubmit: string;
  portalUrl: string;
  timelineDays: string;
}

export interface IdeaNocItem {
  nocName: string;
  authorityAndPlace: string;
  applicabilityRule: string;
  documentsRequired: string[];
  priority: 'Mandatory Before Start' | 'Sector / Pollution Specific' | 'After Setup / Operational';
}

export interface IdeaBlueprintResponse {
  businessSummary: string;
  detectedSector: MsmeSector;
  suggestedTier: MsmeTier;
  suggestedEnterpriseName: string;
  recommendedCapexLakhs: number;
  recommendedWcLakhs: number;
  recommendedSalesLakhs: number;
  recommendedEntityType: string;
  registrationSteps: IdeaRegistrationStep[];
  landAndLocationCriteria: {
    landTypeAllowed: string;
    cluOrNaRule: string;
    powerAndShedNorms: string;
    zoneRecommendation: string;
    documentsNeeded: string[];
  };
  nocAndLicenses: IdeaNocItem[];
  gstRegistrationGuide: {
    isMandatoryOrRecommended: string;
    thresholdNote: string;
    steps: string[];
    documentsRequired: string[];
    portalAndOffice: string;
  };
  officesToVisit: Array<{
    officeName: string;
    purpose: string;
    whereToGo: string;
    whomToMeet?: string;
    documentsToCarry?: string[];
  }>;
  nicCodes: Array<{
    code: string;
    description: string;
    negativeListCheck: string;
  }>;
  chronologicalSequence: Array<{
    order: string;
    action: string;
    whyOrderMatters: string;
    approxCostAndFee: string;
    portalOrOffice: string;
  }>;
  postSetupGrowthAndProtections: {
    gemOnboarding: string;
    tredsAndSamadhaan: string;
    ipTrademarkRebate: string;
    zedAndQuality: string;
    edpTraining: string;
  };
  source: 'gemini' | 'rule-engine';
  analysisMode?: 'full_ai' | 'quick_estimate' | 'cached_ai';
}
