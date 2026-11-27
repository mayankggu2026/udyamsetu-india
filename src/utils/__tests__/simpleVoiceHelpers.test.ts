import { describe, expect, it } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import { FULL_UI_LANGUAGES, getUiStrings } from '../../data/languages';
import {
  buildLocalizedConfirmSpeech,
  buildLocalizedSummarySpeech,
  formatLocalizedLakhsReadback,
  getSimpleVoiceLocalizedCopy,
  getTopHeroPositioningCopy,
  shouldAllowConfirmPhaseReentry,
} from '../simpleVoiceHelpers';

describe('Simple Voice Mode 11-Language Localization & Readback', () => {
  it('formats localized rupee amounts, confirmation prompts, and summary speech across all 11 full languages', () => {
    for (const code of FULL_UI_LANGUAGES) {
      const ui = getUiStrings(code);
      const copy = getSimpleVoiceLocalizedCopy(code);

      const amt = formatLocalizedLakhsReadback(25, code);
      expect(amt).toContain('25');
      expect(amt).toContain(copy.lakhUnit);

      const confirmSpeech = buildLocalizedConfirmSpeech(code, amt, ui.simpleConfirmPrompt);
      expect(confirmSpeech).toContain(amt);
      expect(confirmSpeech).toContain(ui.simpleConfirmPrompt);

      const summary = buildLocalizedSummarySpeech(code, {
        districtLabel: 'Indore',
        stateName: 'Madhya Pradesh',
        sector: 'Agri & Food Processing',
        totalBenefitLakhs: 14.5,
        capitalGrantLakhs: 8.75,
        dicAddress: 'DIC Indore',
        ui,
      });

      expect(summary).toContain('14.50');
      expect(summary).toContain('8.75');
      expect(summary).toContain('DIC Indore');
      if (code !== 'en') {
        expect(summary).not.toContain('District Industries Centre');
        expect(summary).toContain(copy.sectorLabels['Agri & Food Processing']);
      }
    }
  });

  it('provides localized voice-entry banner copy and support options for every core language', () => {
    for (const code of FULL_UI_LANGUAGES) {
      const copy = getSimpleVoiceLocalizedCopy(code);
      expect(copy.voiceEntryBannerTitle.length).toBeGreaterThan(10);
      expect(copy.startVoiceSetupBtn.length).toBeGreaterThan(5);
      expect(copy.supportOptions.bankReady.tapLabel.length).toBeGreaterThan(3);
      expect(copy.supportOptions.cscAdvisor.tapLabel.length).toBeGreaterThan(3);
      expect(copy.supportOptions.needHelp.tapLabel.length).toBeGreaterThan(3);
      expect(copy.micBlockedMsg.length).toBeGreaterThan(10);
      expect(copy.noSpeechMsg.length).toBeGreaterThan(10);
    }
  });
});

describe('Confirm-Phase Anti-Overwrite Protection', () => {
  const baseProfile = DEMO_PRESETS[0].profile;

  it('blocks unclear filler speech from overwriting business idea or location during confirm phase', () => {
    expect(shouldAllowConfirmPhaseReentry('idea', 'ek minute ruko', baseProfile)).toBe(false);
    expect(shouldAllowConfirmPhaseReentry('location', 'samajh nahi aaya', baseProfile)).toBe(false);
  });

  it('allows direct numeric or recognized state corrections during confirm phase', () => {
    expect(shouldAllowConfirmPhaseReentry('investment', '35 लाख', baseProfile)).toBe(true);
    expect(shouldAllowConfirmPhaseReentry('turnover', '80 lakhs', baseProfile)).toBe(true);
    expect(shouldAllowConfirmPhaseReentry('location', 'पटना बिहार', baseProfile)).toBe(true);
  });

  it('provides localized provable tagline and working voice languages line without first/only/best claims across all core languages', () => {
    const enCopy = getTopHeroPositioningCopy('en');
    expect(enCopy.headline).toBe(
      'Speak your business idea. Get your complete setup roadmap, from Udyam to bank loan.'
    );
    expect(enCopy.headline).not.toMatch(/\b(first|only|best)\b/i);
    expect(enCopy.subline).not.toMatch(/\b(first|only|best)\b/i);
    expect(enCopy.voiceLanguagesLine).toContain('English');
    expect(enCopy.voiceLanguagesLine).toContain('Hindi');
    expect(enCopy.voiceLanguagesLine).toContain('Odia');
    expect(enCopy.voiceLanguagesLine).not.toContain('Assamese');
    expect(enCopy.voiceLanguagesLine).not.toContain('Kashmiri');

    for (const code of FULL_UI_LANGUAGES) {
      const copy = getTopHeroPositioningCopy(code);
      expect(copy.headline.length).toBeGreaterThan(10);
      expect(copy.voiceLanguagesLine.length).toBeGreaterThan(20);
      expect(copy.subline.length).toBeGreaterThan(20);
      expect(copy.subline).not.toContain('23');
      expect(copy.listenLabel.length).toBeGreaterThan(2);
      expect(copy.ctaLabel.length).toBeGreaterThan(5);
    }
  });
});
