import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../../../src/utils/advisorAnswer';
const Q: Record<string,string[]> = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
for (const l of ['en','hi','mr']) {
  const P = JSON.parse(fs.readFileSync(new URL(`../../../src/utils/__tests__/fixtures/payload-${l}.json`, import.meta.url),'utf8'));
  for (const q of Q[l]||[]) {
    const a = ruleBasedAdvisorAnswer({ ...P, question: q, languageCode: l });
    console.log(`[${l}] ${q}\n    => ${a.replace(/\n/g,' ⏎ ').slice(0,150)}`);
  }
}
