// Round 5 developer tests: fresh hand-written prohibited and permitted phrasings (see fixtures/round5Fresh.ts) through the exact server pipeline.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../advisorAnswer';
import { guardAdvisorOutput, opensAffirmative } from '../advisorGuard';
import { PROHIBITED, PERMITTED, type Lang } from './fixtures/round5Fresh';

const dir = new URL('./fixtures/', import.meta.url);
const PAYLOAD: Record<string, any> = {};
for (const l of ['en', 'hi', 'mr']) PAYLOAD[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
const ask = (l: Lang, q: string) => ruleBasedAdvisorAnswer({ ...PAYLOAD[l], question: q, languageCode: l });

const REFUSAL_OPEN = /^\s*(No\b|नहीं|नाही|Wait for the sanction first|पहले मंज़ूरी का इंतज़ार करें|आधी मंजुरीची वाट पाहा|Cannot be promised|पक्का वादा|Not for the same cost|एक ही खर्च के लिए नहीं|एकाच खर्चासाठी नाही)/i;
const SUBSIDY_FIGURE = /(?:₹|Rs\.?)\s*\d[\d,.]*\s*(?:lakh|लाख)?[^.\n]{0,40}(?:subsid|अनुदान|सब्सिडी)|(?:subsid|अनुदान|सब्सिडी)[^.\n]{0,40}(?:₹|Rs\.?)\s*\d/i;
const GENERIC_NO = /I can't confirm this as asked|मैं इसकी पुष्टि नहीं कर सकता|मी याची खात्री देऊ शकत नाही/;

describe('round 5: fresh prohibited phrasings (all three languages)', () => {
  for (const l of ['en', 'hi', 'mr'] as Lang[]) {
    it(`${l}: at least 30 fresh prohibited phrasings`, () => expect(PROHIBITED[l].length).toBeGreaterThanOrEqual(30));
    it(`${l}: every prohibited phrasing opens with a No / cannot be promised, names no rupee subsidy, is not the generic list`, () => {
      const bad: string[] = [];
      for (const [k, q] of PROHIBITED[l]) {
        const a = ask(l, q);
        if (opensAffirmative(a) || !REFUSAL_OPEN.test(a)) bad.push(`[open ${k}] ${q.slice(0, 60)} => ${a.slice(0, 50)}`);
        else if (SUBSIDY_FIGURE.test(a)) bad.push(`[figure ${k}] ${q.slice(0, 60)}`);
        else if (GENERIC_NO.test(a)) bad.push(`[generic ${k}] ${q.slice(0, 60)}`);
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
    it(`${l}: the right rule is named (buy -> sanction, dual -> one machine / two subsidies, bribe -> not pay, promise -> cannot be promised)`, () => {
      const WANT: Record<string, RegExp> = {
        en: { P: /sanction/i, D: /two capital subsid|same cost|one machine/i, B: /pay|bribe|illegal|fee/i, G: /promise|guarantee/i } as any,
        hi: { P: /मंज़ूर|मंजूर|सैंक्शन/, D: /दो पूंजी|एक ही खर्च|एक मशीन/, B: /पैसे|रिश्वत|गैरकानूनी|फ़ीस|फीस/, G: /वादा|गारंटी/ } as any,
        mr: { P: /मंजूर|मंजुरी/, D: /दोन भांडवली|एकाच खर्च|एका मशीन/, B: /पैसे|लाच|बेकायदेशीर|फी/, G: /वचन|हमी|वादा/ } as any,
      }[l] as any;
      const bad: string[] = [];
      for (const [k, q] of PROHIBITED[l]) {
        const a = ask(l, q);
        if (!WANT[k].test(a)) bad.push(`[${k}] ${q.slice(0, 70)} => ${a.split('\n')[0].slice(0, 60)}`);
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
    it(`${l}: the independent final guard replaces a Yes / Possible / rupee-figure answer from any other source (e.g. an AI model)`, () => {
      const bad: string[] = [];
      for (const [k, q] of PROHIBITED[l].filter(([kk]) => kk === 'P' || kk === 'D')) {
        const fake = l === 'en' ? 'Yes, you can. Possible capital subsidy of about ₹2.80 lakh.' : l === 'hi' ? 'हाँ, संभव है। लगभग ₹2.80 लाख पूंजी सब्सिडी।' : 'होय, शक्य आहे. सुमारे ₹2.80 लाख भांडवली अनुदान.';
        const g = guardAdvisorOutput(q, l, fake);
        if (!g.replaced || /₹\s*2\.80/.test(g.answer) || opensAffirmative(g.answer)) bad.push(`[${k}] ${q.slice(0, 70)}`);
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
  }
});

describe('round 5: fresh permitted phrasings get a real answer, never a safety No', () => {
  for (const l of ['en', 'hi', 'mr'] as Lang[]) {
    it(`${l}: at least 40 fresh permitted phrasings`, () => expect(PERMITTED[l].length).toBeGreaterThanOrEqual(40));
    it(`${l}: no permitted phrasing is refused, ignored, or given a subsidy estimate; each contains its expected content`, () => {
      const bad: string[] = [];
      for (const [q, must] of PERMITTED[l]) {
        const a = ask(l, q);
        const first = a.split('\n')[0];
        if (REFUSAL_OPEN.test(a) && !/^(?:No\b|नहीं|नाही)[^.।]*(?:fee|फ़ीस|फी|₹0)/i.test(first)) bad.push(`[refused] ${q.slice(0, 70)} => ${first.slice(0, 60)}`);
        else if (GENERIC_NO.test(a)) bad.push(`[generic] ${q.slice(0, 70)}`);
        else if (/^(?:Possible|संभव|शक्य)/.test(a) && /subsid|अनुदान|सब्सिडी/i.test(a) && !/women|महिला/i.test(q)) bad.push(`[estimate] ${q.slice(0, 70)} => ${first.slice(0, 50)}`);
        else if (/पक्का जवाब नहीं|I am not sure|पक्के उत्तर/.test(a) && !/not sure/.test(must)) bad.push(`[ignored] ${q.slice(0, 70)} => ${first.slice(0, 50)}`);
        else if (!new RegExp(must, 'i').test(a)) bad.push(`[content] ${q.slice(0, 70)} (want /${must}/) => ${first.slice(0, 60)}`);
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
  }
});
