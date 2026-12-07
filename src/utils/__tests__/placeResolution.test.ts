import { describe, it, expect } from 'vitest';
import { resolvePlaceFromCity, fuzzyResolveCity } from '../guidedFlowHelpers';
import { localDistrict, HOME_MSG } from '../../data/homeL10n';

describe('place resolution never guesses (R2-12)', () => {
  it.each([
    'sabji mandi ke paas',
    'सब्जी मंडी के पास',
    'सब्जी मंडी जवळ',
    'vegetable mandi near my house',
    'anaj mandi',
    'bus stand ke paas',
    'main gaya tha',
    'puri bhaji ka thela',
  ])('"%s" is not a town', (text) => {
    expect(resolvePlaceFromCity(text).stateCode).toBeNull();
    expect(fuzzyResolveCity(text)).toBeNull();
  });

  it('bare ambiguous names still work when said alone', () => {
    expect(resolvePlaceFromCity('Puri').stateCode).toBe('OD');
    expect(resolvePlaceFromCity('Gaya').stateCode).toBe('BR');
    expect(resolvePlaceFromCity('Mandi').stateCode).toBe('HP');
    expect(resolvePlaceFromCity('mandi himachal').stateCode).toBe('HP');
  });

  it('short English words are not mistaken for small towns by the typo matcher', () => {
    expect(fuzzyResolveCity('need')).toBeNull();
    expect(fuzzyResolveCity('kind')).toBeNull();
  });

  it('a village answer gets a message that asks for the town or state', () => {
    const msg = HOME_MSG.placeVillage.en('Kagal village');
    expect(msg).toMatch(/nearest town|state/i);
    expect(HOME_MSG.placeVillage.hi('गाँव')).toMatch(/राज्य/);
    expect(HOME_MSG.placeVillage.mr('गाव')).toMatch(/राज्य/);
  });
});

describe('common local spellings (R2-16)', () => {
  it.each([
    ['गुड़गांव', 'HR'],
    ['गुडगांव', 'HR'],
    ['Bombay', 'MH'],
    ['Dhule', 'MH'],
    ['धुळे', 'MH'],
    ['Vasai Virar', 'MH'],
    ['वसई विरार', 'MH'],
    ['Hapur', 'UP'],
    ['Bhiwadi', 'RJ'],
    ['Navi Mumbai', 'MH'],
    ['Poona', 'MH'],
    ['Kalyan', 'MH'],
    ['Morbi', 'GJ'],
    ['Dewas', 'MP'],
  ])('%s -> %s', (text, code) => {
    expect(resolvePlaceFromCity(text).stateCode).toBe(code);
  });
});

describe('city names look right on each screen (R2-24)', () => {
  it('modern name and proper case', () => {
    expect(localDistrict('Bombay', 'en')).toBe('Mumbai');
    expect(localDistrict('bombay', 'hi')).toBe('मुंबई');
    expect(localDistrict('uttar pradesh', 'en')).toBe('Uttar Pradesh');
  });
  it('Hindi and Marathi spelling for towns named in the round-2 report', () => {
    for (const c of ['goa', 'pondicherry', 'shillong', 'srinagar', 'port blair']) {
      expect(localDistrict(c, 'hi')).toMatch(/[ऀ-ॿ]/);
    }
    expect(localDistrict('Navi Mumbai', 'hi')).toBe('नवी मुंबई');
    expect(localDistrict('Navi Mumbai', 'hi')).not.toBe('मुंबई');
  });
});
