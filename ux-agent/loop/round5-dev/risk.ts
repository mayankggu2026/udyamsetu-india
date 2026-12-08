import { analyzeRisk } from '../../../src/utils/advisorRisk';
for (const q of process.argv.slice(2)) { const r = analyzeRisk(q); console.log(r.fired, r.cats, r.permitted, JSON.stringify(r.signals), '<-', q); }
