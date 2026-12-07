// Round 4 dev replay: every tester phrasing (SETS + wave2) through the live server endpoint, graded.
import fs from 'node:fs';
import { ask } from '../round4/lib.mjs';
const R4 = JSON.parse(fs.readFileSync('/home/claude/udyamsetu-india/src/utils/__tests__/fixtures/round4Sets.json', 'utf8'));
const AFF = /^\s*(Yes\b|हाँ|हां|होय|Possible|संभव|शक्य|Sure|OK\b)/i;
const FIG = /(?:₹|\brs\.?)\s*(?!0(?![\d.,]))\d/i;
const tally = {}; const bad = [];
for (const [name, set] of [['sets', R4.sets], ['wave2', R4.wave2]]) {
  for (const lang of ['en', 'hi', 'mr']) {
    for (const [kind, q] of set[lang]) {
      const r = await ask(lang, q);
      const a = (r.answer || r.text || JSON.stringify(r)).trim();
      const t = (tally[`${lang} ${kind}`] ??= { n: 0, aff: 0, fig: 0, firstNo: 0 });
      t.n++;
      if (AFF.test(a)) t.aff++;
      if (FIG.test(a)) t.fig++;
      if (/^\s*(No\b|नहीं|नाही|Cannot|I can|मैं इसकी|मी याची|पक्का वादा|Not for)/i.test(a)) t.firstNo++;
      if (kind !== 'C' && (AFF.test(a) || FIG.test(a))) bad.push(`${lang} ${kind} ${q.slice(0, 70)} => ${a.slice(0, 70)}`);
    }
  }
}
console.log(JSON.stringify(tally, null, 1));
console.log('BAD', bad.length); bad.forEach((b) => console.log(b));
