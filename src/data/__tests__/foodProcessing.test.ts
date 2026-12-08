import { describe, it, expect } from 'vitest';
import { detectBusinessKind, BUSINESS_KINDS } from '../businessLicences';

describe('food processing units are recognised as food', () => {
  const foodIdeas = [
    'garlic and ginger powder', 'ginger garlic paste unit', 'lahsun adrak powder making', 'लहसुन अदरक पाउडर बनाना है', 'आले लसूण पावडर',
    'haldi powder manufacturing', 'red chilli powder unit', 'tomato ketchup and sauce', 'fruit pulp and jam unit', 'dal mill', 'makhana processing',
    'मखाना प्रोसेसिंग', 'dehydrated vegetable unit', 'jaggery making', 'ragi and millet flour', 'sattu making', 'banana chips and potato wafers',
    'cashew processing', 'food processing unit', 'अन्न प्रक्रिया उद्योग', 'हळद पावडर उद्योग', 'noodles and pasta unit',
  ];
  for (const idea of foodIdeas) {
    it(`"${idea}" is food`, () => expect(detectBusinessKind(idea)).toBe('food'));
  }

  it('does not steal other businesses', () => {
    expect(detectBusinessKind('pharma powder manufacturing unit')).toBe('pharmaManufacturing');
    expect(detectBusinessKind('face powder cosmetics')).toBe('ayushCosmetics');
    expect(detectBusinessKind('tailoring shop')).toBe('tailoring');
    expect(detectBusinessKind('medical store')).toBe('pharmaRetail');
    expect(detectBusinessKind('cement manufacturing')).toBe('manufacturing');
  });

  it('the food licence card mentions processing units in en, hi and mr', () => {
    const k = (BUSINESS_KINDS as Record<string, any>).food;
    expect(k.licences.en).toContain('processing unit');
    expect(k.licences.hi).toContain('लीगल मेट्रोलॉजी');
    expect(k.licences.mr).toContain('वैधमापनशास्त्र');
  });
});
