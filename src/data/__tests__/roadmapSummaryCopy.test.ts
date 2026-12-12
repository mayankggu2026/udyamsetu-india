import { describe, expect, it } from 'vitest';
import { HOME_MSG } from '../homeL10n';
import { getVoiceHomeCopy } from '../voiceHomeCopy';

describe('roadmap spoken summary copy', () => {
  it('builds the intro with the business and place in English, Hindi and Marathi', () => {
    for (const l of ['en', 'hi', 'mr'] as const) {
      const text = HOME_MSG.summaryIntro[l]('Tailoring', 'Pune, Maharashtra');
      expect(text).toContain('Tailoring');
      expect(text).toContain('Pune, Maharashtra');
    }
  });

  it('names the same Listen button that the cards show', () => {
    expect(HOME_MSG.summaryOutro.en).toContain(getVoiceHomeCopy('en').listenCard);
    expect(HOME_MSG.summaryOutro.hi).toContain(`“${getVoiceHomeCopy('hi').listenCard}”`);
    expect(HOME_MSG.summaryOutro.mr).toContain(`“${getVoiceHomeCopy('mr').listenCard}”`);
  });

  it('names the Hear summary button in the repeat instruction', () => {
    expect(HOME_MSG.summaryOutro.en).toContain(HOME_MSG.hearSummary.en);
    expect(HOME_MSG.summaryOutro.hi).toContain(`“${HOME_MSG.hearSummary.hi}”`);
    expect(HOME_MSG.summaryOutro.mr).toContain(`“${HOME_MSG.hearSummary.mr}”`);
  });
});
