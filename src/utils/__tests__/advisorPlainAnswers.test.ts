import { describe, it, expect } from 'vitest';
import { evaluateAdvisorRuleOverride } from '../advisorRules';
import { buildLocalizedRuleBasedAdvisory } from '../advisoryLanguage';
import { buildNotSureAnswer, isGreeting, isOnTopicForRuleEngine } from '../advisorPlainAnswers';

const ask = (question: string, languageCode = 'en') =>
  evaluateAdvisorRuleOverride({ question, languageCode, statePolicy: { code: 'MH', name: 'Maharashtra' } });

describe('Roman / Hinglish / typo safety rules', () => {
  it.each([
    ['agent ko paise dun', 'free_registration_agent_fee'],
    ['paise deke registration karwau?', 'free_registration_agent_fee'],
    ['agent se udyam banwana hai kitna dena padega', 'free_registration_agent_fee'],
    ['machine pehle kharid lun', 'pre_sanction_machinery'],
    ['mashin pahle kharid lu kya', 'pre_sanction_machinery'],
    ['dono subsidy milegi', 'double_dip_capital_subsidy'],
    ['dono subsidi milegi kya', 'double_dip_capital_subsidy'],
  ])('"%s" gets the %s rule', (q, rule) => {
    const r = ask(q);
    expect(r.matched).toBe(true);
    expect(r.ruleId).toBe(rule);
    expect(r.verdict).toBe('No');
  });

  it('Roman rules answer in Hindi when the screen language is Hindi', () => {
    const r = ask('agent ko paise dun', 'hi');
    expect(r.answer).toMatch(/नहीं|मुफ़्त|₹0/);
  });

  it('does not misfire on ordinary English', () => {
    expect(ask('What documents do I need before buying machinery?').ruleId).not.toBe('pre_sanction_machinery');
    expect(ask('Can I get a loan before buying the machine?').ruleId).not.toBe('pre_sanction_machinery');
  });
});

describe('plain short answers', () => {
  it('greeting', () => {
    expect(isGreeting('hello')).toBe(true);
    expect(isGreeting('नमस्ते')).toBe(true);
    expect(isGreeting('hello how much subsidy will I get')).toBe(false);
    const r = ask('namaste', 'hi');
    expect(r.ruleId).toBe('plain_greeting');
    expect(r.answer!.length).toBeLessThan(200);
  });

  it.each([
    'Will I surely get the loan?',
    'loan pakka milega kya',
    'loan milega na zaroor',
    'मुझे लोन पक्का मिलेगा क्या',
    'कर्ज नक्की मिळेल का',
  ])('"%s" says it cannot be promised, the bank decides', (q) => {
    const r = ask(q, /[ऀ-ॿ]/.test(q) ? 'hi' : 'en');
    expect(r.ruleId).toBe('plain_loan_certainty');
    // Round 3 (R3-14): not a flat "No" to "will I get the loan"; it cannot be promised.
    expect(r.verdict).toBe('Depends');
    expect(r.answer).not.toMatch(/^\s*(No\b|नहीं|नाही)/);
  });

  it('English loan answer says the bank decides', () => {
    // Round 4: the vetted template says the bank and the scheme office decide.
    expect(ask('Will I surely get the loan?').answer).toMatch(/bank and the scheme office decide|bank decides/i);
  });

  it.each(['what is gst number', 'gst number kya hai', 'do I need GST', 'जीएसटी नंबर क्या है', 'GST म्हणजे काय'])(
    '"%s" gets a short GST explanation, not the threshold essay',
    (q) => {
      const r = ask(q, /[ऀ-ॿ]/.test(q) ? (q.includes('म्हणजे') ? 'mr' : 'hi') : 'en');
      expect(r.ruleId).toBe('plain_gst_basics');
      expect(r.answer!.split('\n').length).toBeLessThan(8);
    }
  );

  it('GST question with a turnover figure still uses the threshold rule', () => {
    expect(ask('do I need GST if my sales are 30 lakh').ruleId).toBe('gst_threshold_check');
  });
});

describe('not-sure fallback', () => {
  it('is short and points to the DIC for an off-topic question', () => {
    const a = buildLocalizedRuleBasedAdvisory({ question: 'who will win the cricket match', languageCode: 'en', statePolicy: { name: 'Maharashtra' } });
    expect(a).toMatch(/not sure/i);
    expect(a).toMatch(/District Industries Centre/);
    expect(a.length).toBeLessThan(400);
  });
  it('Hindi and Marathi versions exist', () => {
    expect(buildNotSureAnswer('hi', 'cricket')).toMatch(/जिला उद्योग केंद्र/);
    expect(buildNotSureAnswer('mr', 'cricket')).toMatch(/जिल्हा उद्योग केंद्र/);
  });
  it('subsidy and loan questions are on topic', () => {
    expect(isOnTopicForRuleEngine('how much subsidy')).toBe(true);
    expect(isOnTopicForRuleEngine('कितनी सब्सिडी मिलेगी')).toBe(true);
    expect(isOnTopicForRuleEngine('who will win cricket')).toBe(false);
  });
});
