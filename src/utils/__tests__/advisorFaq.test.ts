import { describe, it, expect } from 'vitest';
import { evaluateAdvisorRuleOverride } from '../advisorRules';
import type { BusinessAdvisorContext } from '../advisorBusinessAnswers';

const ctx: BusinessAdvisorContext = {
  kind: 'tailoring',
  eligibility: 'likely',
  totalLakhs: 10,
  capitalLakhs: 1.5,
  stateFiveYearLakhs: 1,
  loanLakhs: 8,
  ownShareLakhs: 0.5,
  emiInr: 15000,
  cgtmsePercent: 75,
  stateName: 'Maharashtra',
  stateCode: 'MH',
};

const ask = (q: string, lang: string) => evaluateAdvisorRuleOverride({ question: q, languageCode: lang, business: ctx, statePolicy: { code: 'MH', name: 'Maharashtra' } });

const NOT_ESSAY = /Grounded Advisory|Setup Documents & NOCs|Micro Textiles|Micro Trading|Capital Subsidy is|Net SGST/;

describe('plain factual questions get short direct answers (R2-19)', () => {
  const EN = [
    'how long does udyam registration take',
    'is udyam registration free',
    'how much is the fee',
    'do I need shop act licence',
    'what is CGTMSE',
    'what is DIC',
    'what is EMI',
    'which bank is best',
    'can I start from home',
    'good morning',
    'thanks',
    'bye',
  ];
  const HI = [
    'उद्यम रजिस्ट्रेशन में कितना समय लगता है',
    'उद्यम रजिस्ट्रेशन फ्री है क्या',
    'CGTMSE क्या है',
    'DIC क्या है',
    'EMI क्या होती है',
    'कौन सा बैंक सबसे अच्छा है',
    'क्या मैं घर से शुरू कर सकता हूँ',
    'सुप्रभात',
    'धन्यवाद',
    'अलविदा',
  ];
  const MR = [
    'उद्यम नोंदणीला किती वेळ लागतो',
    'उद्यम नोंदणी मोफत आहे का',
    'CGTMSE म्हणजे काय',
    'DIC म्हणजे काय',
    'EMI म्हणजे काय',
    'कोणती बँक चांगली आहे',
    'मी घरून सुरू करू शकतो का',
    'शुभ सकाळ',
    'धन्यवाद',
    'पुन्हा भेटू',
  ];

  it.each(EN)('en: %s', (q) => {
    const m = ask(q, 'en');
    expect(m.matched).toBe(true);
    expect(m.answer).not.toMatch(NOT_ESSAY);
    expect((m.answer ?? '').length).toBeLessThan(700);
  });
  it.each(HI)('hi: %s', (q) => {
    const m = ask(q, 'hi');
    expect(m.matched).toBe(true);
    expect(m.answer).not.toMatch(NOT_ESSAY);
    expect(m.answer).toMatch(/[ऀ-ॿ]/);
    expect(m.answer).not.toMatch(/Confirm with your District Industries Centre/);
  });
  it.each(MR)('mr: %s', (q) => {
    const m = ask(q, 'mr');
    expect(m.matched).toBe(true);
    expect(m.answer).not.toMatch(NOT_ESSAY);
    expect(m.answer).toMatch(/[ऀ-ॿ]/);
    expect(m.answer).not.toMatch(/Confirm with your District Industries Centre/);
  });

  it('Udyam is free: a clear yes in every language', () => {
    expect(ask('is udyam registration free', 'en').answer).toMatch(/free|₹0|no fee/i);
    expect(ask('उद्यम रजिस्ट्रेशन फ्री है क्या', 'hi').answer).toMatch(/मुफ़्त|मुफ्त|फ्री|₹0/);
    expect(ask('उद्यम नोंदणी मोफत आहे का', 'mr').answer).toMatch(/मोफत|₹0/);
  });

  it('GST on 15 lakh turnover in Hindi gets the GST answer, not the documents essay', () => {
    const m = ask('15 लाख टर्नओवर पर GST लगेगा?', 'hi');
    expect(m.matched).toBe(true);
    expect(m.answer).not.toMatch(NOT_ESSAY);
    expect(m.answer).toMatch(/GST/);
  });
});

describe('one numeral style in answers (R2-18)', () => {
  it('Marathi answers never mix Devanagari and Latin digits', () => {
    for (const q of ['मला किती अनुदान मिळेल', 'कर्ज कसे मिळेल', '१५ लाख उलाढालीवर GST लागेल का', 'मला कोणता परवाना लागेल']) {
      const a = ask(q, 'mr').answer ?? '';
      expect(a).not.toMatch(/[०-९]/);
    }
  });
  it('Hindi answers never mix Devanagari and Latin digits', () => {
    for (const q of ['मुझे कितनी सब्सिडी मिलेगी', 'लोन कैसे मिलेगा', '१५ लाख टर्नओवर पर GST लगेगा?']) {
      const a = ask(q, 'hi').answer ?? '';
      expect(a).not.toMatch(/[०-९]/);
    }
  });
});
