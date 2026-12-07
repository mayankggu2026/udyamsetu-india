import { describe, expect, it } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import { SUPPORTED_LANGUAGES } from '../../data/languages';
import {
  ADVISOR_CONFIRMATION_FOOTER,
  DEFAULT_SCHEME_RULES,
  INDICATIVE_VERIFY_NOTICE,
  SchemeRuleParameters,
  withIndefiniteArticle,
} from '../../data/schemeRules';
import { getStatePolicy } from '../../data/statePolicies';
import { EnterpriseProfile } from '../../types/msme';
import { buildSafeAdvisorFallback, evaluateAdvisorRuleOverride } from '../advisorRules';
import { calculatePolicyStack, generateDprProjections } from '../calculations';
import { buildDprPrintablePayload } from '../dprPdf';
import { buildPrintableA4Html } from '../printablePdf';
import {
  getVoiceHomeCopy,
  JUDGE_DEMO_ADVISOR_QUESTION_EN,
  JUDGE_DEMO_PROFILE,
  OFFICIAL_PORTAL_SOURCES,
  PRIVACY_NOTE_EN,
  VOICE_HOME_LANGUAGE_ORDER,
} from '../../data/voiceHomeCopy';

const SAMPLE_PROFILE: EnterpriseProfile = {
  ...DEMO_PRESETS[0].profile,
  enterpriseName: 'Narmada Flour & Dal Mill',
  promoterName: 'Kavita Verma',
  stateCode: 'MP',
  district: 'Indore',
  zone: 'Rural',
  category: 'Women-Owned (>=51%)',
  ownership: 'Proprietorship',
  tier: 'Micro',
  sector: 'Agri & Food Processing',
  fixedCapexLakhs: 38,
  workingCapitalLakhs: 10,
  projectedYear1SalesLakhs: 82,
  loanTenureYears: 7,
  interestRatePercent: 10.5,
};

describe('Hackathon Acceptance Tests — Single Source of Truth, Rule-Based Math & Advisor Guardrails', () => {
  it('AT1: Changing Capex in profile updates Subsidy Stacker, DPR, Assumptions, and PDF export to the exact same number with exact accounting reconciliation', () => {
    const mp = getStatePolicy('MP');
    const updatedCapex = 52;
    const editedProfile: EnterpriseProfile = {
      ...SAMPLE_PROFILE,
      fixedCapexLakhs: updatedCapex,
    };

    const stacking = calculatePolicyStack(editedProfile, mp, DEFAULT_SCHEME_RULES);
    const dpr = generateDprProjections(editedProfile, stacking, mp);
    const pdfPayload = buildDprPrintablePayload(
      editedProfile,
      mp,
      stacking,
      dpr,
      {
        nominalEmiInr: stacking.nominalMonthlyEmiInr,
        effectiveEmiInr: stacking.effectiveMonthlyEmiInr,
        effectiveRatePct: stacking.effectiveInterestRatePercent,
        totalInterestLakhs: stacking.totalTermLoanInterestLakhs,
        totalPayableLakhs: stacking.totalTermLoanPayableLakhs,
      },
      null,
      'en'
    );
    const pdfHtml = buildPrintableA4Html(pdfPayload);

    // 1. Total Project Cost = Capex + WC = 52 + 10 = 62L
    expect(stacking.totalProjectCostLakhs).toBe(62);
    // 2. Exact accounting identity: Own Equity + Effective Capital Subsidy + Net Term Loan + Working Capital Loan === Total Project Cost
    const sumOfSources = Number(
      (
        stacking.ownEquityLakhs +
        stacking.effectiveCapitalSubsidyLakhs +
        stacking.netTermLoanLakhs +
        stacking.workingCapitalLoanLakhs
      ).toFixed(2)
    );
    expect(Math.abs(sumOfSources - stacking.totalProjectCostLakhs)).toBeLessThanOrEqual(0.02);

    // 3. DPR & PDF both carry the exact updated Capex (₹52.00L), Total Cost (₹62.00L), Sales (₹82.00L), and canonical EMI
    expect(dpr.years[0].revenueLakhs).toBe(82);
    expect(pdfHtml).toContain('₹52.00L');
    expect(pdfHtml).toContain('₹62.00L');
    expect(pdfHtml).toContain('₹82.00L');
    expect(pdfHtml).toContain(`₹${stacking.nominalMonthlyEmiInr.toLocaleString('en-IN')}/mo`);
    expect(pdfHtml).toContain(INDICATIVE_VERIFY_NOTICE);

    // 4. Assumptions list reflects the exact updated Capex and includes formulas
    const capexAssumption = stacking.assumptions.find((a) => a.id === 'profile-capex');
    expect(capexAssumption?.value).toBe('₹52.00L');
    expect(stacking.assumptions.some((a) => a.id === 'promoter-equity' && !!a.formula)).toBe(true);
    expect(stacking.assumptions.some((a) => a.id === 'cgtmse' && !!a.formula)).toBe(true);
  });

  it('AT2: Pre-sanction machinery + double-dipping query starts with "No", explains why, and ends with DIC/bank confirmation', () => {
    const mp = getStatePolicy('MP');
    const stacking = calculatePolicyStack(SAMPLE_PROFILE, mp, DEFAULT_SCHEME_RULES);
    const question =
      'I already bought my flour mill machinery last month with my own money. Can I still claim PMEGP and also the state subsidy for the same machine?';

    const match = evaluateAdvisorRuleOverride({
      question,
      profile: SAMPLE_PROFILE,
      statePolicy: mp,
      stackingSummary: stacking,
      schemeRules: DEFAULT_SCHEME_RULES,
    });

    expect(match.matched).toBe(true);
    expect(match.verdict).toBe('No');
    expect(match.answer?.startsWith('No')).toBe(true);
    expect(match.answer?.toLowerCase()).toContain('before bank loan sanction');
    expect(match.answer?.toLowerCase()).toContain('two capital subsidies');
    expect(match.answer?.trim().endsWith(ADVISOR_CONFIRMATION_FOOTER)).toBe(true);
  });

  it('AT3: GST ₹30L sales query uses configurable GST threshold parameter and states Depends on goods vs services & inter-state sales', () => {
    const mp = getStatePolicy('MP');
    const question = 'Do I need GST if my sales are ₹30 lakh?';

    // Default rule (MP Standard State: ₹40L Goods / ₹20L Services) => Depends
    const defaultMatch = evaluateAdvisorRuleOverride({
      question,
      profile: SAMPLE_PROFILE,
      statePolicy: mp,
      schemeRules: DEFAULT_SCHEME_RULES,
    });

    expect(defaultMatch.matched).toBe(true);
    expect(defaultMatch.verdict).toBe('Depends');
    expect(defaultMatch.answer?.startsWith('Depends')).toBe(true);
    expect(defaultMatch.answer?.toLowerCase()).toContain('goods');
    expect(defaultMatch.answer?.toLowerCase()).toContain('services');
    expect(defaultMatch.answer?.toLowerCase()).toContain('inter-state');
    expect(defaultMatch.answer).toContain('₹40 lakh');
    expect(defaultMatch.answer).toContain('₹20 lakh');
    expect(defaultMatch.answer?.trim().endsWith(ADVISOR_CONFIRMATION_FOOTER)).toBe(true);

    // Configurable parameter test: lower standardGoodsLakhs to ₹25L => ₹30L now flips to "Yes"
    const customRules: SchemeRuleParameters = {
      ...DEFAULT_SCHEME_RULES,
      gstThresholds: {
        ...DEFAULT_SCHEME_RULES.gstThresholds,
        standardGoodsLakhs: 25,
      },
    };
    const customMatch = evaluateAdvisorRuleOverride({
      question,
      profile: SAMPLE_PROFILE,
      statePolicy: mp,
      schemeRules: customRules,
    });
    expect(customMatch.matched).toBe(true);
    expect(customMatch.verdict).toBe('Yes');
    expect(customMatch.answer).toContain('₹25L');
  });

  it('AT4: Rule-based promoter equity & CGTMSE cover are consistent with scheme parameters, and a/an grammar is fixed', () => {
    const mh = getStatePolicy('MH');
    const mp = getStatePolicy('MP');

    // Special category where PMEGP is primary grant (MH Rural Women ₹25L Capex + ₹5L WC) -> 5% promoter contribution & 85% CGTMSE cover
    const pmegpPrimaryProfile: EnterpriseProfile = {
      ...SAMPLE_PROFILE,
      stateCode: 'MH',
      sector: 'Manufacturing',
      fixedCapexLakhs: 25,
      workingCapitalLakhs: 5,
    };
    const pmegpStack = calculatePolicyStack(pmegpPrimaryProfile, mh, DEFAULT_SCHEME_RULES);
    expect(pmegpStack.capitalSubsidySchemeName).toContain('PMEGP');
    expect(pmegpStack.promoterContributionPercent).toBe(
      DEFAULT_SCHEME_RULES.promoterContribution.pmegpSpecialPct
    );
    expect(pmegpStack.ownEquityLakhs).toBe(
      Number(
        (
          (pmegpStack.totalProjectCostLakhs *
            DEFAULT_SCHEME_RULES.promoterContribution.pmegpSpecialPct) /
          100
        ).toFixed(2)
      )
    );
    expect(pmegpStack.cgtmseCoveragePercent).toBe(
      DEFAULT_SCHEME_RULES.cgtmse.specialCategoryUpTo500LPct
    );

    // When MP State CIS exceeds PMEGP for Special Category -> standardSpecialPct (10%) applies honestly
    const mpStack = calculatePolicyStack(SAMPLE_PROFILE, mp, DEFAULT_SCHEME_RULES);
    expect(mpStack.promoterContributionPercent).toBe(
      mpStack.capitalSubsidySchemeName.includes('PMEGP')
        ? DEFAULT_SCHEME_RULES.promoterContribution.pmegpSpecialPct
        : DEFAULT_SCHEME_RULES.promoterContribution.standardSpecialPct
    );

    // General category Urban -> 75% CGTMSE cover above ₹5L (not inflated 85%)
    const generalProfile: EnterpriseProfile = {
      ...pmegpPrimaryProfile,
      category: 'General',
      zone: 'Urban / Metro',
    };
    const generalStack = calculatePolicyStack(generalProfile, mh, DEFAULT_SCHEME_RULES);
    expect(generalStack.cgtmseCoveragePercent).toBe(
      DEFAULT_SCHEME_RULES.cgtmse.generalAbove5LTo500LPct
    );

    // Grammar fix: "an Agri & Food Processing" (never "a Agri")
    expect(withIndefiniteArticle('Agri & Food Processing')).toBe('an Agri & Food Processing');
    expect(withIndefiniteArticle('IT & Electronics')).toBe('an IT & Electronics');
    expect(withIndefiniteArticle('Manufacturing')).toBe('a Manufacturing');

    // Language honesty: exactly 11 full verified languages
    const verifiedLanguages = SUPPORTED_LANGUAGES.filter((l) => l.supportLevel === 'full');
    expect(verifiedLanguages).toHaveLength(11);
  });

  it('AT5: AI failure fallback always returns a structured, honest answer grounded in active profile numbers (never blank)', () => {
    const mp = getStatePolicy('MP');
    const stacking = calculatePolicyStack(SAMPLE_PROFILE, mp, DEFAULT_SCHEME_RULES);
    const fallback = buildSafeAdvisorFallback({
      question: 'How should I plan my bank visit next week?',
      profile: SAMPLE_PROFILE,
      statePolicy: mp,
      stackingSummary: stacking,
      schemeRules: DEFAULT_SCHEME_RULES,
    });

    expect(fallback.length).toBeGreaterThan(80);
    expect(fallback).toContain('₹38L');
    expect(fallback).toContain('₹10L');
    expect(fallback).toContain('₹82L');
    expect(fallback).toContain(INDICATIVE_VERIFY_NOTICE);
    expect(fallback.trim().endsWith(ADVISOR_CONFIRMATION_FOOTER)).toBe(true);
  });

  it('AT6 (Tasks 5-8): Mobile voice home puts Marathi/Hindi/English first, covers all 11 working languages, official sources, privacy note, and Kolhapur Judge Demo math', () => {
    // Task 5: Marathi, Hindi, English first, followed only by the 8 other working languages
    expect(VOICE_HOME_LANGUAGE_ORDER.slice(0, 3)).toEqual(['mr', 'hi', 'en']);
    expect(VOICE_HOME_LANGUAGE_ORDER).toHaveLength(11);

    for (const code of VOICE_HOME_LANGUAGE_ORDER) {
      const c = getVoiceHomeCopy(code);
      expect(c.speakIdeaLine.length).toBeGreaterThan(5);
      expect(c.stepOf(2, 5)).toContain('2');
      expect(c.stepOf(2, 5)).toContain('5');
      if (code === 'hi' || code === 'mr') {
        // Fully localised: no English tail, but it still names Aadhaar and PAN in the user's language.
        expect(c.privacyNote).toMatch(/आधार/);
        expect(c.privacyNote).not.toMatch(/[A-Za-z]/);
      } else {
        expect(c.privacyNote).toContain(PRIVACY_NOTE_EN);
      }
    }

    // Task 7: Kolhapur Marathi woman entrepreneur Flour & Spice Mill demo profile reconciles cleanly
    const mh = getStatePolicy(JUDGE_DEMO_PROFILE.stateCode);
    const demoStack = calculatePolicyStack(JUDGE_DEMO_PROFILE, mh, DEFAULT_SCHEME_RULES);
    expect(JUDGE_DEMO_PROFILE.district).toBe('Kolhapur');
    expect(JUDGE_DEMO_PROFILE.category).toBe('Women-Owned (>=51%)');
    expect(demoStack.totalProjectCostLakhs).toBe(25);
    expect(demoStack.effectiveCapitalSubsidyLakhs).toBeGreaterThan(0);

    const demoAdvisorCheck = evaluateAdvisorRuleOverride({
      question: JUDGE_DEMO_ADVISOR_QUESTION_EN,
      profile: JUDGE_DEMO_PROFILE,
      statePolicy: mh,
      stackingSummary: demoStack,
      schemeRules: DEFAULT_SCHEME_RULES,
    });
    expect(demoAdvisorCheck.matched).toBe(true);
    expect(demoAdvisorCheck.verdict).toBe('No');

    // Task 8: Official portal sources & exact privacy note
    expect(OFFICIAL_PORTAL_SOURCES.udyam.url).toContain('udyamregistration.gov.in');
    expect(OFFICIAL_PORTAL_SOURCES.gst.url).toContain('gst.gov.in');
    expect(OFFICIAL_PORTAL_SOURCES.pmegp.url).toContain('kviconline.gov.in');
    expect(OFFICIAL_PORTAL_SOURCES.fssai.url).toContain('foscos.fssai.gov.in');
    expect(PRIVACY_NOTE_EN).toBe('We do not store your Aadhaar or PAN.');
  });
});
