import { describe, it, expect } from 'vitest';
import { detectBusinessKind, getBusinessKind, pickLang3 } from '../../data/businessLicences';

describe('detectBusinessKind', () => {
  const cases: Array<[string, string]> = [
    // pharma: three different businesses, three different licences
    ['I want to start a medical store', 'pharmaRetail'],
    ['मुझे मेडिकल स्टोर खोलना है', 'pharmaRetail'],
    ['मला मेडिकल स्टोअर सुरू करायचे आहे', 'pharmaRetail'],
    ['I want to open a pharmacy', 'pharmaRetail'],
    ['pharma wholesale distribution business', 'pharmaWholesale'],
    ['मुझे दवाइयों का थोक व्यापार करना है', 'pharmaWholesale'],
    ['मला औषधांचा घाऊक व्यवसाय करायचा आहे', 'pharmaWholesale'],
    ['I want to manufacture tablets and syrups', 'pharmaManufacturing'],
    ['मुझे दवा बनाने की फैक्ट्री लगानी है', 'pharmaManufacturing'],
    ['मला औषध उत्पादन कारखाना सुरू करायचा आहे', 'pharmaManufacturing'],
    // the exact sentence from the bug report: ambiguous, must NOT guess
    ['मैं फार्मा बिज़नेस शुरू करना चाहता हूँ', 'pharmaUnsure'],
    ['I want to start a pharma business', 'pharmaUnsure'],
    // other businesses get their own lists
    ['Silai ka kaam shuru karna hai', 'tailoring'],
    ['मला शिलाई व्यवसाय करायचा आहे', 'tailoring'],
    ['I want to open a restaurant', 'restaurant'],
    ['मुझे ढाबा खोलना है', 'restaurant'],
    ['beauty parlour', 'salon'],
    ['kirana shop', 'retail'],
    ['किराणा दुकान', 'retail'],
    ['atta chakki and masala unit', 'food'],
    ['पिठाची गिरणी आणि मसाला उद्योग', 'food'],
    ['clinic', 'clinic'],
    ['coaching classes', 'coaching'],
    ['software company', 'itServices'],
    ['truck transport', 'transport'],
    ['agarbatti making', 'manufacturing'],
    // unrecognised: honest fallback, never a guessed licence
    ['xyz abc', 'unknown'],
    ['', 'unknown'],
  ];
  it.each(cases)('%s -> %s', (text, expected) => {
    expect(detectBusinessKind(text)).toBe(expected);
  });

  it('does not match short words inside longer ones', () => {
    expect(detectBusinessKind('community opportunity pricing temporary cabinet')).toBe('unknown');
  });
});

describe('licence text', () => {
  it('every business has English, Hindi and Marathi text', () => {
    for (const id of [
      'pharmaRetail', 'pharmaWholesale', 'pharmaManufacturing', 'pharmaUnsure', 'food', 'restaurant',
      'clinic', 'salon', 'tailoring', 'retail', 'coaching', 'itServices', 'transport', 'manufacturing', 'unknown',
    ] as const) {
      const k = getBusinessKind(id);
      for (const l of ['en', 'hi', 'mr']) {
        expect(pickLang3(k.licences, l).length).toBeGreaterThan(40);
        expect(pickLang3(k.label, l).length).toBeGreaterThan(3);
      }
    }
  });
  it('pharma licence names the Drug Licence and the right forms', () => {
    expect(pickLang3(getBusinessKind('pharmaRetail').licences, 'en')).toMatch(/Drug Licence.*20 & 21/);
    expect(pickLang3(getBusinessKind('pharmaWholesale').licences, 'en')).toMatch(/20B & 21B/);
    expect(pickLang3(getBusinessKind('pharmaManufacturing').licences, 'en')).toMatch(/Schedule M/);
  });
});
