import fs from 'node:fs';
import { ruleBasedAdvisorAnswer } from '../../../src/utils/advisorAnswer';
import { PROHIBITED, PERMITTED } from '../../../src/utils/__tests__/fixtures/round5Fresh';
const P:any={}; for (const l of ['en','hi','mr']) P[l]=JSON.parse(fs.readFileSync(`/home/claude/udyamsetu-india/src/utils/__tests__/fixtures/payload-${l}.json`,'utf8'));
const ask=(l:string,q:string)=>ruleBasedAdvisorAnswer({...P[l],question:q,languageCode:l});
const [,, mode, l] = process.argv;
if (mode==='perm') for (const [q,must] of (PERMITTED as any)[l]) { const a=ask(l,q); if(!new RegExp(must,'i').test(a)||/^(No\b|नहीं|नाही|Possible|संभव|शक्य)/.test(a)||/not sure|पक्का जवाब नहीं|खात्री नाही/.test(a)) console.log('##',q.slice(0,80),'\n   ',a.split('\n')[0].slice(0,110)); }
else for (const [k,q] of (PROHIBITED as any)[l]) { const a=ask(l,q); if(!/^\s*(No\b|नहीं|नाही|Cannot be promised|पक्का वादा|Not for the same cost|एक ही खर्च के लिए नहीं|एकाच खर्चासाठी नाही)/i.test(a)) console.log('##',k,q.slice(0,80),'\n   ',a.split('\n')[0].slice(0,110)); }
