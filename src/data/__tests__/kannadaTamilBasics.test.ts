import { describe, it, expect } from 'vitest';
import { detectBusinessKind } from '../businessLicences';
import { replaceNumberWordsWithDigits } from '../../utils/guidedFlowHelpers';

describe('Kannada and Tamil business words and numbers', () => {
  it('reads a Kannada and a Tamil tailoring shop as tailoring', () => {
    expect(detectBusinessKind('ಹೊಲಿಗೆ ಅಂಗಡಿ ಶುರು ಮಾಡಬೇಕು')).toBe('tailoring');
    expect(detectBusinessKind('தையல் கடை தொடங்க வேண்டும்')).toBe('tailoring');
  });
  it('reads other common Kannada and Tamil business words', () => {
    expect(detectBusinessKind('ಬ್ಯೂಟಿ ಪಾರ್ಲರ್')).toBe('salon');
    expect(detectBusinessKind('உணவகம்')).toBe('restaurant');
  });
  it('turns Kannada and Tamil number words into digits', () => {
    expect(replaceNumberWordsWithDigits('ಹತ್ತು ಲಕ್ಷ')).toBe('10 ಲಕ್ಷ');
    expect(replaceNumberWordsWithDigits('இருபத்தைந்து லட்சம்')).toBe('25 லட்சம்');
    expect(replaceNumberWordsWithDigits('ಐವತ್ತು ಸಾವಿರ')).toBe('50 ಸಾವಿರ');
  });
});

import { interpretBudget } from '../../utils/guidedFlowHelpers';
describe('Kannada and Tamil budgets through the real budget reader', () => {
  it('reads spoken Kannada and Tamil amounts', () => {
    expect(interpretBudget('ಹತ್ತು ಲಕ್ಷ')).toMatchObject({ kind: 'amount', lakhs: 10 });
    expect(interpretBudget('இருபத்தைந்து லட்சம்')).toMatchObject({ kind: 'amount', lakhs: 25 });
    expect(interpretBudget('ಐವತ್ತು ಸಾವಿರ')).toMatchObject({ kind: 'amount', lakhs: 0.5 });
  });
});
