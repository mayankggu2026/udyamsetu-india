import { describe, expect, it } from 'vitest';
import { FULL_UI_LANGUAGES } from '../../data/languages';
import {
  buildLocalizedRuleBasedAdvisory,
  detectTextScriptLanguage,
  resolveEffectiveAdvisoryLanguage,
} from '../advisoryLanguage';
import { getVoiceAdvisorStrings } from '../voiceAdvisorLocalization';

describe('advisoryLanguage — Hindi & Indic question detection and localized fallbacks', () => {
  it('detects Devanagari Hindi and Hinglish queries even when UI language is English', () => {
    const devanagari = detectTextScriptLanguage('उत्तर प्रदेश में फूड प्रोसेसिंग के लिए कौन से दस्तावेज़ चाहिए?');
    expect(devanagari?.code).toBe('hi');
    expect(devanagari?.speechLang).toBe('hi-IN');

    const hinglish = resolveEffectiveAdvisoryLanguage({
      question: 'UP me subsidy kaise milega aur kya dastavez chahiye?',
      languageCode: 'en',
      languageName: 'English',
    });
    expect(hinglish.code).toBe('hi');
    expect(hinglish.name).toBe('Hindi');
  });

  it('preserves explicitly selected non-English language even on English/mixed queries', () => {
    const res = resolveEffectiveAdvisoryLanguage({
      question: 'What documents do I need for PMEGP?',
      languageCode: 'hi',
      languageName: 'Hindi',
      nativeName: 'हिन्दी',
      script: 'Devanagari',
    });
    expect(res.code).toBe('hi');
    expect(res.name).toBe('Hindi');
    expect(res.speechLang).toBe('hi-IN');
  });

  it('generates Devanagari Hindi deterministic fallback advisory for Hindi queries', () => {
    const reply = buildLocalizedRuleBasedAdvisory({
      question: 'उत्तर प्रदेश में बिज़नेस शुरू करने के लिए कौन से दस्तावेज़ चाहिए?',
      languageCode: 'en',
      languageName: 'English',
      profile: {
        stateCode: 'UP',
        tier: 'Micro',
        sector: 'Agri & Food Processing',
        category: 'General',
      },
      statePolicy: {
        code: 'UP',
        name: 'Uttar Pradesh',
        policyName: 'UP MSME Policy',
        nodalAgency: 'DIC Uttar Pradesh',
      },
    });
    expect(reply).toMatch(/[\u0900-\u097F]/);
    expect(reply).toContain('Udyam');
  });

  it('provides localized voice advisor UI and quick prompts for all 11 full languages', () => {
    for (const lang of FULL_UI_LANGUAGES) {
      const strings = getVoiceAdvisorStrings(lang);
      const prompts = strings.quickPrompts('Agri & Food Processing', 'Uttar Pradesh');
      expect(strings.title.trim().length).toBeGreaterThan(3);
      expect(prompts).toHaveLength(4);
      prompts.forEach((p) => expect(p.trim().length).toBeGreaterThan(10));
    }

    const hiStrings = getVoiceAdvisorStrings('hi');
    expect(hiStrings.title).toMatch(/[\u0900-\u097F]/);
    expect(hiStrings.quickPrompts('Agri & Food Processing', 'Uttar Pradesh')[0]).toMatch(/[\u0900-\u097F]/);
  });
});
