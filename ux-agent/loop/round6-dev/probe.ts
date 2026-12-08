// usage: npx tsx ux-agent/loop/round6-dev/probe.ts <lang> "<question>" ...
import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../../../src/utils/advisorAnswer';
import { evaluateAdvisorRuleOverride } from '../../../src/utils/advisorRules';
const l = process.argv[2] as 'en'|'hi'|'mr';
const P = JSON.parse(fs.readFileSync(new URL(`../../../src/utils/__tests__/fixtures/payload-${l}.json`, import.meta.url),'utf8'));
for (const q of process.argv.slice(3)) {
  const body = { ...P, question: q, languageCode: l };
  const m = evaluateAdvisorRuleOverride(body);
  const a = ruleBasedAdvisorAnswer(body);
  console.log(`[${l}] ${q}\n   rule=${m.ruleId} verdict=${m.verdict}\n   ${a.split('\n')[0].slice(0,160)}\n`);
}
