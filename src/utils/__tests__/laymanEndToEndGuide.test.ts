import { describe, expect, it } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import { getStatePolicy } from '../../data/statePolicies';
import { calculatePolicyStack, generateDprProjections } from '../calculations';
import { buildLaymanEndToEndHandbook } from '../laymanEndToEndGuide';

describe('buildLaymanEndToEndHandbook', () => {
  const baseProfile = DEMO_PRESETS[0].profile;
  const statePolicy = getStatePolicy(baseProfile.stateCode);

  it('includes FSSAI, SPCB, free Udyam, and Whom to Meet details for Agri & Food Processing in Hindi', () => {
    const foodProfile = {
      ...baseProfile,
      sector: 'Agri & Food Processing' as const,
      category: 'Women-Owned (>=51%)' as const,
      district: 'Varanasi',
      stateCode: 'UP',
    };
    const upPolicy = getStatePolicy('UP');
    const stacking = calculatePolicyStack(foodProfile, upPolicy);
    const dpr = generateDprProjections(foodProfile, stacking, upPolicy);

    const handbook = buildLaymanEndToEndHandbook({
      profile: foodProfile,
      statePolicy: upPolicy,
      stacking,
      dpr,
      language: 'hi',
    });

    expect(handbook.effectiveLanguageCode).toBe('hi');
    expect(handbook.documentsBag.some((d) => d.id === 'fssai')).toBe(true);
    expect(handbook.documentsBag.some((d) => d.id === 'spcb')).toBe(true);
    expect(handbook.documentsBag.some((d) => d.id === 'categoryCert')).toBe(true);
    expect(handbook.documentsBag.some((d) => d.id === 'udyam')).toBe(true);

    const deptIds = handbook.departments.map((d) => d.id);
    expect(deptIds).toContain('dic');
    expect(deptIds).toContain('csc');
    expect(deptIds).toContain('bank');
    expect(deptIds).toContain('fssai');
    expect(deptIds).toContain('spcb');
    expect(deptIds).toContain('rseti');

    for (const dep of handbook.departments) {
      expect(dep.whomToMeet.length).toBeGreaterThan(5);
      expect(dep.fullAddressGuidance).toContain('Varanasi');
      expect(dep.documentsToCarry.length).toBeGreaterThanOrEqual(3);
      expect(dep.mapsQueryUrl).toContain('google.com/maps/search');
    }

    expect(handbook.warnings.some((w) => w.id === 'free-udyam')).toBe(true);
    expect(handbook.warnings.some((w) => w.id === 'no-pre-buy')).toBe(true);
    expect(handbook.warnings.some((w) => w.id === 'no-collateral')).toBe(true);
    expect(handbook.copy.spokenIntroPlan).toContain('Varanasi');
  });

  it('gives specific Trading / Retail warning (PMEGP exclusion vs MUDRA) and omits RSETI/SPCB', () => {
    const tradingProfile = {
      ...baseProfile,
      sector: 'Trading / Retail' as const,
      category: 'General' as const,
    };
    const stacking = calculatePolicyStack(tradingProfile, statePolicy);
    const dpr = generateDprProjections(tradingProfile, stacking, statePolicy);

    const handbook = buildLaymanEndToEndHandbook({
      profile: tradingProfile,
      statePolicy,
      stacking,
      dpr,
      language: 'en',
    });

    const deptIds = handbook.departments.map((d) => d.id);
    expect(deptIds).not.toContain('fssai');
    expect(deptIds).not.toContain('spcb');
    expect(deptIds).not.toContain('rseti');
    expect(deptIds).toContain('bank');

    const sectorWarning = handbook.warnings.find((w) => w.id === 'sector-note');
    expect(sectorWarning?.explanation).toContain('MUDRA');
  });

  it('localizes tab labels for regional UI languages (Bengali, Tamil)', () => {
    const stacking = calculatePolicyStack(baseProfile, statePolicy);
    const dpr = generateDprProjections(baseProfile, stacking, statePolicy);

    const bnGuide = buildLaymanEndToEndHandbook({
      profile: baseProfile,
      statePolicy,
      stacking,
      dpr,
      language: 'bn',
    });
    expect(bnGuide.copy.tabs.documents).toContain('কাগজপত্র');

    const taGuide = buildLaymanEndToEndHandbook({
      profile: baseProfile,
      statePolicy,
      stacking,
      dpr,
      language: 'ta',
    });
    expect(taGuide.copy.tabs.offices).toContain('எங்கு');
  });

  it('provides full end-to-end layman guide copy, steps, docs, warnings, and offices in all 11 core languages', async () => {
    const { FULL_UI_LANGUAGES } = await import('../../data/languages');
    const stacking = calculatePolicyStack(baseProfile, statePolicy);
    const dpr = generateDprProjections(baseProfile, stacking, statePolicy);
    const enGuide = buildLaymanEndToEndHandbook({
      profile: baseProfile,
      statePolicy,
      stacking,
      dpr,
      language: 'en',
    });

    for (const lang of FULL_UI_LANGUAGES) {
      const guide = buildLaymanEndToEndHandbook({
        profile: baseProfile,
        statePolicy,
        stacking,
        dpr,
        language: lang,
      });

      expect(guide.effectiveLanguageCode).toBe(lang);
      expect(guide.chronologicalSteps.length).toBe(6);
      expect(guide.warnings.length).toBeGreaterThanOrEqual(5);
      expect(guide.documentsBag.length).toBeGreaterThanOrEqual(8);
      expect(guide.copy.spokenIntroPlan.length).toBeGreaterThan(20);

      if (lang !== 'en') {
        expect(guide.copy.headers.stepOrderTitle).not.toBe(enGuide.copy.headers.stepOrderTitle);
        expect(guide.chronologicalSteps[0].title).not.toBe(enGuide.chronologicalSteps[0].title);
        expect(guide.warnings[0].title).not.toBe(enGuide.warnings[0].title);
        expect(guide.documentsBag[0].title).not.toBe(enGuide.documentsBag[0].title);
        expect(guide.departments[0].officeName).not.toBe(enGuide.departments[0].officeName);
      }
    }
  });
});
