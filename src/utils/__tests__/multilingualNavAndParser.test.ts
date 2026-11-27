import { describe, expect, it } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import {
  FULL_UI_LANGUAGES,
  getLanguageInfo,
  getUiStrings,
  resolveLanguageSupport,
  SUPPORTED_LANGUAGES,
} from '../../data/languages';
import { detectVoiceConfirmation, detectVoiceNavigationTarget } from '../voiceNavigation';
import { normalizeIndicDigits, parseProfileVoiceCommand } from '../voiceProfileParser';

describe('Multilingual Voice Navigation across Indian Language Families', () => {
  it('routes Indo-Aryan Devanagari (Hindi & Marathi) voice navigation commands', () => {
    expect(detectVoiceNavigationTarget('सब्सिडी खोलो')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('डीपीआर दिखाओ')?.module).toBe('dpr');
    expect(detectVoiceNavigationTarget('अनुपालन ऑडिट खोलो')?.module).toBe('compliance');
    expect(detectVoiceNavigationTarget('कानूनी आरबीआई खोलो')?.module).toBe('legal');
    expect(detectVoiceNavigationTarget('कागदपत्र ऑडिट उघडा')?.module).toBe('compliance');
  });

  it('routes Dravidian (Tamil, Telugu, Kannada, Malayalam) voice navigation commands', () => {
    expect(detectVoiceNavigationTarget('மானியம் திற')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('సబ్సిడీ తెరువు')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('ನೀತಿ ರೇಡಾರ್ ತೋರಿಸಿ')?.module).toBe('radar');
    expect(detectVoiceNavigationTarget('ആശയം തുറക്കൂ')?.module).toBe('idea');
  });

  it('routes Eastern (Bengali, Odia), Western (Gujarati), and Gurmukhi (Punjabi) commands', () => {
    expect(detectVoiceNavigationTarget('ভর্তুকি খোলো')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('ସବସିଡି ଖୋଲନ୍ତୁ')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('સબસિડી ખોલો')?.module).toBe('stacker');
    expect(detectVoiceNavigationTarget('ਸਬਸਿਡੀ ਖੋਲ੍ਹੋ')?.module).toBe('stacker');
  });

  it('detects affirmative and negative confirmation in vernacular scripts and Hinglish', () => {
    expect(detectVoiceConfirmation('हाँ सही है')).toBe('confirm');
    expect(detectVoiceConfirmation('haan')).toBe('confirm');
    expect(detectVoiceConfirmation('ஆமாம்')).toBe('confirm');
    expect(detectVoiceConfirmation('হ্যাঁ')).toBe('confirm');
    expect(detectVoiceConfirmation('नहीं बदलो')).toBe('reject');
    expect(detectVoiceConfirmation('இல்லை')).toBe('reject');
    expect(detectVoiceConfirmation('না')).toBe('reject');
  });
});

describe('Indic Numeral Normalization & Multilingual Profile Parsing', () => {
  const baseProfile = DEMO_PRESETS[0].profile;

  it('normalizes Devanagari, Bengali, Gujarati, Punjabi, Odia, and Tamil digits to ASCII', () => {
    expect(normalizeIndicDigits('२५')).toBe('25');
    expect(normalizeIndicDigits('৪৫')).toBe('45');
    expect(normalizeIndicDigits('૩૦')).toBe('30');
    expect(normalizeIndicDigits('௨௫')).toBe('25');
    expect(normalizeIndicDigits('୧୫')).toBe('15');
  });

  it('parses Devanagari and Tamil investment figures and state names', () => {
    const hi = parseProfileVoiceCommand('निवेश २५ लाख महाराष्ट्र', baseProfile);
    expect(hi.matchedAny).toBe(true);
    expect(hi.updatedProfile.fixedCapexLakhs).toBe(25);
    expect(hi.updatedProfile.stateCode).toBe('MH');

    const ta = parseProfileVoiceCommand('முதலீடு 30 லட்சம் தமிழ்நாடு', baseProfile);
    expect(ta.matchedAny).toBe(true);
    expect(ta.updatedProfile.fixedCapexLakhs).toBe(30);
    expect(ta.updatedProfile.stateCode).toBe('TN');
  });
});

describe('Centralized Translation Dictionary & Honest Fallback Mapping', () => {
  it('provides non-empty centralized UI strings across Steps 01-06 and Simple Mode for all 11 full languages', () => {
    const criticalKeys = [
      'simpleVoiceMode',
      'ideaTab',
      'stackerTab',
      'dprTab',
      'complianceTab',
      'legalTab',
      'radarTab',
      'step1Heading',
      'step2Heading',
      'step3Heading',
      'step4Heading',
      'step5Heading',
      'step6Heading',
      'fullAiTag',
      'quickEstimateTag',
      'simpleQ1',
      'simpleQ5',
      'simpleSummaryTitle',
    ] as const;

    for (const code of FULL_UI_LANGUAGES) {
      const ui = getUiStrings(code);
      const info = getLanguageInfo(code);
      expect(info.supportLevel).toBe('full');
      for (const key of criticalKeys) {
        expect(ui[key].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('maps remaining Eighth Schedule fallback languages to a regional language (never silently English) with explicit UI note', () => {
    const fallbackLanguages = SUPPORTED_LANGUAGES.filter((l) => l.supportLevel === 'fallback');
    expect(fallbackLanguages.length).toBe(12);

    for (const lang of fallbackLanguages) {
      const resolved = resolveLanguageSupport(lang.code);
      expect(resolved.isFallback).toBe(true);
      expect(resolved.effective.code).not.toBe('en');
      expect(FULL_UI_LANGUAGES).toContain(resolved.effective.code);
      expect(resolved.fallbackNotice).toBeTruthy();
      expect(resolved.fallbackNotice).toContain(lang.nativeName);
    }
  });
});
