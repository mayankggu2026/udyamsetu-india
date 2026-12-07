import { describe, expect, it } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import { parseProfileVoiceCommand } from '../voiceProfileParser';
import { detectVoiceNavigationTarget } from '../voiceNavigation';

describe('parseProfileVoiceCommand — Multilingual & Voice Parameter Extraction', () => {
  const baseProfile = DEMO_PRESETS[0].profile;

  it('parses crore and lakh financial figures accurately', () => {
    const res = parseProfileVoiceCommand(
      'Set annual turnover to 1.2 crore, fixed capex 45 lakhs, working capital 12 lacs, loan tenure 8 years, interest rate 9.5 percent',
      baseProfile
    );

    expect(res.matchedAny).toBe(true);
    expect(res.updatedProfile.projectedYear1SalesLakhs).toBe(120);
    expect(res.updatedProfile.fixedCapexLakhs).toBe(45);
    expect(res.updatedProfile.workingCapitalLakhs).toBe(12);
    expect(res.updatedProfile.loanTenureYears).toBe(8);
    expect(res.updatedProfile.interestRatePercent).toBe(9.5);
  });

  it('parses Indian state, sector, tier, category, and zone combinations', () => {
    const res = parseProfileVoiceCommand(
      'Tamil Nadu women owned rural textiles small enterprise',
      baseProfile
    );

    expect(res.matchedAny).toBe(true);
    expect(res.updatedProfile.stateCode).toBe('TN');
    expect(res.updatedProfile.category).toBe('Women-Owned (>=51%)');
    expect(res.updatedProfile.zone).toBe('Rural');
    expect(res.updatedProfile.sector).toBe('Textiles & Apparel');
    expect(res.updatedProfile.tier).toBe('Small');
  });

  it('prevents false-positive substring matches on "it", "sc", and "st" inside normal English words', () => {
    const cleanStart = {
      ...baseProfile,
      sector: 'Manufacturing' as const,
      category: 'General' as const,
    };
    const res = parseProfileVoiceCommand(
      'Set up fastest unit list for visit and cost check',
      cleanStart
    );

    expect(res.updatedProfile.sector).toBe('Manufacturing');
    expect(res.updatedProfile.category).toBe('General');
    expect(res.matchedAny).toBe(false);
  });

  it('supports Hindi / Hinglish terms and clamps out-of-range numbers safely', () => {
    const res = parseProfileVoiceCommand(
      'महाराष्ट्र महिला खाद्य उद्योग टर्नओवर 50000 लाख',
      baseProfile
    );

    expect(res.matchedAny).toBe(true);
    expect(res.updatedProfile.stateCode).toBe('MH');
    expect(res.updatedProfile.category).toBe('Women-Owned (>=51%)');
    expect(res.updatedProfile.sector).toBe('Agri & Food Processing');
    expect(res.updatedProfile.projectedYear1SalesLakhs).toBe(2500);
  });

  it('extracts business name and district from natural voice commands', () => {
    const res = parseProfileVoiceCommand(
      'Business name is Annapurna Spices in Nashik district, Maharashtra',
      baseProfile
    );

    expect(res.matchedAny).toBe(true);
    expect(res.updatedProfile.enterpriseName).toBe('Annapurna Spices');
    expect(res.updatedProfile.district).toBe('Nashik');
    expect(res.updatedProfile.stateCode).toBe('MH');
  });

  it('normalizes Hindi and English spoken number words and common rural MSME terms', () => {
    const hiRes = parseProfileVoiceCommand('आटा चक्की निवेश पच्चीस लाख', baseProfile);
    expect(hiRes.updatedProfile.sector).toBe('Agri & Food Processing');
    expect(hiRes.updatedProfile.fixedCapexLakhs).toBe(25);

    const enRes = parseProfileVoiceCommand('turnover twenty five lakh', baseProfile);
    expect(enRes.updatedProfile.projectedYear1SalesLakhs).toBe(25);
  });
});

describe('detectVoiceNavigationTarget — Voice Module Navigation', () => {
  it('detects navigation commands across all 6 steps', () => {
    expect(detectVoiceNavigationTarget('Open Step 1 Idea and Setup')?.module).toBe('idea');
    expect(detectVoiceNavigationTarget('Go to subsidy stacker')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('Show Bankable DPR')?.module).toBe('dpr');
    expect(detectVoiceNavigationTarget('Open compliance audit')?.module).toBe('compliance');
    expect(detectVoiceNavigationTarget('Take me to legal shield and nearby offices')?.module).toBe('legal');
    expect(detectVoiceNavigationTarget('Switch to policy radar')?.module).toBe('radar');
  });

  it('does not navigate on general advisory questions', () => {
    expect(detectVoiceNavigationTarget('How much CGTMSE cover do I get for food processing?')).toBeNull();
  });
});


// Round 3 (R3-11): contradictory or absurd budgets are refused or asked again, never silently read.
import { interpretBudget as interpretBudgetR3 } from '../guidedFlowHelpers';
describe('round 3 budget edge cases', () => {
  it('1 arab is not 1 lakh', () => {
    const r = interpretBudgetR3('1 arab');
    expect(r.kind === 'amount' ? r.lakhs : 0).toBeGreaterThan(5000);
  });
  it.each(['10 lakh 5 crore', '3 lakh 5 lakh'])('"%s" is contradictory, so no amount is taken', (q) => {
    expect(interpretBudgetR3(q).kind).toBe('none');
  });
  it.each(['सव्वा लाख', 'savva lakh', 'sava lakh', 'सवा लाख'])('"%s" is 1.25 lakh', (q) => {
    expect(interpretBudgetR3(q)).toEqual({ kind: 'amount', lakhs: 1.25 });
  });
  it.each(['5000', '2000'])('bare "%s" is not offered as lakh or crore', (q) => {
    expect(interpretBudgetR3(q).kind).toBe('none');
  });
  it('legitimate compound amounts still work', () => {
    expect(interpretBudgetR3('2 lakh 50 hazar')).toEqual({ kind: 'amount', lakhs: 2.5 });
    expect(interpretBudgetR3('5 lakh aur 20 hazar')).toEqual({ kind: 'amount', lakhs: 5.2 });
    expect(interpretBudgetR3('25 lakh')).toEqual({ kind: 'amount', lakhs: 25 });
  });
});
