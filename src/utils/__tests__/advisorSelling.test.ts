import { describe, it, expect } from 'vitest';
import { evaluateAdvisorRuleOverride } from '../advisorRules';
import { sellingRuleFront } from '../advisorSelling';
import {
  BUYER_IDS,
  BUYER_PATHS,
  SELLING_LAST_CHECKED,
  TICKS,
  buildSellingSpeech,
  detectBuyerType,
  formatCheckedDate,
  pickText,
} from '../../data/sellingGuide';

const ask = (question: string, languageCode = 'en') => evaluateAdvisorRuleOverride({ question, languageCode });

describe('GeM: never pay anyone to register', () => {
  it.each([
    'should I pay an agent for GeM registration',
    'GeM portal par registration ke liye agent ko paise dene padenge kya',
    'consultant is asking Rs 5000 to register me as seller on GeM portal',
  ])('"%s" gets a No, says it is free and points to gem.gov.in', (q) => {
    const m = ask(q);
    expect(m.matched).toBe(true);
    expect(m.ruleId).toBe('gem_registration_fee');
    expect(m.verdict).toBe('No');
    expect(m.answer).toMatch(/^No\./);
    expect(m.answer).toMatch(/free of cost/i);
    expect(m.answer).toContain('gem.gov.in');
  });

  it('a plain fee question gets the fact without a leading No', () => {
    const m = ask('what is the fee for GeM seller registration');
    expect(m.ruleId).toBe('gem_registration_fee');
    expect(m.answer).toMatch(/^GeM seller registration is free of cost/);
    expect(m.answer).not.toMatch(/^No\./);
  });

  it('Hindi and Marathi answers come in their own language', () => {
    const hi = ask('GeM पोर्टल पर रजिस्ट्रेशन के लिए एजेंट को पैसे देने होंगे क्या', 'hi');
    const mr = ask('GeM पोर्टलवर नोंदणीसाठी एजंटला पैसे द्यावे लागतात का', 'mr');
    expect(hi.ruleId).toBe('gem_registration_fee');
    expect(hi.answer).toMatch(/^नहीं।/);
    expect(hi.answer).toMatch(/मुफ़्त/);
    expect(mr.ruleId).toBe('gem_registration_fee');
    expect(mr.answer).toMatch(/^नाही\./);
    expect(mr.answer).toMatch(/मोफत/);
  });

  it('the jewellery word "gem" alone never triggers it', () => {
    expect(sellingRuleFront('how much does a gem stone cost', 'en')).toBeNull();
    expect(sellingRuleFront('price of a gem ring', 'en')).toBeNull();
  });

  it('a bribe to an officer is still answered as a bribe, not as a fee question', () => {
    const m = ask('should I give money to the GeM officer to approve my registration');
    expect(m.ruleId).toBe('bribe_no_pay');
  });
});

describe('IEC: government fee is Rs 500, no agent needed', () => {
  it.each([
    'do I need to pay an agent for IEC code',
    'IEC ke liye consultant ko kitna paisa dena padega',
    'agent says import export code fee is Rs 8000',
  ])('"%s" gets a No with the Rs 500 fact', (q) => {
    const m = ask(q);
    expect(m.matched).toBe(true);
    expect(m.ruleId).toBe('iec_agent_fee');
    expect(m.verdict).toBe('No');
    expect(m.answer).toMatch(/^No\./);
    expect(m.answer).toContain('₹500');
    expect(m.answer).toContain('dgft.gov.in');
  });

  it('a plain fee question states the fee', () => {
    const m = ask('how much is the IEC fee');
    expect(m.ruleId).toBe('iec_agent_fee');
    expect(m.answer).toMatch(/^The government application fee/);
  });

  it('Hindi and Marathi', () => {
    const hi = ask('IEC कोड के लिए एजेंट को कितने पैसे देने होंगे', 'hi');
    const mr = ask('IEC कोडसाठी एजंटला किती पैसे द्यावे लागतात', 'mr');
    expect(hi.answer).toMatch(/₹500/);
    expect(hi.answer).toMatch(/^नहीं।/);
    expect(mr.answer).toMatch(/₹500/);
    expect(mr.answer).toMatch(/^नाही\./);
  });
});

describe('TReDS: only RBI-authorised platforms', () => {
  it.each([
    'can I discount my invoice through an agent',
    'a WhatsApp group offers invoice discounting, is it safe to use their website',
    'TReDS ke bajay kisi private app se bill discount karwa sakta hoon kya',
  ])('"%s" gets a No naming the three platforms', (q) => {
    const m = ask(q);
    expect(m.ruleId).toBe('treds_authorised_only');
    expect(m.verdict).toBe('No');
    expect(m.answer).toMatch(/^No\./);
    for (const p of ['RXIL', 'M1xchange', 'Invoicemart']) expect(m.answer).toContain(p);
  });

  it('which platforms are authorised lists them without a No', () => {
    const m = ask('which TReDS platforms are authorised by RBI');
    expect(m.ruleId).toBe('treds_authorised_only');
    expect(m.answer).not.toMatch(/^No\./);
    expect(m.answer).toMatch(/RXIL/);
  });

  it('what TReDS is (no safety word) falls through to the older rules', () => {
    expect(sellingRuleFront('what is TReDS', 'en')).toBeNull();
  });
});

describe('older questions are unchanged', () => {
  it.each([
    'should I pay an agent for Udyam registration',
    'can I buy machinery before the loan is sanctioned',
    'can I claim two capital subsidies on the same machine',
    'what is the GST limit',
  ])('"%s" never reaches the selling rules', (q) => {
    expect(sellingRuleFront(q, 'en')).toBeNull();
    const m = ask(q);
    expect(['gem_registration_fee', 'iec_agent_fee', 'treds_authorised_only']).not.toContain(m.ruleId);
  });

  it('Udyam agent fee still gets its own rule', () => {
    expect(ask('should I pay an agent for Udyam registration').ruleId).toBe('free_registration_agent_fee');
  });
});

describe('selling guide content', () => {
  it('has the four buyer paths, each in English, Hindi and Marathi', () => {
    expect(BUYER_IDS).toEqual(['local', 'government', 'company', 'abroad']);
    for (const id of BUYER_IDS) {
      const p = BUYER_PATHS[id];
      expect(p.steps.length).toBeGreaterThanOrEqual(3);
      expect(p.careful.length).toBeGreaterThanOrEqual(1);
      expect(p.sources.length).toBeGreaterThanOrEqual(1);
      for (const t of [p.chip, p.title, p.metric, ...p.steps, ...p.careful]) {
        expect(t.en.trim()).not.toBe('');
        expect(t.hi).toMatch(/[ऀ-ॿ]/);
        expect(t.mr).toMatch(/[ऀ-ॿ]/);
      }
    }
  });

  it('every source link is https and on an official or platform domain', () => {
    const allowed = ['gem.gov.in', 'www.dgft.gov.in', 'www.gst.gov.in', 'www.rxil.in', 'www.m1xchange.com', 'www.invoicemart.com'];
    for (const id of BUYER_IDS) {
      for (const s of BUYER_PATHS[id].sources) {
        const u = new URL(s.url);
        expect(u.protocol).toBe('https:');
        expect(allowed).toContain(u.host);
      }
    }
  });

  it('keeps the verified facts and never invents new figures', () => {
    expect(pickText(BUYER_PATHS.abroad.metric, 'en')).toContain('₹500');
    expect(pickText(BUYER_PATHS.government.metric, 'en')).toContain('₹0');
    const company = BUYER_PATHS.company.steps.map((s) => s.en).join(' ');
    expect(company).toMatch(/45 days/);
    expect(company).toMatch(/1 working day/);
    const everything = BUYER_IDS.flatMap((id) => [...BUYER_PATHS[id].steps, ...BUYER_PATHS[id].careful]).map((t) => t.en).join(' ');
    // only these rupee figures and percentages are claimed anywhere
    const figures = Array.from(everything.matchAll(/₹\s?\d[\d,]*|\d+\s?%/g)).map((m) => m[0].replace(/\s/g, ''));
    for (const f of figures) expect(['₹500', '15%']).toContain(f);
  });

  it('never tells anyone to pay for a free registration and keeps the "indicative" note', () => {
    const gov = BUYER_PATHS.government.careful.map((c) => c.en).join(' ');
    expect(gov).toMatch(/Never pay an agent/);
    expect(buildSellingSpeech('government', 'en')).toMatch(/General guide|general guide/);
  });

  it('formats the last-checked date with Latin digits in all three languages', () => {
    expect(SELLING_LAST_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatCheckedDate('2026-12-20', 'en')).toBe('20 Dec 2026');
    expect(formatCheckedDate('2026-12-20', 'hi')).toBe('20 दिसंबर 2026');
    expect(formatCheckedDate('2026-12-20', 'mr')).toBe('20 डिसेंबर 2026');
  });

  it('the tick-list has the four steps and no personal data field', () => {
    expect(TICKS.map((t) => t.id)).toEqual(['udyam', 'gst', 'loan', 'sale']);
  });

  it('understands typed or spoken buyer answers', () => {
    expect(detectBuyerType('I will sell to government offices on GeM')).toBe('government');
    expect(detectBuyerType('सरकारी दफ़्तर')).toBe('government');
    expect(detectBuyerType('a big company, TReDS')).toBe('company');
    expect(detectBuyerType('I want to export to Dubai')).toBe('abroad');
    expect(detectBuyerType('पड़ोस की दुकानें')).toBe('local');
    expect(detectBuyerType('')).toBeNull();
    expect(detectBuyerType('hello')).toBeNull();
  });
});
