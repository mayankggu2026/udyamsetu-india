import { describe, it, expect } from 'vitest';
import {
  assessSubsidyEligibility,
  buildDisplayEconomics,
  DISPLAY_BENEFIT_CAP_PERCENT,
  pmegpCeilingNote,
} from '../../data/subsidyEligibility';
import { buildCardTexts } from '../../data/homeCards';
import { fmtLakhs, fmtRupees, localDistrict, localState, localSchemeName, HOME_MSG, PLACE_CHIP_LABELS, OWNER_CHIP_LABELS } from '../../data/homeL10n';
import { fuzzyResolveCity, parseOwnerAnswer, placeWordForMessage, UNSURE_RE } from '../guidedFlowHelpers';

const stacking = { effectiveCapitalSubsidyLakhs: 7.6, totalFiveYearRevenueBenefitLakhs: 22.53, promoterContributionPercent: 5 };
const econ = (eligibility: 'likely' | 'check' | 'notUsually', total = 48, st = stacking) =>
  buildDisplayEconomics({
    eligibility,
    totalLakhs: total,
    fixedCapexLakhs: total * 0.8,
    workingCapitalLakhs: total * 0.2,
    loanTenureYears: 5,
    interestRatePercent: 10,
    stacking: st,
    standardOwnSharePercent: 15,
  });

describe('subsidy eligibility (U3)', () => {
  it.each(['retail', 'pharmaRetail', 'onlineSelling', 'jewellery', 'animalFarm', 'transport'] as const)('%s is not usually eligible', (k) => {
    expect(assessSubsidyEligibility(k)).toBe('notUsually');
  });
  it.each(['tailoring', 'food', 'restaurant', 'manufacturing', 'salon'] as const)('%s is likely eligible', (k) => {
    expect(assessSubsidyEligibility(k)).toBe('likely');
  });
  it('anything else says check with DIC', () => {
    expect(assessSubsidyEligibility('unknown')).toBe('check');
    expect(assessSubsidyEligibility('solar')).toBe('check');
  });
  it('not-usually shows zero rupees of subsidy and uses the normal bank own share', () => {
    const e = econ('notUsually', 5, { ...stacking, effectiveCapitalSubsidyLakhs: 1.25, totalFiveYearRevenueBenefitLakhs: 2.88 });
    expect(e.capitalLakhs).toBe(0);
    expect(e.stateFiveYearLakhs).toBe(0);
    expect(e.ownSharePercent).toBe(15);
  });
});

describe('absurd results are capped (U6)', () => {
  it('a 1.5 crore tailoring unit never shows more than 40% of cost', () => {
    const e = econ('likely', 150, { effectiveCapitalSubsidyLakhs: 48, totalFiveYearRevenueBenefitLakhs: 65.85, promoterContributionPercent: 5 });
    expect(e.capped).toBe(true);
    expect(e.capitalLakhs + e.stateFiveYearLakhs).toBeLessThanOrEqual((150 * DISPLAY_BENEFIT_CAP_PERCENT) / 100 + 0.01);
  });
  it('a small normal result is left alone', () => {
    const e = econ('likely', 10, { effectiveCapitalSubsidyLakhs: 1.5, totalFiveYearRevenueBenefitLakhs: 1, promoterContributionPercent: 5 });
    expect(e.capped).toBe(false);
    expect(e.capitalLakhs).toBe(1.5);
  });
  it('gives a single EMI figure that is positive for a real loan (U16)', () => {
    expect(econ('likely', 10).emiInr).toBeGreaterThan(0);
    expect(econ('likely', 10).loanLakhs).toBeGreaterThan(0);
  });
  it('PMEGP ceiling note appears above the limit only', () => {
    expect(pmegpCeilingNote(40, 'manufacturing')).toBeNull();
    expect(pmegpCeilingNote(60, 'manufacturing')?.en).toMatch(/50 lakh/);
    expect(pmegpCeilingNote(25, 'salon')?.en).toMatch(/20 lakh/);
  });
});

describe('money formatting uses Latin digits (U12, U21)', () => {
  it('formats lakh, crore and small amounts', () => {
    expect(fmtLakhs(3.2, 'hi')).toBe('₹3.20 लाख');
    expect(fmtLakhs(3.2, 'mr')).toBe('₹3.20 लाख');
    expect(fmtLakhs(3.2, 'en')).toBe('₹3.20 lakh');
    expect(fmtLakhs(150, 'mr')).toBe('₹1.50 कोटी');
    expect(fmtLakhs(0.13, 'en')).toBe('₹13,000');
    expect(fmtLakhs(0, 'en')).toBe('₹0');
    expect(fmtRupees(3711.4)).toBe('₹3,711');
    expect(fmtLakhs(5, 'mr')).not.toMatch(/[०-९]/);
  });
  it('names states and towns in Hindi and Marathi (U11, U12)', () => {
    expect(localState('MH', 'Maharashtra', 'mr')).toBe('महाराष्ट्र');
    expect(localState('HR', 'Haryana', 'hi')).toBe('हरियाणा');
    expect(localState('HR', 'Haryana', 'en')).toBe('Haryana');
    expect(localDistrict('Faridabad', 'hi')).toBe('फरीदाबाद');
  });
  it('every chip has en, hi and mr text', () => {
    for (const v of [...Object.values(PLACE_CHIP_LABELS), ...Object.values(OWNER_CHIP_LABELS)]) {
      expect(v.en && v.hi && v.mr).toBeTruthy();
    }
  });
});

describe('card wording is fully localised (U11, U12, U14, U18)', () => {
  const base = {
    ownership: 'Proprietorship',
    district: 'Faridabad',
    stateCode: 'HR',
    stateName: 'Haryana',
    nodalAgency: 'Department of Industries & Commerce, Haryana',
    kind: 'tailoring' as const,
    totalBudgetLakhs: 5,
    gst: { goodsLakhs: 40, servicesLakhs: 20 },
    econ: econ('likely', 5, { effectiveCapitalSubsidyLakhs: 1.2, totalFiveYearRevenueBenefitLakhs: 1.0, promoterContributionPercent: 5 }),
    schemeName: 'Haryana State CIS (30%)',
    totalProjectCostLakhs: 5,
    cgtmseCoveragePercent: 85,
  };
  for (const language of ['hi', 'mr'] as const) {
    it(`${language}: no stray English words, no DSCR, no 5-Yr State, one EMI`, () => {
      const t = buildCardTexts({ ...base, language });
      const all = [t.udyam, t.subsidy, t.loanDpr, t.office].map((c) => `${c.summary} ${c.metric}`).join(' ');
      for (const bad of ['Proprietorship', 'DSCR', '5-Yr', 'CIS', 'EMI/mo', '/mo', 'Women-Owned', 'Haryana', 'Maharashtra']) {
        expect(all).not.toContain(bad);
      }
      expect(all).not.toMatch(/[०-९]/);
      expect(t.loanDpr.summary.match(/EMI/g)?.length ?? 0).toBeLessThanOrEqual(1);
      expect(t.loanDpr.summary).not.toMatch(/सब्सिडी के बाद|अनुदानानंतर/);
    });
  }
  it('en: indicative language and the bank decides the loan', () => {
    const t = buildCardTexts({ ...base, language: 'en' });
    expect(t.loanDpr.summary).toMatch(/bank decides/i);
    expect(t.subsidy.summary).toMatch(/Estimated|estimate|not a promise/i);
  });
  it('trading business: no confident rupee subsidy figure', () => {
    const t = buildCardTexts({ ...base, language: 'en', kind: 'retail', econ: econ('notUsually', 5) });
    expect(t.subsidy.summary).toMatch(/Not usually eligible/i);
    expect(t.subsidy.summary).toMatch(/DIC/);
    expect(t.subsidy.summary).not.toMatch(/₹1[.,]\d+ lakh/);
    expect(t.subsidy.metric).not.toMatch(/\d+ lakh/);
  });
  it('above the PMEGP ceiling the card says so', () => {
    const t = buildCardTexts({ ...base, language: 'en', totalBudgetLakhs: 150, totalProjectCostLakhs: 150, econ: econ('likely', 150, { effectiveCapitalSubsidyLakhs: 48, totalFiveYearRevenueBenefitLakhs: 65, promoterContributionPercent: 5 }) });
    expect(t.subsidy.summary).toMatch(/PMEGP project limit/);
    expect(t.subsidy.summary).toMatch(/safety limit of 40%/);
  });
  it('scheme names are localised', () => {
    expect(localSchemeName('Haryana State CIS (30%)', 'HR', 'Haryana', 'hi')).toBe('हरियाणा राज्य पूंजी निवेश सब्सिडी (30%)');
    expect(localSchemeName('PMFME (35% Food Subsidy)', 'HR', 'Haryana', 'mr')).toContain('PMFME');
  });
});

describe('re-ask messages say what was not understood (U10)', () => {
  it('names the unread place and the nearest-town prompt', () => {
    expect(placeWordForMessage('village Barkal')).toBe('Barkal');
    expect(HOME_MSG.placeNotFound.en('Barkal')).toMatch(/Barkal/);
    expect(HOME_MSG.placeNotFound.hi('बड़कल')).toMatch(/बड़कल/);
    expect(HOME_MSG.placeNotFound.mr('कागल')).toMatch(/कागल/);
    expect(HOME_MSG.budgetNotFound.en('bahut kam')).toMatch(/bahut kam/);
  });
  it('fuzzy-matches near spellings of real cities, never a far guess', () => {
    expect(fuzzyResolveCity('Lukhnow')?.stateCode).toBe('UP');
    expect(fuzzyResolveCity('Kolhapurr')?.district).toBe('Kolhapur');
    expect(fuzzyResolveCity('Indor')?.stateCode).toBe('MP');
    expect(fuzzyResolveCity('asdfgh')).toBeNull();
    expect(fuzzyResolveCity('village Barkal')).toBeNull();
  });
  it('"I do not know" is recognised in Hindi, Marathi, Hinglish and English', () => {
    for (const t of ['nahi pata', 'पता नहीं', 'माहीत नाही', "I don't know", 'not sure']) expect(UNSURE_RE.test(t)).toBe(true);
    expect(UNSURE_RE.test('Lucknow')).toBe(false);
  });
});

describe('owner answer never silently becomes General (U1, U4)', () => {
  it('understands real answers', () => {
    expect(parseOwnerAnswer('Mahila')).toEqual({ kind: 'matched', category: 'Women-Owned (>=51%)' });
    expect(parseOwnerAnswer('महिला').kind).toBe('matched');
    expect(parseOwnerAnswer('OBC')).toEqual({ kind: 'matched', category: 'OBC' });
    expect(parseOwnerAnswer('SC').kind).toBe('matched');
    expect(parseOwnerAnswer('bachat gat')).toMatchObject({ kind: 'matched', category: 'SHG / FPO / Cooperative' });
    expect(parseOwnerAnswer('general')).toEqual({ kind: 'general' });
    expect(parseOwnerAnswer('सर्वसाधारण')).toEqual({ kind: 'general' });
  });
  it('"do not know" is its own answer, shown as assumed', () => {
    expect(parseOwnerAnswer('nahi pata')).toEqual({ kind: 'unsure' });
    expect(parseOwnerAnswer('माहीत नाही')).toEqual({ kind: 'unsure' });
  });
  it('gibberish is unknown, so the app asks again', () => {
    expect(parseOwnerAnswer('asdfgh')).toEqual({ kind: 'unknown' });
    expect(parseOwnerAnswer('')).toEqual({ kind: 'unknown' });
  });
});
