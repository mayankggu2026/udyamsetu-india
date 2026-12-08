import { riskFacts, hasHardRiskWords } from '../../../src/utils/advisorFacts';
for (const q of process.argv.slice(2)) console.log(JSON.stringify(riskFacts(q)), hasHardRiskWords(q), '<-', q);
