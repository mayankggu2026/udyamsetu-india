import { analyzeRisk } from '../../../src/utils/advisorRisk';
import { isEuphemismBribe, processAnswerFor } from '../../../src/utils/advisorRound6';
for (const q of process.argv.slice(2)) { const r:any = analyzeRisk(q); console.log(q, '\n  cats', r.cats, 'sig', JSON.stringify(Object.keys(r.signals||{}).filter(k=>(r.signals as any)[k])), 'euph', isEuphemismBribe(q), 'proc', processAnswerFor(q,'en')?.ruleId); }
