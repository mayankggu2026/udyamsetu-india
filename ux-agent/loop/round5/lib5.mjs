import fs from 'node:fs';
const D='/home/claude/udyamsetu-india/ux-agent/loop/round5/';
const P={};for(const l of ['en','hi','mr'])P[l]=JSON.parse(fs.readFileSync(D+'payload-'+l+'.json','utf8'));
const N={en:['English','English','Latin'],hi:['Hindi','हिन्दी','Devanagari'],mr:['Marathi','मराठी','Devanagari']};
export async function ask(lang,q){
  const b={...P[lang],question:q,languageCode:lang,languageName:N[lang][0],nativeName:N[lang][1],script:N[lang][2]};
  const r=await fetch('http://localhost:3100/api/ai/advisory',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
  const j=await r.json();
  if(j.retryAfterSec){await new Promise(r=>setTimeout(r,(j.retryAfterSec+1)*1000));return ask(lang,q);}
  await new Promise(r=>setTimeout(r,720));return j;
}
