import {launch,open,OUT} from './ui.mjs';
const b=await launch();const {page,errs}=await open(b,'mr');
const t0=Date.now();
await page.getByRole('button',{name:/डेमो|जजांसाठी|न्यायाधीश/}).first().click();
let last='';const seen=[];
for(let s=1;s<=75;s++){
  await page.waitForTimeout(1000);
  const t=(await page.innerText('body'));
  const sig=t.split('\n').filter(Boolean).slice(0,10).join(' / ').slice(0,200);
  if(sig!==last){seen.push([s,sig]);last=sig;await page.screenshot({path:OUT+`demo-${String(s).padStart(2,'0')}s.png`});}
}
for(const x of seen)console.log(x[0]+'s',x[1]);
console.log('errs',errs);
const body=await page.innerText('body');console.log(body.slice(-1800));
await page.screenshot({path:OUT+'demo-final.png'});
await b.close();
