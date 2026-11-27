import { describe, expect, it } from 'vitest';
import { FULL_UI_LANGUAGES } from '../../data/languages';
import {
  CALLBACK_SLOTS,
  EXPERT_DESKS,
  getExpertModalCopy,
  getHeaderExpertLabel,
  isValidIndianPhone,
  normalizeIndianPhone,
  OFFICIAL_HUMAN_HELPLINES,
  recommendDeskForModule,
} from '../expertDesk';

describe('expertDesk utility', () => {
  it('normalizes Indian mobile numbers with +91, 0 prefix, spaces, or hyphens', () => {
    expect(normalizeIndianPhone('+91-98765 43210')).toBe('9876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('9876543210');
    expect(normalizeIndianPhone('91 8123456789')).toBe('8123456789');
    expect(normalizeIndianPhone('7654321098')).toBe('7654321098');
  });

  it('validates 10-digit Indian mobile numbers starting with 6–9 only', () => {
    expect(isValidIndianPhone('9876543210')).toBe(true);
    expect(isValidIndianPhone('+91 6123456789')).toBe(true);
    expect(isValidIndianPhone('08123456789')).toBe(true);
    expect(isValidIndianPhone('5123456789')).toBe(false);
    expect(isValidIndianPhone('12345')).toBe(false);
    expect(isValidIndianPhone('')).toBe(false);
  });

  it('recommends the matching MSME specialist desk for each workspace module', () => {
    expect(recommendDeskForModule('idea')).toBe('udyam_dic');
    expect(recommendDeskForModule('stacker')).toBe('loan_subsidy');
    expect(recommendDeskForModule('dpr')).toBe('dpr_ca');
    expect(recommendDeskForModule('compliance')).toBe('licenses_noc');
    expect(recommendDeskForModule('legal')).toBe('loan_subsidy');
    expect(recommendDeskForModule('radar')).toBe('loan_subsidy');
    expect(EXPERT_DESKS.length).toBe(4);
    expect(CALLBACK_SLOTS.length).toBe(3);
    expect(OFFICIAL_HUMAN_HELPLINES.length).toBeGreaterThanOrEqual(3);
  });

  it('provides localized Header Ask Expert labels and modal copy across all 11 core languages', () => {
    expect(getHeaderExpertLabel('en')).toBe('Ask Expert');
    expect(getHeaderExpertLabel('hi')).toBe('विशेषज्ञ मदद');
    expect(getHeaderExpertLabel('ta')).toBe('நிபுணர் உதவி');
    expect(getHeaderExpertLabel('bn')).toBe('বিশেষজ্ঞ সহায়তা');

    const enCopy = getExpertModalCopy('en');
    expect(enCopy.isHi).toBe(false);
    expect(enCopy.tabs.callback).toBe('Request a Call');

    for (const lang of FULL_UI_LANGUAGES) {
      const copy = getExpertModalCopy(lang);
      expect(copy.headerTitle.length).toBeGreaterThan(3);
      expect(copy.tabs.chat.length).toBeGreaterThan(2);
      expect(copy.labels.submitCallBtn.length).toBeGreaterThan(3);
      expect(copy.labels.joinRoomBtn.length).toBeGreaterThan(2);
      for (const desk of EXPERT_DESKS) {
        expect(copy.desks[desk.id].title.length).toBeGreaterThan(3);
        expect(copy.desks[desk.id].subtitle.length).toBeGreaterThan(4);
      }
      for (const slot of CALLBACK_SLOTS) {
        expect(copy.slots[slot.id].length).toBeGreaterThan(3);
      }
      if (lang !== 'en') {
        expect(copy.headerTitle).not.toBe(enCopy.headerTitle);
        expect(copy.tabs.callback).not.toBe(enCopy.tabs.callback);
        expect(copy.desks.loan_subsidy.title).not.toBe(enCopy.desks.loan_subsidy.title);
      }
    }
  });
});
