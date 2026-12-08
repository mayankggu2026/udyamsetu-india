// Round 5 (R5-4): every number 1-99 x every unit x every script must be read exactly, or the answer must be "ask again". Never a silent drop.
import { describe, it, expect } from 'vitest';
import { interpretBudget } from '../guidedFlowHelpers';

// Independent hand-written lists (not taken from the implementation tables).
const HI = 'x एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'.split(' ');
const MR = 'x एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस एकेचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एकावन्न बावन्न त्रेपन्न चौपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एक्काहत्तर बाहत्तर त्र्याहत्तर चौर्‍याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी एक्क्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्क्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्व्याण्णव'.split(' ');
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const EN = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const DEVDIG = (n: number) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x0966 + Number(d)));

const UNITS: Array<[string, number, string[]]> = [
  ['lakh', 1, ['lakh', 'lakhs', 'lac', 'लाख']],
  ['crore', 100, ['crore', 'करोड़', 'करोड', 'कोटी']],
  ['thousand', 0.01, ['thousand', 'hazar', 'हज़ार', 'हजार']],
];
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

describe('R5-4: numbers 1-99 x unit x script', () => {
  const failures: string[] = [];
  let checked = 0;
  for (let n = 1; n <= 99; n += 1) {
    for (const [, mult, words] of UNITS) {
      for (const u of words) {
        const forms = [String(n), DEVDIG(n), EN(n), HI[n], MR[n]];
        for (const f of forms) {
          const isDevUnit = /[ऀ-ॿ]/.test(u);
          const isDevNum = /[ऀ-ॿ]/.test(f);
          // keep the script sensible (Devanagari number with a Devanagari unit; English words with a Roman unit)
          if (/^[a-z ]+$/.test(f) && isDevUnit) continue;
          if (isDevNum && !/^\d+$/.test(DEVDIG(n)) && /^[०-९]+$/.test(f) === false && !isDevUnit) continue;
          const q = `${f} ${u}`;
          const r = interpretBudget(q);
          checked += 1;
          const want = Number((n * mult).toFixed(2));
          if (!(r.kind === 'amount' && near(r.lakhs, want))) failures.push(`${q} => ${JSON.stringify(r)} want ${want}`);
        }
      }
    }
  }
  it('every combination is read exactly', () => {
    expect(checked).toBeGreaterThan(2000);
    expect(failures.slice(0, 20)).toEqual([]);
  });

  it('compound "N lakh M thousand" in en / hi / mr never drops the thousands', () => {
    const bad: string[] = [];
    for (let m = 1; m <= 99; m += 1) {
      const cases: Array<[string, number]> = [
        [`4 lakh ${m} thousand`, 4 + m / 100],
        [`four lakh ${EN(m)} thousand`, 4 + m / 100],
        [`चार लाख ${HI[m]} हज़ार`, 4 + m / 100],
        [`चार लाख ${HI[m]} हजार`, 4 + m / 100],
        [`चार लाख ${MR[m]} हजार`, 4 + m / 100],
        [`सात लाख ${MR[m]} हजार`, 7 + m / 100],
      ];
      for (const [q, want] of cases) {
        const r = interpretBudget(q);
        if (!(r.kind === 'amount' && near(r.lakhs, Number(want.toFixed(2))))) bad.push(`${q} => ${JSON.stringify(r)}`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('the named R5 inputs', () => {
    const t = (q: string) => interpretBudget(q);
    expect(t('चार लाख सत्तासी हज़ार')).toEqual({ kind: 'amount', lakhs: 4.87 });
    expect(t('चार लाख एकावन्न हजार')).toEqual({ kind: 'amount', lakhs: 4.51 });
    expect(t('सात लाख पंचाहत्तर हजार')).toEqual({ kind: 'amount', lakhs: 7.75 });
    expect(t('around ten to twelve lakh').kind).toBe('none');
    expect(t('10-12 lakh').kind).toBe('none');
    expect(t('fifteen hundred thousand')).toEqual({ kind: 'amount', lakhs: 15 });
    expect(t('half a crore')).toEqual({ kind: 'amount', lakhs: 50 });
    expect(t('quarter crore')).toEqual({ kind: 'amount', lakhs: 25 });
    expect(t('saadhe baarah lakh')).toEqual({ kind: 'amount', lakhs: 12.5 });
    expect(t('dida crore')).toEqual({ kind: 'amount', lakhs: 150 });
    expect(t('पंचाहत्तर लाख')).toEqual({ kind: 'amount', lakhs: 75 });
    expect(t('सत्तासी लाख')).toEqual({ kind: 'amount', lakhs: 87 });
    expect(t('पंचानवे लाख')).toEqual({ kind: 'amount', lakhs: 95 });
    expect(t('एकावन्न लाख')).toEqual({ kind: 'amount', lakhs: 51 });
  });

  it('an unreadable part is asked again, never dropped', () => {
    expect(interpretBudget('चार लाख सत्ताबी हजार').kind).toBe('none');
    expect(interpretBudget('4 lakh and sixty xyz thousand').kind).toBe('none');
  });
});
