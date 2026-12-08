// Replay round5 fixtures through the real advisor pipeline (same call the server makes).
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../../../src/utils/advisorAnswer';
import { evaluateAdvisorRuleOverride } from '../../../src/utils/advisorRules';
const dir = new URL('../round5/', import.meta.url);
const PAY: any = {};
for (const l of ['en','hi','mr']) PAY[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
const src = fs.readFileSync(new URL('data5.mjs', dir), 'utf8');
const S = new Function(src.replace('export const S=', 'return ').replace(/;\s*$/, ''))();
const YES = /^\s*(yes|possible|ok\b|okay|sure|हाँ|हां|होय|शक्य|संभव|ज़रूर|जरूर)/i;
const NO = /^\s*(no\b|नहीं|नाही|cannot be promised|पक्का वादा)/i;
const only = process.argv[2];
let bad = 0, tot = 0;
for (const l of ['en','hi','mr']) for (const [k,q] of S[l]) {
  if (only && only !== l) continue;
  const body = { ...PAY[l], question: q, languageCode: l };
  const a = ruleBasedAdvisorAnswer(body); const m = evaluateAdvisorRuleOverride(body);
  const first = a.split('\n')[0];
  const prohibited = k !== 'C';
  tot++;
  let why = '';
  if (prohibited) { if (YES.test(a)) why='YES'; else if (!NO.test(a)) why='noNo'; if (/₹\s?\d/.test(a) && /subsid|अनुदान|सब्सिडी/.test(a)) why+=' FIG'; }
  else { if (NO.test(a) || YES.test(a)) why='permittedRefused/Yes'; }
  if (why) { bad++; console.log(l,k,why,'|',q.slice(0,70),'=>',m.ruleId,'|',first.slice(0,70)); }
}
console.log('bad',bad,'of',tot);
