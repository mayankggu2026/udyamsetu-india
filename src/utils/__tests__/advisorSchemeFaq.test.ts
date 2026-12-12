import { describe, expect, it } from 'vitest';
import { evaluateAdvisorRuleOverride } from '../advisorRules';

const ask = (question: string) =>
  evaluateAdvisorRuleOverride({ question, languageCode: 'en', profile: {} as never, statePolicy: {} as never } as never);

describe('who-can-apply FAQ stays with PMEGP', () => {
  it('answers a CGTMSE question about CGTMSE, not PMEGP eligibility', () => {
    for (const q of ['What is CGTMSE and who can use it?', 'Who can use CGTMSE?']) {
      const r = ask(q);
      expect(r.answer ?? '').not.toMatch(/Under PMEGP, as per the scheme guidelines, an individual aged 18/);
    }
    expect(ask('What is CGTMSE and who can use it?').answer).toMatch(/CGTMSE/);
  });

  it('still answers a PMEGP who-can-apply question', () => {
    expect(ask('Who can apply for PMEGP?').answer).toMatch(/individual aged 18/);
  });
});
