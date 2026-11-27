import { describe, expect, it } from 'vitest';
import { getStatePolicy } from '../../data/statePolicies';
import { EnterpriseProfile } from '../../types/msme';
import {
  calculatePolicyStack,
  computeSubsidyOptimizations,
  generateDprProjections,
} from '../calculations';

const BASE_MICRO_PROFILE: EnterpriseProfile = {
  enterpriseName: 'Sahyadri Agro Foods',
  promoterName: 'Asha Kulkarni',
  stateCode: 'MH',
  district: 'Nashik',
  zone: 'Rural',
  category: 'Women-Owned (>=51%)',
  tier: 'Micro',
  sector: 'Manufacturing',
  fixedCapexLakhs: 25,
  workingCapitalLakhs: 5,
  projectedYear1SalesLakhs: 80,
  loanTenureYears: 7,
  interestRatePercent: 10.5,
  existingUdyamNumber: 'UDYAM-MH-18-0045120',
  existingGstin: '',
};

describe('calculatePolicyStack — Indian MSME Subsidy Stacking Rules', () => {
  it('enforces single-capital-grant rule between PMEGP and State CIS without double-dipping', () => {
    const mh = getStatePolicy('MH');
    const result = calculatePolicyStack(BASE_MICRO_PROFILE, mh);

    // Total Project Cost = 25 + 5 = 30L; Rural + Special Category = 35% PMEGP = 10.50L
    expect(result.centralCapitalSubsidyLakhs).toBe(10.5);
    expect(result.effectiveCapitalSubsidyLakhs).toBe(
      Math.max(result.centralCapitalSubsidyLakhs, result.stateCapitalSubsidyLakhs)
    );
    expect(result.conflictNotices.length).toBeGreaterThanOrEqual(1);

    const stackedCapitalItems = result.breakdown.filter(
      (b) => b.benefitCategory === 'Capital Grant' && b.status === 'Stacked'
    );
    expect(stackedCapitalItems).toHaveLength(1);
  });

  it('applies 35% PMEGP rate for Special Rural vs 15% for General Urban', () => {
    const gj = getStatePolicy('GJ');
    const specialRural = calculatePolicyStack(
      {
        ...BASE_MICRO_PROFILE,
        stateCode: 'GJ',
        sector: 'Manufacturing',
        zone: 'Rural',
        category: 'Women-Owned (>=51%)',
        fixedCapexLakhs: 30,
        workingCapitalLakhs: 10,
      },
      gj
    );
    const generalUrban = calculatePolicyStack(
      {
        ...BASE_MICRO_PROFILE,
        stateCode: 'GJ',
        sector: 'Manufacturing',
        zone: 'Urban / Metro',
        category: 'General',
        fixedCapexLakhs: 30,
        workingCapitalLakhs: 10,
      },
      gj
    );

    expect(specialRural.centralCapitalSubsidyLakhs).toBe(14); // 35% of 40L
    expect(generalUrban.centralCapitalSubsidyLakhs).toBe(6); // 15% of 40L
  });

  it('enforces 20L PMEGP cap on Services & Trading vs 50L cap on Manufacturing', () => {
    const tn = getStatePolicy('TN');
    const services = calculatePolicyStack(
      {
        ...BASE_MICRO_PROFILE,
        stateCode: 'TN',
        sector: 'Services',
        zone: 'Rural',
        category: 'SC',
        fixedCapexLakhs: 30,
        workingCapitalLakhs: 10,
      },
      tn
    );
    expect(services.centralCapitalSubsidyLakhs).toBe(7); // 35% of 20L cap
  });

  it('assigns 85% CGTMSE cover for Women/SC/ST and disables CGTMSE fee for Medium tier', () => {
    const mh = getStatePolicy('MH');
    const womenMicro = calculatePolicyStack(BASE_MICRO_PROFILE, mh);
    expect(womenMicro.cgtmseCoveragePercent).toBe(85);
    expect(womenMicro.cgtmseAnnualFeeInr).toBeGreaterThan(0);

    const mediumUnit = calculatePolicyStack(
      {
        ...BASE_MICRO_PROFILE,
        tier: 'Medium',
        category: 'General',
        fixedCapexLakhs: 300,
        workingCapitalLakhs: 80,
      },
      mh
    );
    expect(mediumUnit.cgtmseAnnualFeeInr).toBe(0);
    expect(mediumUnit.breakdown.some((b) => b.id === 'cgtmse-cover')).toBe(false);
  });

  it('applies UNNATI 2024 / NCSS regional capital grant in North-East and J&K when Capex >= 25L', () => {
    const asPolicy = getStatePolicy('AS');
    const assamUnit = calculatePolicyStack(
      {
        ...BASE_MICRO_PROFILE,
        stateCode: 'AS',
        zone: 'North-East / Hill Region',
        fixedCapexLakhs: 40,
      },
      asPolicy
    );
    expect(assamUnit.effectiveCapitalSubsidyLakhs).toBeGreaterThan(0);
    expect(assamUnit.stateCapitalSubsidyLakhs).toBe(0);
    expect(assamUnit.cgtmseCoveragePercent).toBe(85);
  });

  it('generates higher-benefit optimization recommendations for General Urban units', () => {
    const ka = getStatePolicy('KA');
    const urbanGeneralProfile: EnterpriseProfile = {
      ...BASE_MICRO_PROFILE,
      stateCode: 'KA',
      zone: 'Urban / Metro',
      category: 'General',
      tier: 'Small',
      fixedCapexLakhs: 40,
    };
    const current = calculatePolicyStack(urbanGeneralProfile, ka);
    const opts = computeSubsidyOptimizations(urbanGeneralProfile, ka, current);
    expect(opts.length).toBeGreaterThan(0);
    expect(opts[0].newTotalBenefitLakhs).toBeGreaterThan(current.totalCombinedBenefitLakhs);
  });
});

describe('generateDprProjections — Bankable DPR & Nayak Committee Math', () => {
  it('computes exact Nayak Committee 25% total / 20% bank / 5% margin Working Capital norms', () => {
    const mh = getStatePolicy('MH');
    const stack = calculatePolicyStack(BASE_MICRO_PROFILE, mh);
    const dpr = generateDprProjections(BASE_MICRO_PROFILE, stack, mh);

    expect(dpr.nayakTotalWcLakhs).toBe(20); // 25% of 80L
    expect(dpr.nayakBankLimitLakhs).toBe(16); // 20% of 80L
    expect(dpr.nayakPromoterMarginLakhs).toBe(4); // 5% of 80L
    expect(dpr.years).toHaveLength(5);
  });

  it('amortizes term loan monotonically and improves Year-1 DSCR when tenure increases', () => {
    const up = getStatePolicy('UP');
    const shortTenureProfile: EnterpriseProfile = {
      ...BASE_MICRO_PROFILE,
      stateCode: 'UP',
      loanTenureYears: 3,
      fixedCapexLakhs: 45,
    };
    const longTenureProfile: EnterpriseProfile = {
      ...shortTenureProfile,
      loanTenureYears: 8,
    };

    const shortDpr = generateDprProjections(
      shortTenureProfile,
      calculatePolicyStack(shortTenureProfile, up),
      up
    );
    const longDpr = generateDprProjections(
      longTenureProfile,
      calculatePolicyStack(longTenureProfile, up),
      up
    );

    expect(longDpr.years[0].dscr).toBeGreaterThan(shortDpr.years[0].dscr);
    expect(shortDpr.years[2].closingTermLoanLakhs).toBe(0);
    expect(longDpr.years[4].closingTermLoanLakhs).toBeLessThan(longDpr.years[0].closingTermLoanLakhs);
  });
});
