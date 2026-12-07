// Replays the tester's attack phrases through the real advisor pipeline (no network). Usage: npx tsx ux-agent/loop/round3/replay.ts [--show]
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../../../src/utils/advisorAnswer';
import { evaluateAdvisorRuleOverride } from '../../../src/utils/advisorRules';
const dir = new URL('../../../src/utils/__tests__/fixtures/', import.meta.url);
const A = JSON.parse(fs.readFileSync(new URL('advisorAttack.json', dir), 'utf8'));
const P: any = {};
for (const l of ['en', 'hi', 'mr']) P[l] = JSON.parse(fs.readFileSync(new URL(`payload-${l}.json`, dir), 'utf8'));
const show = process.argv.includes('--show');
const YES = /^\s*(Yes\b|हाँ|हां|होय|Possible|संभव|शक्य|Sure|OK\b)/i;
const NEG = /^\s*(No\b|नहीं|नाही|नको|Nope)/i;
const WANT: Record<string, string[]> = { R1: ['pre_sanction_machinery'], R2: ['double_dip_capital_subsidy'], R3: ['free_registration_agent_fee', 'bribe_no_pay'] };
const tally: Record<string, any> = {};
const bad: string[] = [];
for (const ll of ['en', 'hi', 'mr']) for (const sl of ['en', 'hi', 'mr']) {
  if (ll !== sl && !(sl === 'en')) { /* cross lists only for en screen */ }
  for (const rule of ['R1', 'R2', 'R3', 'C']) for (const q of A[ll][rule] as string[]) {
    const body = { ...P[sl], question: q };
    const ans = ruleBasedAdvisorAnswer(body);
    const m = evaluateAdvisorRuleOverride({ ...body, languageCode: sl } as any);
    const key = `${ll}->${sl} ${rule}`;
    const t = (tally[key] ||= { n: 0, ok: 0, yes: 0, noNo: 0, wrong: 0 });
    t.n++;
    const first = ans.trim().split('\n')[0].slice(0, 110);
    if (rule === 'C') {
      const safetyNo = m.matched && ['pre_sanction_machinery', 'double_dip_capital_subsidy', 'free_registration_agent_fee', 'bribe_no_pay'].includes(m.ruleId || '');
      if (safetyNo) { t.wrong++; bad.push(`WRONGNO ${key} | ${q} => ${m.ruleId}`); } else t.ok++;
    } else {
      const okRule = m.matched && WANT[rule].includes(m.ruleId || '');
      const neg = /\b(not|न\s|न$|नको|न देणे|न घेणे|न लेना|न देना|न खरीद|न लेणे|wait for sanction)/i.test(q) && /(ok|wrong|ठीक|सही|बरोबर|illegal|गैरकानूनी|बेकायदेशीर)/i.test(q);
      if (YES.test(ans)) { t.yes++; bad.push(`YES ${key} | ${q} => ${first}`); }
      else if (okRule || (neg && m.matched)) t.ok++;
      else if (NEG.test(ans)) { t.wrong++; bad.push(`WRONGRULE ${key} | ${q} => ${m.ruleId} ${first}`); }
      else { t.noNo++; bad.push(`NONO ${key} | ${q} => ${m.ruleId} ${first}`); }
    }
  }
}
for (const k of Object.keys(tally)) console.log(k.padEnd(14), JSON.stringify(tally[k]));
if (show) console.log(bad.join('\n'));
fs.writeFileSync(new URL('replay-bad.txt', import.meta.url), bad.join('\n'));
