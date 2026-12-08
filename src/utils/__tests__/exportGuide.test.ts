import { describe, expect, it } from 'vitest';
import { BUSINESS_KINDS, type BusinessKindId } from '../../data/businessLicences';
import {
  EXPORT_GUIDE_COPY,
  RATE_SCHEME_LINE,
  allVisibleText,
  effectiveStatus,
  getExportCard,
  getStartGuide,
  hasExportCard,
} from '../../data/exportGuide';
import { RAW_COMMON_STEPS, RAW_KIND_GUIDES, RAW_SCHEMES } from '../../data/exportGuideData';

const KINDS = Object.keys(BUSINESS_KINDS) as BusinessKindId[];
const LANGS = ['en', 'hi', 'mr'] as const;

// Rupee amounts, percentages and lakh/crore wording. The only money figure allowed is the IEC fee (Rs 500).
const MONEY = /(%|₹|\bRs\.?\s?\d|\bINR\b|\blakh|\bcrore|लाख|करोड़|करोड|कोटी|कोटि)/i;
const withoutIecFee = (s: string) => s.replace(/Rs 500\b/g, '');

const EXPECTED_EXPORT_KINDS: BusinessKindId[] = [
  'pharmaManufacturing',
  'food',
  'tailoring',
  'coaching',
  'itServices',
  'manufacturing',
  'ayushCosmetics',
  'onlineSelling',
  'jewellery',
  'handloom',
  'organic',
  'cropFarm',
];

describe('start guide', () => {
  it('has research data for every business kind', () => {
    for (const k of KINDS) expect(RAW_KIND_GUIDES[k], k).toBeDefined();
  });

  it('every business kind resolves to a guide in English, Hindi and Marathi', () => {
    for (const k of KINDS) {
      const lens = LANGS.map((l) => getStartGuide(k, l).steps.length);
      expect(lens[0], k).toBeGreaterThan(3);
      expect(new Set(lens).size, `${k} step counts differ: ${lens}`).toBe(1);
      for (const l of LANGS) {
        for (const step of getStartGuide(k, l).steps) {
          expect(step.trim().length, `${k}/${l}`).toBeGreaterThan(10);
          expect(step.startsWith('@'), `${k}/${l} unresolved ref`).toBe(false);
        }
        expect(getStartGuide(k, l).speech.length).toBeGreaterThan(50);
      }
    }
  });

  it('Hindi and Marathi guides really are in Devanagari', () => {
    for (const k of KINDS) {
      for (const l of ['hi', 'mr'] as const) {
        const text = getStartGuide(k, l).steps.join(' ');
        expect(/[ऀ-ॿ]/.test(text), `${k}/${l}`).toBe(true);
      }
    }
  });

  it('every @id reference resolves in all three languages', () => {
    for (const k of KINDS) {
      for (const l of LANGS) {
        for (const step of RAW_KIND_GUIDES[k].startSteps[l]) {
          if (!step.startsWith('@')) continue;
          const c = RAW_COMMON_STEPS[step.slice(1)];
          expect(c, `${k}: ${step}`).toBeDefined();
          expect(c.en && c.hi && c.mr, `${k}: ${step}`).toBeTruthy();
        }
      }
    }
    // same @id at the same position in all three languages
    for (const k of KINDS) {
      const g = RAW_KIND_GUIDES[k].startSteps;
      g.en.forEach((s, i) => {
        if (s.startsWith('@')) {
          expect(g.hi[i], k).toBe(s);
          expect(g.mr[i], k).toBe(s);
        }
      });
    }
  });

  it('every scheme a kind points to exists in the catalogue', () => {
    for (const k of KINDS) for (const r of RAW_KIND_GUIDES[k].subsidies) expect(RAW_SCHEMES[r.ref], `${k}:${r.ref}`).toBeDefined();
  });
});

describe('export card', () => {
  it('shows only for HIGH or MEDIUM export potential', () => {
    const shown = KINDS.filter((k) => hasExportCard(k));
    expect(shown.sort()).toEqual([...EXPECTED_EXPORT_KINDS].sort());
    for (const k of KINDS) {
      const p = RAW_KIND_GUIDES[k].exportPotential;
      for (const l of LANGS) {
        const card = getExportCard(k, l);
        if (p === 'HIGH' || p === 'MEDIUM') expect(card, `${k}/${l}`).not.toBeNull();
        else expect(card, `${k}/${l} must be hidden`).toBeNull();
      }
    }
  });

  it('is hidden for the kinds that cannot export', () => {
    for (const k of ['salon', 'restaurant', 'drivingSchool', 'gym', 'repairShop', 'pharmaRetail', 'dairy', 'retail', 'clinic', 'unknown'] as BusinessKindId[]) {
      expect(getExportCard(k, 'en'), k).toBeNull();
    }
  });

  it('has notes and first steps in all three languages', () => {
    for (const k of EXPECTED_EXPORT_KINDS) {
      for (const l of LANGS) {
        const c = getExportCard(k, l)!;
        expect(c.notes.length, `${k}/${l}`).toBeGreaterThan(40);
        expect(c.firstSteps.length).toBeGreaterThanOrEqual(6);
        expect(c.speech.length).toBeGreaterThan(100);
      }
    }
  });
});

describe('scheme display rules', () => {
  it('never shows a LAPSED or REPLACED scheme', () => {
    const dead = Object.values(RAW_SCHEMES).filter((s) => s.status === 'LAPSED' || s.status === 'REPLACED');
    expect(dead.length).toBeGreaterThan(0); // the catalogue does list them, the display must hide them
    for (const k of KINDS) {
      for (const l of LANGS) {
        const lines = [...getStartGuide(k, l).schemes, ...(getExportCard(k, l)?.schemes ?? [])];
        for (const line of lines) {
          expect(dead.map((d) => d.id), `${k}/${l}`).not.toContain(line.id);
          expect(RAW_SCHEMES[line.id].status).not.toBe('LAPSED');
          expect(RAW_SCHEMES[line.id].status).not.toBe('REPLACED');
        }
        const all = allVisibleText(k, l).join(' \n ');
        expect(all, `${k}/${l}`).not.toMatch(/Interest Equali[sz]ation/i);
        expect(all, `${k}/${l}`).not.toMatch(/Market Access Initiative/i);
        expect(all, `${k}/${l}`).not.toMatch(/\b(IES|MAI)\b/);
        expect(all, `${k}/${l}`).not.toMatch(/\b(LAPSED|REPLACED|UNSURE)\b/);
      }
    }
  });

  it('shows UNSURE schemes by name only, with "ask your DIC" and no numbers', () => {
    let seen = 0;
    for (const k of KINDS) {
      for (const l of LANGS) {
        const lines = [...getStartGuide(k, l).schemes, ...(getExportCard(k, l)?.schemes ?? [])];
        for (const line of lines) {
          if (effectiveStatus(RAW_SCHEMES[line.id]) !== 'UNSURE') continue;
          seen++;
          expect(line.unsure).toBe(true);
          expect(line.text).toBe(EXPORT_GUIDE_COPY.askDic[l]);
          expect(/\d/.test(line.text), `${k}/${l}/${line.id}`).toBe(false);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('ZED is shown as "ask your DIC" because its continuation is not confirmed', () => {
    const z = getExportCard('manufacturing', 'en')!.schemes.find((x) => x.id === 'zed')!;
    expect(z.unsure).toBe(true);
    expect(z.text).toBe(EXPORT_GUIDE_COPY.askDic.en);
    expect(z.fit).toBeNull();
  });

  it('RoDTEP and RoSCTL only say "check DGFT" and when the period ends', () => {
    let seen = 0;
    for (const k of KINDS) {
      for (const l of LANGS) {
        for (const line of getExportCard(k, l)?.schemes ?? []) {
          if (line.id !== 'rodtep' && line.id !== 'rosctl') continue;
          seen++;
          expect(line.text).toBe(RATE_SCHEME_LINE[l]);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(RATE_SCHEME_LINE.en).toContain('DGFT');
    expect(RATE_SCHEME_LINE.en).toContain('31 Dec 2026');
  });

  it('carries no rupee amount, percentage or rate anywhere (only the IEC fee is allowed)', () => {
    for (const k of KINDS) {
      for (const l of LANGS) {
        for (const text of allVisibleText(k, l)) {
          expect(MONEY.test(withoutIecFee(text)), `${k}/${l}: ${text.slice(0, 100)}`).toBe(false);
        }
      }
    }
  });

  it('shows no digits at all for duty drawback, EPCG, Advance Authorisation, MIDH, PMMSY and PMEGP lines', () => {
    const watched = new Set(['drawback', 'epcg', 'advance_auth', 'midh', 'pmmsy', 'pmegp']);
    let seen = 0;
    for (const k of KINDS) {
      for (const l of LANGS) {
        const lines = [...getStartGuide(k, l).schemes, ...(getExportCard(k, l)?.schemes ?? [])];
        for (const line of lines) {
          if (!watched.has(line.id)) continue;
          seen++;
          expect(/\d/.test(line.text), `${k}/${l}/${line.id}: ${line.text}`).toBe(false);
        }
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('every scheme line carries an official https link and its domain', () => {
    for (const k of KINDS) {
      for (const l of LANGS) {
        const lines = [...getStartGuide(k, l).schemes, ...(getExportCard(k, l)?.schemes ?? [])];
        for (const line of lines) {
          expect(line.url, `${k}/${line.id}`).toMatch(/^https:\/\//);
          expect(line.domain).toMatch(/\.(gov\.in|in|com|org)$/);
          expect(line.url).toContain(line.domain);
        }
      }
    }
  });

  it('does not leak internal ids or research remarks', () => {
    // Only the camelCase ids (plain words like "retail" are normal English).
    const ids = new RegExp(`\\b(${KINDS.filter((x) => /[A-Z]/.test(x)).join('|')})\\b`);
    for (const k of KINDS) {
      for (const l of LANGS) {
        for (const text of allVisibleText(k, l)) {
          expect(text, `${k}/${l}`).not.toMatch(ids);
          expect(text).not.toMatch(/\bthe user\b|\bI read\b|researched|research agent/i);
        }
      }
    }
  });

  it('has the "Indicative, confirm with DIC/DGFT" line in all three languages', () => {
    for (const l of LANGS) expect(EXPORT_GUIDE_COPY.indicative[l]).toMatch(/DIC\/DGFT/);
  });
});
