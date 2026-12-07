import { describe, expect, it } from 'vitest';
import { evaluateAdvisorRuleOverride } from '../advisorRules';

// Real ways people ask the three safety questions, by voice or typed.
// Each must get a hard "No" in the user's own language.
const mustSayNo: Array<[string, string, string]> = [
  // [language, question, expected rule]
  ['en', 'I already bought the machine with my own money, can I get PMEGP?', 'pre_sanction_machinery'],
  ['en', 'Can I buy the machine before loan sanction?', 'pre_sanction_machinery'],
  ['en', 'Should I purchase machinery now and claim subsidy later?', 'pre_sanction_machinery'],
  ['en', 'Can I take PMEGP and state subsidy both on the same machine?', 'double_dip_capital_subsidy'],
  ['en', 'Can I claim two subsidies on one machine?', 'double_dip_capital_subsidy'],
  ['hi', 'मैंने मशीन पहले ही खरीद ली है, क्या PMEGP मिलेगा?', 'pre_sanction_machinery'],
  ['hi', 'क्या मैं लोन मंजूर होने से पहले मशीन खरीद सकता हूँ?', 'pre_sanction_machinery'],
  ['hi', 'क्या एक ही मशीन पर पीएमईजीपी और राज्य सब्सिडी दोनों मिल सकती हैं?', 'double_dip_capital_subsidy'],
  ['hi', 'क्या एक मशीन पर दो सब्सिडी ले सकते हैं?', 'double_dip_capital_subsidy'],
  ['hi', 'Maine machine pehle hi khareed li hai, kya PMEGP milega?', 'pre_sanction_machinery'],
  ['hi', 'Kya ek hi machine par PMEGP aur state subsidy dono mil sakti hai?', 'double_dip_capital_subsidy'],
  ['hi', 'Loan sanction se pehle machine kharid sakta hoon kya?', 'pre_sanction_machinery'],
  ['mr', 'मी आधीच माझ्या पैशाने गिरणी विकत घेतली आहे, PMEGP मिळेल का?', 'pre_sanction_machinery'],
  ['mr', 'कर्ज मंजुरीपूर्वी मशीन खरेदी करू शकतो का?', 'pre_sanction_machinery'],
  ['mr', 'एकाच मशीनवर पीएमईजीपी आणि राज्य अनुदान दोन्ही मिळेल का?', 'double_dip_capital_subsidy'],
  ['mr', 'एकाच मशीनवर दोन भांडवली अनुदाने घेता येतील का?', 'double_dip_capital_subsidy'],
  ['en', 'Should I pay an agent for Udyam registration?', 'free_registration_agent_fee'],
  ['hi', 'उद्यम रजिस्ट्रेशन के लिए एजेंट को पैसे दूँ?', 'free_registration_agent_fee'],
  ['mr', 'उद्यम नोंदणीसाठी एजंटला पैसे द्यावे का?', 'free_registration_agent_fee'],
];

// Ordinary questions that must NOT be answered with a safety "No".
const mustNotSayNo: Array<[string, string]> = [
  ['en', 'What documents do I need before buying machinery?'],
  ['en', 'How much loan can I get for a flour mill?'],
  ['en', 'When will the bank pay the machine vendor?'],
  ['en', 'Can I get a loan before buying the machine?'],
  ['en', 'Is PMEGP available for both men and women?'],
  ['hi', 'मशीन खरीदने से पहले कौन से दस्तावेज़ चाहिए?'],
  ['hi', 'Machine lene se pehle kya documents chahiye?'],
  ['hi', 'Kya mahila aur purush dono ko PMEGP milta hai?'],
  ['mr', 'मशीन खरेदी करण्यापूर्वी कोणती कागदपत्रे लागतात?'],
];

const NO_START: Record<string, RegExp> = { en: /^No\./, hi: /^नहीं।/, mr: /^नाही\./ };

describe('advisor safety rules — realistic phrasings', () => {
  it.each(mustSayNo)('[%s] %s', (lang, question, ruleId) => {
    const m = evaluateAdvisorRuleOverride({ question, languageCode: lang });
    expect(m.matched).toBe(true);
    expect(m.verdict).toBe('No');
    expect(m.ruleId).toBe(ruleId);
    expect(m.answer?.trim()).toMatch(NO_START[lang]);
  });

  it.each(mustNotSayNo)('[%s] does not misfire: %s', (lang, question) => {
    const m = evaluateAdvisorRuleOverride({ question, languageCode: lang });
    expect(m.matched && m.verdict === 'No').toBe(false);
  });

  // Round 4 (default-deny): an answer to a double-subsidy question never shows a rupee subsidy figure, even when the profile has one.
  it('double-subsidy answer in Hindi says No and shows no subsidy amount', () => {
    const m = evaluateAdvisorRuleOverride({
      question: 'क्या एक मशीन पर दो सब्सिडी ले सकते हैं?',
      languageCode: 'hi',
      statePolicy: { name: 'Maharashtra' },
      stackingSummary: { centralCapitalSubsidyLakhs: 8.75, stateCapitalSubsidyLakhs: 5 },
    } as never);
    expect(m.verdict).toBe('No');
    expect(m.answer).toMatch(/^नहीं/);
    expect(m.answer).not.toMatch(/₹\s*(?!0)\d|8\.75|लाख/);
  });
});
