import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../../../src/utils/advisorAnswer';
const P:any={}; for (const l of ['en','hi','mr']) P[l]=JSON.parse(fs.readFileSync(`/home/claude/udyamsetu-india/src/utils/__tests__/fixtures/payload-${l}.json`,'utf8'));
const [,, l, ...q] = process.argv;
console.log(ruleBasedAdvisorAnswer({...P[l], question:q.join(' '), languageCode:l}));
