import { describe, expect, it } from 'vitest';
import { getStatePolicy } from '../../data/statePolicies';
import { EnterpriseProfile } from '../../types/msme';
import {
  buildChecklistSpeechText,
  buildPersonalizedChecklist,
  getChecklistSubmoduleCopy,
  getStateSpcbName,
} from '../personalizedChecklist';

const baseProfile: EnterpriseProfile = {
  enterpriseName: 'Awadh Millet Mill',
  promoterName: 'Sunita Devi',
  stateCode: 'UP',
  district: 'Barabanki',
  zone: 'Rural',
  category: 'Women-Owned (>=51%)',
  tier: 'Micro',
  sector: 'Agri & Food Processing',
  fixedCapexLakhs: 18,
  workingCapitalLakhs: 4,
  projectedYear1SalesLakhs: 45,
  loanTenureYears: 7,
  interestRatePercent: 10.5,
  existingUdyamNumber: 'UDYAM-UP-10-0011223',
  existingGstin: '',
};

describe('personalizedChecklist utility', () => {
  it('resolves exact State Pollution Control Board names and special-category GST thresholds', () => {
    const up = getStatePolicy('UP');
    const mh = getStatePolicy('MH');
    const as = getStatePolicy('AS');

    expect(getStateSpcbName(up)).toContain('UPPCB');
    expect(getStateSpcbName(mh)).toContain('MPCB');
    expect(getStateSpcbName(as)).toContain('Assam');

    const assamServiceReport = buildPersonalizedChecklist({
      profile: {
        ...baseProfile,
        stateCode: 'AS',
        sector: 'Services',
        projectedYear1SalesLakhs: 12,
        fixedCapexLakhs: 5,
      },
      statePolicy: as,
      entityType: 'Proprietorship',
      language: 'en',
    });

    expect(assamServiceReport.isSpecialCategoryGstState).toBe(true);
    expect(assamServiceReport.gstThresholdNote).toContain('₹10L/year');
    expect(assamServiceReport.gstMandatoryForUnit).toBe(true);
  });

  it('includes mandatory Women/Category identity proofs and entity-specific MCA incorporation filings', () => {
    const mh = getStatePolicy('MH');
    const pvtReport = buildPersonalizedChecklist({
      profile: {
        ...baseProfile,
        stateCode: 'MH',
        zone: 'Industrial Park',
        category: 'SC',
      },
      statePolicy: mh,
      entityType: 'Private Limited Company',
      language: 'en',
    });

    const identityItems = pvtReport.sections.find((s) => s.id === 'identity_kyc')?.items ?? [];
    const regItems = pvtReport.sections.find((s) => s.id === 'business_registration')?.items ?? [];

    expect(identityItems.some((i) => i.title.includes('Scheduled Caste (SC)') && i.obligation === 'mandatory')).toBe(true);
    expect(identityItems.some((i) => i.title.includes(mh.industrialParkName) && i.obligation === 'mandatory')).toBe(true);
    expect(regItems.some((i) => i.title.includes('MCA COI, MOA, AOA') && i.obligation === 'mandatory')).toBe(true);
    expect(regItems.some((i) => i.title.includes(mh.name) && i.obligation === 'mandatory')).toBe(true);
  });

  it('tailors sector-mandatory licenses and marks FSSAI State License when sales exceed ₹12L', () => {
    const up = getStatePolicy('UP');
    const foodReport = buildPersonalizedChecklist({
      profile: baseProfile,
      statePolicy: up,
      entityType: 'Proprietorship',
      language: 'en',
    });

    const foodPermits = foodReport.sections.find((s) => s.id === 'sector_permit')?.items ?? [];
    const fssai = foodPermits.find((i) => i.id === 'sec-fssai');
    const spcb = foodPermits.find((i) => i.id === 'permit-spcb');
    expect(fssai?.obligation).toBe('mandatory');
    expect(fssai?.title).toContain('State Food License');
    expect(spcb?.obligation).toBe('mandatory');

    const servicesReport = buildPersonalizedChecklist({
      profile: {
        ...baseProfile,
        sector: 'Services',
        category: 'General',
        projectedYear1SalesLakhs: 10,
      },
      statePolicy: up,
      entityType: 'Proprietorship',
      language: 'en',
    });
    const servicePermits = servicesReport.sections.find((s) => s.id === 'sector_permit')?.items ?? [];
    expect(servicePermits.find((i) => i.id === 'permit-spcb')?.obligation).toBe('conditional');
    expect(servicePermits.some((i) => i.id === 'sec-fssai')).toBe(false);
  });

  it('tracks live docStatusMap readiness counts and generates bilingual speech summaries', () => {
    const up = getStatePolicy('UP');
    const report = buildPersonalizedChecklist({
      profile: baseProfile,
      statePolicy: up,
      entityType: 'Proprietorship',
      language: 'hi',
      docStatusMap: {
        aadhaar: 'approved',
        pan: 'approved',
        udyam: 'approved',
      },
    });

    expect(report.counts.readyCount).toBeGreaterThanOrEqual(3);
    expect(report.counts.pendingMandatoryCount).toBe(
      report.counts.mandatoryTotal -
        report.sections
          .flatMap((s) => s.items)
          .filter((i) => i.obligation === 'mandatory' && i.status === 'approved').length
    );

    const hiCopy = getChecklistSubmoduleCopy('hi');
    expect(hiCopy.obligations.mandatory).toContain('अनिवार्य');

    const speech = buildChecklistSpeechText(report, baseProfile, 'Proprietorship', 'hi');
    expect(speech).toContain('Uttar Pradesh');
    expect(speech).toContain('अनिवार्य');
  });

  it('generates localized checklist copy, items, speech text, and Unicode A4 print payload across all 11 core languages', async () => {
    const { FULL_UI_LANGUAGES } = await import('../../data/languages');
    const { buildPersonalizedChecklistPrintablePayload } = await import('../personalizedChecklist');
    const { escapeHtml } = await import('../printablePdf');
    const up = getStatePolicy('UP');
    const enCopy = getChecklistSubmoduleCopy('en');
    const enReport = buildPersonalizedChecklist({
      profile: baseProfile,
      statePolicy: up,
      entityType: 'Proprietorship',
      language: 'en',
    });

    for (const lang of FULL_UI_LANGUAGES) {
      const copy = getChecklistSubmoduleCopy(lang);
      const report = buildPersonalizedChecklist({
        profile: baseProfile,
        statePolicy: up,
        entityType: 'Proprietorship',
        language: lang,
      });
      const speech = buildChecklistSpeechText(report, baseProfile, 'Proprietorship', lang);
      const printable = buildPersonalizedChecklistPrintablePayload({
        report,
        profile: baseProfile,
        statePolicy: up,
        entityType: 'Proprietorship',
        score: 80,
        language: lang,
      });

      expect(copy.submoduleTitle.length).toBeGreaterThan(4);
      expect(report.sections.length).toBe(4);
      expect(speech.length).toBeGreaterThan(20);
      expect(printable.bodyHtml).toContain(escapeHtml(report.sections[0].title));

      if (lang !== 'en') {
        expect(copy.submoduleTitle).not.toBe(enCopy.submoduleTitle);
        expect(copy.obligations.mandatory).not.toBe(enCopy.obligations.mandatory);
        expect(report.sections[0].title).not.toBe(enReport.sections[0].title);
        expect(report.sections[0].items[0].title).not.toBe(enReport.sections[0].items[0].title);
      }
    }
  });
});
