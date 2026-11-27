import { describe, expect, it } from 'vitest';
import { getStatePolicy } from '../../data/statePolicies';
import { EnterpriseProfile } from '../../types/msme';
import {
  buildDocStatusSpeechSummary,
  buildVisualDocumentStatusNodes,
  deriveInitialDocStatusMap,
  DocApprovalStatus,
  getDocStatusLocalizedCopy,
  getEffectiveNodeStatus,
  NEXT_DOC_STATUS,
  summarizeDocStatusCounts,
} from '../documentStatusMap';

const baseProfile: EnterpriseProfile = {
  enterpriseName: 'Kashi Spice Mill',
  promoterName: 'Ramesh Kumar',
  stateCode: 'UP',
  district: 'Varanasi',
  zone: 'Rural',
  category: 'OBC',
  tier: 'Micro',
  sector: 'Agri & Food Processing',
  fixedCapexLakhs: 15,
  workingCapitalLakhs: 3,
  projectedYear1SalesLakhs: 40,
  loanTenureYears: 7,
  interestRatePercent: 10.5,
  existingUdyamNumber: '',
  existingGstin: '',
};

describe('documentStatusMap utility', () => {
  it('includes food & factory NOCs (FSSAI + SPCB) for Agri & Food Processing and omits them for Trading / Retail', () => {
    const up = getStatePolicy('UP');
    const foodNodes = buildVisualDocumentStatusNodes({
      profile: baseProfile,
      statePolicy: up,
      language: 'en',
    });
    const foodIds = foodNodes.map((n) => n.id);
    expect(foodIds).toContain('fssai');
    expect(foodIds).toContain('spcb');
    expect(foodIds).toContain('categoryCert');
    expect(foodNodes.find((n) => n.id === 'spcb')?.whereToSubmit).toContain('Uttar Pradesh');

    const tradingNodes = buildVisualDocumentStatusNodes({
      profile: {
        ...baseProfile,
        sector: 'Trading / Retail',
        category: 'General',
      },
      statePolicy: up,
      language: 'en',
    });
    const tradingIds = tradingNodes.map((n) => n.id);
    expect(tradingIds).not.toContain('fssai');
    expect(tradingIds).not.toContain('spcb');
    expect(tradingIds).not.toContain('categoryCert');
    expect(tradingIds).toContain('udyam');
    expect(tradingIds).toContain('shopAct');
  });

  it('auto-promotes Udyam & GSTIN to approved when present on profile and migrates legacy checked map', () => {
    const derived = deriveInitialDocStatusMap(
      {
        ...baseProfile,
        existingUdyamNumber: 'UDYAM-UP-75-0012345',
        existingGstin: '09AABCU9603R1ZM',
      },
      { placeProof: 'submitted' },
      { aadhaar: true, pan: false }
    );

    expect(derived.udyam).toBe('approved');
    expect(derived.gstin).toBe('approved');
    expect(derived.placeProof).toBe('submitted');
    expect(derived.aadhaar).toBe('approved');
    expect(derived.pan).toBeUndefined();
  });

  it('cycles statuses cleanly across Pending -> Submitted -> Approved -> Pending', () => {
    expect(NEXT_DOC_STATUS.pending).toBe('submitted');
    expect(NEXT_DOC_STATUS.submitted).toBe('approved');
    expect(NEXT_DOC_STATUS.approved).toBe('pending');
  });

  it('calculates approved, submitted, pending counts and readiness percentage accurately', () => {
    const mh = getStatePolicy('MH');
    const nodes = buildVisualDocumentStatusNodes({
      profile: {
        ...baseProfile,
        stateCode: 'MH',
        sector: 'Services',
        category: 'General',
      },
      statePolicy: mh,
      language: 'en',
    });

    const statusMap: Record<string, DocApprovalStatus> = {
      aadhaar: 'approved',
      pan: 'approved',
      bankPassbook: 'submitted',
    };

    const counts = summarizeDocStatusCounts(nodes, statusMap);
    expect(counts.total).toBe(nodes.length);
    expect(counts.approved).toBe(2);
    expect(counts.submitted).toBe(1);
    expect(counts.pending).toBe(nodes.length - 3);
    // weighted = 2 + 0.5 = 2.5
    expect(counts.readinessPercent).toBe(Math.round((2.5 / nodes.length) * 100));
    expect(getEffectiveNodeStatus(nodes[0], statusMap)).toBe('approved');
  });

  it('provides localized status labels and voice summary across Hindi, Bengali, and Tamil', () => {
    const tn = getStatePolicy('TN');
    const hiCopy = getDocStatusLocalizedCopy('hi');
    const bnCopy = getDocStatusLocalizedCopy('bn');
    const taCopy = getDocStatusLocalizedCopy('ta');

    expect(hiCopy.statuses.approved).toContain('मंज़ूर');
    expect(bnCopy.statuses.submitted).toContain('জমা');
    expect(taCopy.statuses.pending).toContain('நிலுவையில்');

    const hiNodes = buildVisualDocumentStatusNodes({
      profile: baseProfile,
      statePolicy: tn,
      language: 'hi',
    });
    const speech = buildDocStatusSpeechSummary({
      nodes: hiNodes,
      statusMap: { aadhaar: 'approved', udyam: 'submitted' },
      profile: baseProfile,
      statePolicy: tn,
      language: 'hi',
    });
    expect(speech).toContain('1 मंज़ूर');
    expect(speech).toContain('1 जमा');
    expect(speech).toContain('Tamil Nadu');
  });

  it('provides complete localized document map tiles, stage titles, and speech summaries across all 11 core languages', async () => {
    const { FULL_UI_LANGUAGES } = await import('../../data/languages');
    const up = getStatePolicy('UP');
    const enCopy = getDocStatusLocalizedCopy('en');
    const enNodes = buildVisualDocumentStatusNodes({ profile: baseProfile, statePolicy: up, language: 'en' });

    for (const lang of FULL_UI_LANGUAGES) {
      const copy = getDocStatusLocalizedCopy(lang);
      const nodes = buildVisualDocumentStatusNodes({ profile: baseProfile, statePolicy: up, language: lang });
      const summary = buildDocStatusSpeechSummary({
        nodes,
        statusMap: { aadhaar: 'approved', udyam: 'submitted' },
        profile: baseProfile,
        statePolicy: up,
        language: lang,
      });

      expect(copy.mapTitle.length).toBeGreaterThan(3);
      expect(copy.tapTileHint.length).toBeGreaterThan(5);
      expect(nodes.length).toBe(enNodes.length);
      expect(summary.length).toBeGreaterThan(15);

      if (lang !== 'en') {
        expect(copy.mapTitle).not.toBe(enCopy.mapTitle);
        expect(copy.statuses.approved).not.toBe(enCopy.statuses.approved);
        expect(nodes[0].shortLabel).not.toBe(enNodes[0].shortLabel);
      }
    }
  });
});
