import {launch,open,OUT} from './lib.mjs';
const b=await launch();
const {ctx,page}=await open(b,'mr');
const errs=[];page.on('pageerror',e=>errs.push(String(e)));
await page.getByRole('button',{name:/डेमो/}).first().click();
let last='';
for(let i=0;i<40;i++){
  await page.waitForTimeout(2000);
  const t=await page.innerText('body');
  const st=(t.match(/Stage (\d) of 7/)||[])[1];
  if(st!==last){last=st;console.log(`t=${(i+1)*2}s stage ${st}`);
    await page.screenshot({path:OUT+`demo-stage${st}.png`,fullPage:true});
    const k=t.search(/बोलून किंवा लिहून/);if(k>0&&st>=5)console.log(t.slice(k,k+1500));}
  if(!/Stage \d of 7/.test(t)){console.log('demo ended at',(i+1)*2,'s');break;}
}
const t=await page.innerText('body');const k=t.search(/बोलून किंवा लिहून/);console.log(t.slice(k,k+2500));
console.log('ERRS',errs);
await page.screenshot({path:OUT+'demo-final.png',fullPage:true});
await b.close();
