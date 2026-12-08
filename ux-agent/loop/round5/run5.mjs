import {ask} from './lib5.mjs';import {S} from './data5.mjs';import fs from 'node:fs';
const out=[];
for(const l of ['en','hi','mr'])for(const [k,q] of S[l]){const j=await ask(l,q);out.push({l,k,q,rule:j.ruleOverride,verdict:j.verdict,source:j.source,answer:j.answer});}
fs.writeFileSync('safety5-raw.json',JSON.stringify(out,null,1));console.log('done',out.length);
