import {launch,open,OUT} from './ui5.mjs';
const b=await launch();const {page,errs}=await open(b,'mr');
await page.getByRole('button',{name:/डेमो/}).first().click();
let last='';const seen=[];
for(let s=1;s<=80;s++){
  await page.waitForTimeout(1000);
  const t=await page.innerText('body');
  const sig=t.split('\n').filter(Boolean).slice(0,9).join(' / ').slice(0,220);
  if(sig!==last){seen.push([s,sig]);last=sig;await page.screenshot({path:OUT+`demo-${String(s).padStart(2,'0')}s.png`});}
}
for(const x of seen)console.log(x[0]+'s',x[1]);
console.log('errs',errs);
const body=await page.innerText('body');console.log('FINAL<<'+body.slice(-1700)+'>>');
await page.screenshot({path:OUT+'demo-final.png',fullPage:true});
await b.close();
