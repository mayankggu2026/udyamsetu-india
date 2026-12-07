import { describe, it, expect } from 'vitest';
import {
  BUSINESS_KINDS,
  CLOSEST_CHOICES,
  cleanBusinessName,
  detectBusinessKind,
  getBusinessKind,
  pickLang3,
  romanNormalize,
} from '../../data/businessLicences';

// Each business is tested in English, Hindi, Marathi and Roman-script Hinglish/Marathi:
// the same business must give the same answer in every form (round-1 findings U7, U8, U9).
const GROUPS: Array<[string, string[]]> = [
  ['animalFarm', ['poultry farm', 'goat farm', 'मुर्गी पालन', 'बकरी पालन', 'कुक्कुटपालन', 'शेळीपालन', 'murgi palan', 'bakri palan', 'kukkutpalan']],
  ['dairy', ['dairy', 'dairy farm', 'डेयरी', 'दुग्धव्यवसाय', 'दूध का धंधा', 'doodh dairy', 'gai bhains palan']],
  ['cattleFeed', ['cattle feed', 'पशुखाद्य', 'पशु आहार', 'pashu khadya', 'pashu aahar']],
  ['ayushCosmetics', ['ayurvedic products', 'herbal cosmetics', 'आयुर्वेदिक', 'सौंदर्य प्रसाधन', 'ayurvedik dawai']],
  ['cloudKitchen', ['cloud kitchen', 'क्लाउड किचन', 'tiffin service', 'टिफिन सेवा', 'tiffin seva']],
  ['homestay', ['homestay', 'होमस्टे', 'guest house', 'होम स्टे']],
  ['gym', ['gym', 'जिम', 'fitness centre', 'व्यायामशाळा', 'vyayamshala']],
  ['repairShop', ['mobile repair', 'मोबाइल रिपेयर', 'मोबाईल दुरुस्ती', 'mobile repairing shop', 'mobile durusti']],
  ['onlineSelling', ['online selling', 'sell on amazon', 'ऑनलाइन बिक्री', 'ऑनलाइन विक्री', 'online bikri']],
  ['solar', ['solar panel', 'सोलर', 'सौर ऊर्जा', 'solar installation', 'surya urja']],
  ['printing', ['printing press', 'प्रिंटिंग प्रेस', 'छपाई', 'chhapai', 'flex printing']],
  ['jewellery', ['jewellery shop', 'गहने की दुकान', 'सोनार', 'सराफ', 'sonar', 'jewelry']],
  ['handloom', ['handloom', 'हथकरघा', 'हातमाग', 'hathkargha', 'weaving unit']],
  ['tailoring', ['tailoring', 'सिलाई', 'शिवणकाम', 'शिलाई', 'silai', 'shivankaam', 'shivan kaam', 'boutique']],
  ['brickKiln', ['brick kiln', 'ईंट भट्ठा', 'वीटभट्टी', 'eent bhatta', 'vitbhatti']],
  ['localService', ['car wash', 'कार वॉश', 'photo studio', 'फोटो स्टुडिओ', 'फोटो स्टूडियो']],
];

describe('wider business detection, same answer in every language and script', () => {
  for (const [kind, phrases] of GROUPS) {
    for (const phrase of phrases) {
      it(`"${phrase}" -> ${kind}`, () => {
        expect(detectBusinessKind(phrase)).toBe(kind);
      });
    }
  }

  it('still keeps the original businesses right', () => {
    expect(detectBusinessKind('medical store')).toBe('pharmaRetail');
    expect(detectBusinessKind('restaurant')).toBe('restaurant');
    expect(detectBusinessKind('kirana shop')).toBe('retail');
    expect(detectBusinessKind('atta chakki and masala unit')).toBe('food');
  });

  it('does not mistake a cloth shop for tailoring', () => {
    expect(detectBusinessKind('kapde ki dukan')).toBe('retail');
  });

  it('ayurvedic clinic stays a clinic, not an AYUSH factory', () => {
    expect(detectBusinessKind('ayurvedic clinic')).toBe('clinic');
  });

  it('cattle feed is feed, not human food and not dairy', () => {
    expect(detectBusinessKind('cattle feed')).not.toBe('food');
    expect(detectBusinessKind('पशुखाद्य')).toBe('cattleFeed');
  });

  it('unreadable text is unknown', () => {
    expect(detectBusinessKind('xyz abc')).toBe('unknown');
    expect(detectBusinessKind('ठठठ झझझ')).toBe('unknown');
  });
});

describe('romanNormalize', () => {
  it('maps common spelling variants to the same key', () => {
    expect(romanNormalize('Kharid')).toBe(romanNormalize('khareed'));
    expect(romanNormalize('Vyapar')).toBe(romanNormalize('wyapar'));
    expect(romanNormalize('SILAI')).toBe(romanNormalize('sillai'));
  });
});

describe('every business kind has licence text in en, hi and mr', () => {
  for (const [id, kind] of Object.entries(BUSINESS_KINDS)) {
    it(id, () => {
      for (const lang of ['en', 'hi', 'mr'] as const) {
        expect(pickLang3(kind.licences, lang).length).toBeGreaterThan(40);
        expect(pickLang3(kind.label, lang).length).toBeGreaterThan(1);
      }
    });
  }
  it('Marathi licence text uses Latin digits only', () => {
    for (const kind of Object.values(BUSINESS_KINDS)) {
      expect(kind.licences.mr).not.toMatch(/[०-९]/);
      expect(kind.label.mr).not.toMatch(/[०-९]/);
    }
  });
  it('conservative wording: licence text never claims to be final', () => {
    const added = GROUPS.map(([k]) => k).filter((k) => k !== 'tailoring' && k !== 'localService');
    for (const id of added) {
      const kind = getBusinessKind(id as keyof typeof BUSINESS_KINDS);
      expect(kind.licences.en).toMatch(/usually|confirm|check|may|depend|if /i);
    }
  });
});

describe('closest-business choices and clean names', () => {
  it('offers real, distinct kinds', () => {
    expect(new Set(CLOSEST_CHOICES).size).toBe(CLOSEST_CHOICES.length);
    for (const id of CLOSEST_CHOICES) expect(getBusinessKind(id).id).toBe(id);
    expect(CLOSEST_CHOICES.length).toBeGreaterThanOrEqual(8);
  });
  it('shows a short kind label, not the whole sentence', () => {
    const long = 'भाई मेरे पास थोड़ी ज़मीन है गाँव में और मेरी बीवी सिलाई करती है';
    const name = cleanBusinessName(long, detectBusinessKind(long), 'hi');
    expect(name.length).toBeLessThan(30);
    expect(name).not.toContain('ज़मीन');
  });
  it('unknown ideas are trimmed on a word boundary', () => {
    const name = cleanBusinessName('a very long description of something we do not recognise at all', 'unknown', 'en');
    expect(name.endsWith('…')).toBe(true);
    expect(name.length).toBeLessThanOrEqual(29);
  });
});

// Round 3 (R3-7, R3-8, R3-9): the same idea gives the same kind in English, Hindi and Marathi.
import { detectBusinessKind as detectR3 } from '../../data/businessLicences';
describe('round 3: one idea, one kind, in all languages', () => {
  const T: Record<string, [string, string, string][]> = {
    cyberCafe: [['cyber cafe', 'साइबर कैफे', 'सायबर कॅफे'], ['internet cafe', 'इंटरनेट कैफे', 'इंटरनेट कॅफे']],
    pharmaRetail: [['medical store', 'मेडिकल स्टोर', 'औषधाचे दुकान'], ['medicine shop', 'दवाई की दुकान', 'औषधांचे दुकान']],
    autoGarage: [['auto garage', 'ऑटो गैरेज', 'ऑटो गॅरेज'], ['car repair garage', 'गाड़ी रिपेयरिंग गैरेज', 'गाडी दुरुस्ती गॅरेज']],
    food: [['home baker cake shop', 'होम बेकर केक की दुकान', 'होम बेकर केकची दुकान']],
    cloudKitchen: [['office tiffin service', 'ऑफिस टिफिन सेवा', 'ऑफिस टिफिन सेवा']],
    retail: [['paan shop', 'पान की दुकान', 'पानटपरी'], ['fruit cart', 'फल का ठेला', 'फळांची गाडी']],
    restaurant: [['catering', 'कैटरिंग', 'कॅटरिंग'], ['dhaba', 'ढाबा', 'ढाबा']],
    cropFarm: [['plant nursery', 'पौधों की नर्सरी', 'रोपवाटिका']],
    drivingSchool: [['driving school', 'ड्राइविंग स्कूल', 'ड्रायव्हिंग स्कूल']],
    gym: [['yoga class', 'योगा क्लास', 'योगा क्लास']],
  };
  for (const [kind, rows] of Object.entries(T)) {
    for (const [en, hi, mr] of rows) {
      it.each([en, hi, mr])(`${kind}: %s`, (q) => expect(detectR3(q)).toBe(kind));
    }
  }
  it('a cyber cafe card has no food licence', () => {
    expect(BUSINESS_KINDS_R3.cyberCafe.licences.en).not.toMatch(/FSSAI.*needed\./);
    expect(BUSINESS_KINDS_R3.cyberCafe.licences.en).toMatch(/Cyber Cafe/);
  });
  it('a driving school card points to the RTO, not to coaching', () => {
    expect(BUSINESS_KINDS_R3.drivingSchool.licences.en).toMatch(/RTO/);
  });
  it('harmless neighbours keep their kind', () => {
    expect(detectR3('car wash')).toBe('localService');
    expect(detectR3('AC repair')).toBe('repairShop');
    expect(detectR3('PAN card centre')).not.toBe('retail');
  });
});
import { BUSINESS_KINDS as BUSINESS_KINDS_R3 } from '../../data/businessLicences';
