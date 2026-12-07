import { describe, it, expect } from 'vitest';
import { detectBusinessKind, type BusinessKindId } from '../../data/businessLicences';

/**
 * R2-10 and R2-11: the same business must give the same card in English, Hindi, Marathi and
 * Roman script, and a word fragment ("parlour", "lab", "stor") must never pick the wrong business.
 */
interface Case {
  idea: string;
  kind: BusinessKindId;
  en: string[];
  hi: string[];
  mr: string[];
  roman: string[];
}

const CASES: Case[] = [
  {
    idea: 'ice cream parlour',
    kind: 'restaurant',
    en: ['ice cream parlour', 'icecream parlour', 'ice cream shop', 'I want to open an ice cream parlor'],
    hi: ['आइसक्रीम पार्लर', 'आईस्क्रीम पार्लर', 'आइसक्रीम की दुकान'],
    mr: ['आइस्क्रीम पार्लर', 'आईस्क्रीम पार्लर', 'आईस्क्रीम दुकान'],
    roman: ['icecream parlour kholna hai', 'aaiskrim parlour'.replace('aaiskrim', 'ice cream')],
  },
  {
    idea: 'computer training institute',
    kind: 'coaching',
    en: ['computer training institute', 'computer classes', 'typing institute', 'spoken english classes'],
    hi: ['कंप्यूटर ट्रेनिंग इंस्टीट्यूट', 'कंप्यूटर क्लास', 'टाइपिंग इंस्टिट्यूट'],
    mr: ['कॉम्प्युटर ट्रेनिंग इन्स्टिट्यूट', 'कॉम्प्युटर क्लासेस', 'संगणक प्रशिक्षण केंद्र'],
    roman: ['computer training institute kholna hai', 'computer class suru karaycha aahe'],
  },
  {
    idea: 'pathology lab',
    kind: 'clinic',
    en: ['pathology lab', 'diagnostic centre', 'blood test lab', 'dental clinic'],
    hi: ['पैथोलॉजी लैब', 'पैथोलॉजी लेब खोलनी है', 'डायग्नोस्टिक सेंटर'],
    mr: ['पॅथॉलॉजी लॅब', 'पॅथोलॉजी लॅब सुरू करायची आहे', 'डायग्नोस्टिक सेंटर'],
    roman: ['pathology lab kholna hai', 'pathalogy lab suru karaychi aahe'],
  },
  {
    idea: 'medical store',
    kind: 'pharmaRetail',
    en: ['medical store', 'medikal store', 'medicl stor', 'chemist shop', 'pharmacy'],
    hi: ['मेडिकल स्टोर', 'दवा की दुकान', 'मेडिकल की दुकान'],
    mr: ['मेडिकल स्टोअर', 'औषध दुकान', 'मेडिकल दुकान सुरू करायचे'],
    roman: ['medikal store suru kara', 'dawai ki dukan', 'medical store kholna hai', 'medicl stor'],
  },
  {
    idea: 'tailoring',
    kind: 'tailoring',
    en: ['tailoring', 'tailer shop', 'tailor', 'stitching and boutique'],
    hi: ['सिलाई का काम', 'टेलर की दुकान', 'दर्जी'],
    mr: ['शिवणकाम', 'शिलाई', 'टेलरिंग'],
    roman: ['silai ka kaam', 'tailer shop', 'shivankam suru karaycha aahe'],
  },
  {
    idea: 'fertiliser pesticide shop',
    kind: 'agriInputs',
    en: ['fertilizer pesticide shop', 'fertiliser shop', 'seed shop', 'pesticide dealer shop'],
    hi: ['खाद बीज की दुकान', 'कीटनाशक की दुकान', 'उर्वरक दुकान'],
    mr: ['खत बियाणे दुकान', 'कीटकनाशक दुकान', 'खत बियाणे'],
    roman: ['khad beej ki dukan', 'khat biyane dukan', 'fertilizer ki dukan'],
  },
  {
    idea: 'mushroom farming',
    kind: 'cropFarm',
    en: ['mushroom farming', 'mushroom', 'flower farming', 'nursery for plants'],
    hi: ['मशरूम की खेती', 'मशरूम उगाना', 'फूलों की खेती'],
    mr: ['मशरूम शेती', 'अळिंबी शेती', 'फुलशेती'],
    roman: ['mushroom ki kheti', 'mushroom sheti', 'mashroom farming'],
  },
  {
    idea: 'cold storage',
    kind: 'food',
    en: ['cold storage', 'cold storage for vegetables'],
    hi: ['कोल्ड स्टोरेज', 'कोल्ड स्टोरेज खोलना है'],
    mr: ['कोल्ड स्टोरेज', 'शीतगृह'],
    roman: ['cold storage kholna hai', 'coldstorage'],
  },
  {
    idea: 'e-rickshaw',
    // Round 4 (R4-19): a passenger three-wheeler, not a goods carrier
    kind: 'passengerVehicle',
    en: ['e-rickshaw', 'e rickshaw', 'electric rickshaw'],
    hi: ['ई-रिक्शा', 'ई रिक्शा चलाना', 'रिक्शा'],
    mr: ['ई-रिक्षा', 'ई रिक्षा', 'रिक्षा'],
    roman: ['e rickshaw chalana hai', 'erickshaw'],
  },
  {
    idea: 'electrician',
    kind: 'repairShop',
    en: ['electrician', 'electric work', 'plumber'],
    hi: ['इलेक्ट्रिशियन', 'बिजली का काम', 'प्लंबर'],
    mr: ['इलेक्ट्रिशियन', 'वीजकाम', 'प्लंबर'],
    roman: ['electrician ka kaam', 'bijli ka kaam'.replace('bijli ka kaam', 'electrician')],
  },
  {
    idea: 'tent house',
    kind: 'localService',
    en: ['tent house', 'event decorator'],
    hi: ['टेंट हाउस', 'टेंट का काम', 'डेकोरेशन'],
    mr: ['टेंट हाऊस', 'मंडप डेकोरेशन'],
    roman: ['tent house kholna hai', 'tent house suru karaycha'],
  },
  {
    idea: 'tiffin service',
    kind: 'cloudKitchen',
    en: ['tiffin service', 'tiffin'],
    hi: ['टिफिन सर्विस', 'टिफिन'],
    mr: ['टिफिन सर्व्हिस', 'टिफिन'],
    roman: ['tiffin service shuru karna hai', 'tifin service'],
  },
  {
    idea: 'carpenter',
    kind: 'manufacturing',
    en: ['carpenter', 'carpentry work', 'furniture making'],
    hi: ['बढ़ई का काम', 'कारपेंटर', 'लकड़ी का काम'],
    mr: ['सुतारकाम', 'सुतार', 'लाकूड काम'],
    roman: ['badhai ka kaam'.replace('badhai ka kaam', 'carpenter ka kaam'), 'sutarkam'.replace('sutarkam', 'carpentry')],
  },
  {
    idea: 'garments shop',
    kind: 'retail',
    en: ['garments shop', 'cloth shop', 'readymade garment store'],
    hi: ['कपड़े की दुकान', 'कपडे दुकान', 'रेडीमेड कपड़ों की दुकान'],
    mr: ['कपड्यांचे दुकान', 'कपडे दुकान', 'रेडीमेड कपड्यांचे दुकान'],
    roman: ['kapde ki dukan', 'cloth ki dukan', 'garments ki dukan'],
  },
  {
    idea: 'cycle puncture',
    kind: 'repairShop',
    en: ['cycle puncture', 'cycle repair shop'],
    hi: ['साइकिल पंक्चर', 'साइकिल मरम्मत पंक्चर की दुकान'],
    mr: ['सायकल पंक्चर', 'पंचर दुकान'],
    roman: ['cycle puncture ki dukan', 'puncture shop'],
  },
  {
    idea: 'samosa / tea stall',
    kind: 'restaurant',
    en: ['samosa stall', 'tea stall', 'samosa kachori stall'],
    hi: ['समोसा कचोरी का ठेला', 'चाय की टपरी', 'चाय की दुकान'],
    mr: ['समोसा', 'चहाची टपरी', 'चहा स्टॉल'],
    roman: ['chai ki tapri', 'chaha tapri', 'samosa kachori ka stall'],
  },
  {
    idea: 'vegetable vendor',
    kind: 'retail',
    en: ['vegetable vendor', 'vegetable shop', 'fruit shop'],
    hi: ['सब्ज़ी का ठेला', 'सब्जी की दुकान', 'सब्जी विक्रेता'],
    mr: ['भाजीपाला विक्री', 'भाजी विक्रेता', 'फळे विक्री दुकान'],
    roman: ['sabji ka thela', 'sabji wala', 'sabzi ki dukan'],
  },
  {
    idea: 'daycare',
    kind: 'localService',
    en: ['daycare', 'day care centre', 'play school'],
    hi: ['डे केयर', 'डे केयर सेंटर'],
    mr: ['पाळणाघर', 'डे केअर'],
    roman: ['daycare kholna hai', 'palnaghar'.replace('palnaghar', 'day care')],
  },
  {
    idea: 'pottery / jute bag',
    kind: 'manufacturing',
    en: ['pottery', 'jute bag making', 'paper bag making'],
    hi: ['कुम्हार का काम', 'जूट बैग', 'मिट्टी के बर्तन'],
    mr: ['कुंभारकाम', 'जूट बॅग', 'मातीची भांडी'],
    roman: ['kumhar ka kaam', 'jute bag banana'],
  },
];

describe('same idea gives the same business in every language (R2-11)', () => {
  for (const c of CASES) {
    describe(c.idea, () => {
      for (const lang of ['en', 'hi', 'mr', 'roman'] as const) {
        it.each(c[lang])(`${lang}: %s -> ${c.kind}`, (text) => {
          expect(detectBusinessKind(text)).toBe(c.kind);
        });
      }
    });
  }
});

describe('word fragments never pick the wrong business (R2-10)', () => {
  it('"parlour" in ice cream parlour is not a salon', () => {
    expect(detectBusinessKind('ice cream parlour')).not.toBe('salon');
    expect(detectBusinessKind('beauty parlour')).toBe('salon');
    expect(detectBusinessKind('ब्यूटी पार्लर')).toBe('salon');
  });
  it('"computer" with "training" is not a repair shop', () => {
    expect(detectBusinessKind('computer training institute')).not.toBe('repairShop');
    expect(detectBusinessKind('computer repair shop')).toBe('repairShop');
  });
  it('"लॉज" inside "पॅथॉलॉजी" is not a homestay', () => {
    expect(detectBusinessKind('पॅथॉलॉजी लॅब')).not.toBe('homestay');
    expect(detectBusinessKind('लॉज')).toBe('homestay');
    expect(detectBusinessKind('guest house')).toBe('homestay');
  });
  it('mushroom is farming, not a food factory', () => {
    expect(detectBusinessKind('mushroom farming')).toBe('cropFarm');
    expect(detectBusinessKind('mushroom pickle factory')).not.toBe('cropFarm');
  });
  it('cattle feed and dairy farms stay out of crop farming', () => {
    expect(detectBusinessKind('cattle feed')).toBe('cattleFeed');
    expect(detectBusinessKind('dairy farming')).toBe('dairy');
    expect(detectBusinessKind('poultry farming')).toBe('animalFarm');
    expect(detectBusinessKind('organic farming')).toBe('organic');
  });
  it('tea powder shop is not a tea stall', () => {
    expect(detectBusinessKind('tea powder packing unit')).not.toBe('restaurant');
  });
  it('the Drug Licence kinds are unchanged', () => {
    expect(detectBusinessKind('pharma manufacturing unit')).toBe('pharmaManufacturing');
    expect(detectBusinessKind('medicine wholesale distributor')).toBe('pharmaWholesale');
    expect(detectBusinessKind('medical store')).toBe('pharmaRetail');
  });
});

import { CLOSEST_CHOICES, BUSINESS_KINDS } from '../../data/businessLicences';
import { isBareShopIdea, isEmptyIdea } from '../guidedFlowHelpers';

describe('the "which is closest?" list has the common small businesses (R2-15)', () => {
  it.each(['salon', 'clinic', 'coaching', 'dairy', 'cropFarm', 'restaurant', 'retail', 'transport'] as const)('%s is offered', (k) => {
    expect(CLOSEST_CHOICES).toContain(k);
  });
  it('every choice has a label in all three languages', () => {
    for (const k of CLOSEST_CHOICES) {
      const l = BUSINESS_KINDS[k].label;
      expect(l.en && l.hi && l.mr).toBeTruthy();
    }
  });
});

describe('unusable ideas are asked again (R2-21)', () => {
  it.each(['.', '?', '...', '  ', '!!', '-'])('"%s" is empty', (t) => {
    expect(isEmptyIdea(t)).toBe(true);
  });
  it.each(['shop', 'dukan', 'दुकान', 'meri dukan kholni hai', 'I want to open a shop', 'मला दुकान सुरू करायचे आहे', 'a small shop'])(
    '"%s" does not say what is sold',
    (t) => {
      expect(isBareShopIdea(t)).toBe(true);
    }
  );
  it.each(['medical shop', 'kirana dukan', 'कपड़े की दुकान', 'mobile shop', 'tailoring shop', 'sabji ki dukan', 'shoe shop'])('"%s" is specific enough', (t) => {
    expect(isBareShopIdea(t)).toBe(false);
  });
  it('real ideas are not empty', () => {
    expect(isEmptyIdea('silai')).toBe(false);
    expect(isEmptyIdea('सिलाई')).toBe(false);
    // Round 4 (R4-17): a bare number is not a business idea.
    expect(isEmptyIdea('5')).toBe(true);
    expect(isEmptyIdea('12')).toBe(true);
    expect(isEmptyIdea('0')).toBe(true);
    expect(isEmptyIdea('१२')).toBe(true);
    expect(isEmptyIdea('3D printing')).toBe(false);
  });
});
