import { describe, expect, it } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import {
  freshGuidedProfile,
  parseSpokenAmountLakhs,
  resolvePlaceFromCity,
} from '../guidedFlowHelpers';
import { parseProfileVoiceCommand } from '../voiceProfileParser';

describe('freshGuidedProfile', () => {
  it('never lets a real user inherit the demo founder details', () => {
    const fresh = freshGuidedProfile({ ...DEMO_PRESETS[0].profile });
    expect(fresh.existingUdyamNumber).toBe('');
    expect(fresh.existingGstin).toBe('');
    expect(fresh.promoterName).toBe('');
    expect(fresh.category).toBe('General');
  });
});

describe('resolvePlaceFromCity', () => {
  it.each([
    ['Lucknow', 'UP'],
    ['Patna', 'BR'],
    ['जयपुर', 'RJ'],
    ['Indore', 'MP'],
    ['नाशिक', 'MH'],
    ['near Coimbatore', 'TN'],
    ['New Delhi', 'DL'],
    ['Bengaluru', 'KA'],
  ])('%s -> %s', (spoken, code) => {
    expect(resolvePlaceFromCity(spoken).stateCode).toBe(code);
  });

  it('does not match a city inside another word', () => {
    expect(resolvePlaceFromCity('my pune-like town').stateCode).toBe('MH');
    expect(resolvePlaceFromCity('agrarian area').stateCode).toBeNull();
  });

  it('detects a village', () => {
    expect(resolvePlaceFromCity('mere gaon mein, Gaya ke paas').isVillage).toBe(true);
    expect(resolvePlaceFromCity('Gaya').isVillage).toBe(false);
  });

  it('returns null for an unknown town so the app asks again', () => {
    expect(resolvePlaceFromCity('Rampurhat Kalan').stateCode).toBeNull();
  });
});

describe('parseSpokenAmountLakhs', () => {
  it.each([
    ['25 lakh', 25],
    ['10 lakh se shuru', 10],
    ['15 लाख रुपये', 15],
    ['dus lakh', 10],
    ['दस लाख', 10],
    ['around 8 lakhs', 8],
    ['1.5 crore', 150],
    ['50 hazar', 0.5],
    ['₹5,00,000', 5],
    ['dedh lakh', 1.5],
    ['पाच लाख', 5],
    ['२० लाख', 20],
    ['3', 3],
  ])('%s -> %s lakh', (spoken, lakhs) => {
    expect(parseSpokenAmountLakhs(spoken)).toBe(lakhs);
  });

  it('returns null when no amount is said', () => {
    expect(parseSpokenAmountLakhs('pata nahi')).toBeNull();
    expect(parseSpokenAmountLakhs('I do not know yet')).toBeNull();
  });
});

describe('sector from everyday Hinglish', () => {
  const base = freshGuidedProfile({ ...DEMO_PRESETS[0].profile });
  it.each([
    ['silai ka kaam shuru karna hai', 'Textiles & Apparel'],
    ['beauty parlour kholna hai', 'Services'],
    ['dairy farm', 'Agri & Food Processing'],
    ['agarbatti banane ki unit', 'Manufacturing'],
  ])('%s -> %s', (spoken, sector) => {
    expect(parseProfileVoiceCommand(spoken, base).updatedProfile.sector).toBe(sector);
  });
});

describe('repair businesses are services, shops are retail', () => {
  const base = freshGuidedProfile({ ...DEMO_PRESETS[0].profile });
  it.each([
    ['mobile repair shop', 'Services'],
    ['kirana shop', 'Trading / Retail'],
    ['general store kholna hai', 'Trading / Retail'],
  ])('%s -> %s', (spoken, sector) => {
    expect(parseProfileVoiceCommand(spoken, base).updatedProfile.sector).toBe(sector);
  });
});

import { pickSameScriptFallbackVoice } from '../speech';

describe('voice fallback for Marathi on machines without a Marathi voice', () => {
  const windowsChromeVoices = [
    { name: 'Microsoft Ravi - English (India)', lang: 'en-IN' },
    { name: 'Microsoft Heera - English (India)', lang: 'en-IN' },
    { name: 'Google हिन्दी', lang: 'hi-IN' },
  ];
  it('uses the Hindi voice for Marathi, not an English voice', () => {
    expect(pickSameScriptFallbackVoice(windowsChromeVoices, 'mr-IN')?.name).toBe('Google हिन्दी');
  });
  it('does not touch languages with a different script', () => {
    expect(pickSameScriptFallbackVoice(windowsChromeVoices, 'ta-IN')).toBeNull();
    expect(pickSameScriptFallbackVoice(windowsChromeVoices, 'en-IN')).toBeNull();
  });
  it('returns null when no Hindi voice exists', () => {
    expect(pickSameScriptFallbackVoice([{ name: 'x', lang: 'en-IN' }], 'mr-IN')).toBeNull();
  });
});

import { evaluateAdvisorRuleOverride } from '../advisorRules';
import { JUDGE_DEMO_ADVISOR_QUESTION_EN, JUDGE_DEMO_PROFILE } from '../../data/voiceHomeCopy';

describe('advisor rule answers follow the selected language', () => {
  const ctx = { question: JUDGE_DEMO_ADVISOR_QUESTION_EN, profile: JUDGE_DEMO_PROFILE } as any;

  it('answers the judge-demo question in Marathi when Marathi is selected', () => {
    const r = evaluateAdvisorRuleOverride({ ...ctx, languageCode: 'mr' });
    expect(r.ruleId).toBe('pre_sanction_machinery');
    expect(r.answer).toMatch(/^नाही\./);
    expect(r.answer).toContain('दुहेरी लाभ नाही');
    expect(r.answer).not.toMatch(/\bYou cannot claim\b/);
  });

  it('answers in Hindi when Hindi is selected', () => {
    const r = evaluateAdvisorRuleOverride({ ...ctx, languageCode: 'hi' });
    expect(r.answer).toMatch(/^नहीं।/);
    expect(r.verdict).toBe('No');
  });

  it('keeps English unchanged when no language or English is selected', () => {
    for (const code of [undefined, 'en']) {
      const r = evaluateAdvisorRuleOverride({ ...ctx, languageCode: code });
      expect(r.answer).toMatch(/^No\. You cannot claim PMEGP/);
    }
  });

  it('translates the free-registration warning too', () => {
    const r = evaluateAdvisorRuleOverride({
      question: 'Should I pay an agent 2000 rupees for Udyam registration?',
      languageCode: 'hi',
    } as any);
    expect(r.ruleId).toBe('free_registration_agent_fee');
    expect(r.answer).toContain('₹0');
    expect(r.answer).toContain('udyamregistration.gov.in');
  });
});

describe('safety rules also catch questions asked in Hindi and Marathi', () => {
  it.each([
    ['मैंने पिछले महीने अपने पैसे से मशीन पहले ही खरीद ली है, क्या मुझे PMEGP सब्सिडी मिलेगी?', 'hi', 'pre_sanction_machinery', /^नहीं।/],
    ['मी आधीच माझ्या पैशाने मशीन विकत घेतली आहे, मला PMEGP मिळेल का?', 'mr', 'pre_sanction_machinery', /^नाही\./],
    ['क्या मुझे उद्यम रजिस्ट्रेशन के लिए एजेंट को 2000 रुपये देने चाहिए?', 'hi', 'free_registration_agent_fee', /₹0/],
    ['उद्यम नोंदणीसाठी दलालाला पैसे द्यावे का?', 'mr', 'free_registration_agent_fee', /₹0/],
  ])('%s', (question, languageCode, ruleId, answerPattern) => {
    const r = evaluateAdvisorRuleOverride({ question, languageCode } as any);
    expect(r.ruleId).toBe(ruleId);
    expect(r.answer).toMatch(answerPattern);
  });

  it('does not fire on an ordinary Hindi question', () => {
    const r = evaluateAdvisorRuleOverride({ question: 'मुझे कौन से दस्तावेज़ चाहिए?', languageCode: 'hi' } as any);
    expect(r.matched).toBe(false);
  });
});

import { getStatePolicy } from '../../data/statePolicies';

describe('state codes from voice and GPS map to the right state policy', () => {
  it.each([
    ['TS', 'Telangana'],
    ['TG', 'Telangana'],
    ['OR', 'Odisha'],
    ['UT', 'Uttarakhand'],
    ['CT', 'Chhattisgarh'],
    ['up', 'Uttar Pradesh'],
  ])('%s -> %s', (code, name) => {
    expect(getStatePolicy(code).name).toBe(name);
  });

  it('a Hyderabad answer reaches the Telangana policy', () => {
    expect(getStatePolicy(resolvePlaceFromCity('Hyderabad').stateCode!).name).toBe('Telangana');
  });
});

import { interpretBudget } from '../guidedFlowHelpers';

describe('interpretBudget (R2-7, R2-14)', () => {
  it.each([
    ['साढ़े तीन लाख', 3.5],
    ['साडे तीन लाख', 3.5],
    ['sade teen lakh', 3.5],
    ['saade paanch lakh', 5.5],
    ['sava lakh', 1.25],
    ['सवा लाख', 1.25],
    ['2 lakh 50 hazar', 2.5],
    ['5 lakh 20 thousand', 5.2],
    ['2 लाख 50 हजार', 2.5],
    ['1 crore 50 lakh', 150],
    ['10L', 10],
    ['5.5 L', 5.5],
    ['5.5L', 5.5],
    ['25lakh', 25],
    ['50k', 0.5],
    ['I am 30 years old and need 5 lakh', 5],
    ['१५ लाख', 15],
  ])('%s -> %s lakh', (spoken, lakhs) => {
    expect(interpretBudget(spoken)).toEqual({ kind: 'amount', lakhs });
  });

  // Round 3 (R3-11): 1,000 to 9,999 is rupees (too small for a business plan) or lakhs (unrealistic); asking "lakh or crore?" fits neither.
  it.each(['1000', '5000', '2000'])('bare %s is not read as lakh or crore; the person is asked for a clearer amount', (spoken) => {
    expect(interpretBudget(spoken).kind).toBe('none');
    expect(parseSpokenAmountLakhs(spoken)).toBeNull();
  });

  it.each([['100', 100], ['500', 500], ['60', 60]])(
    'bare %s is ambiguous, never silently crores',
    (spoken, said) => {
      const r = interpretBudget(spoken);
      expect(r.kind).toBe('ambiguous');
      if (r.kind === 'ambiguous') {
        expect(r.said).toBe(said);
        expect(r.options).toHaveLength(2);
        expect(r.options).toContain(said / 100);
        expect(r.options).toContain(said);
      }
      expect(parseSpokenAmountLakhs(spoken)).toBeNull();
    }
  );

  it('small bare numbers and rupee amounts are still read directly', () => {
    expect(interpretBudget('25')).toEqual({ kind: 'amount', lakhs: 25 });
    expect(interpretBudget('500000')).toEqual({ kind: 'amount', lakhs: 5 });
    expect(interpretBudget('50,000 rupees')).toEqual({ kind: 'amount', lakhs: 0.5 });
  });

  it('a number with a unit wins over a bare number', () => {
    expect(interpretBudget('100 log aur 5 lakh')).toEqual({ kind: 'amount', lakhs: 5 });
  });

  it('nothing said gives none', () => {
    expect(interpretBudget('pata nahi').kind).toBe('none');
    expect(interpretBudget('').kind).toBe('none');
  });
});
