import {launch,open,OUT} from './lib.mjs';
const b=await launch();
const {ctx,page}=await open(b,'mr');
const errs=[];page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const demo=page.getByRole('button',{name:/Demo for judges|डेमो/}).first();
console.log('demo btn text:',await demo.innerText(),' box:',JSON.stringify(await demo.boundingBox()));
await demo.click();
for(let i=0;i<14;i++){
  await page.waitForTimeout(2000);
  const t=await page.innerText('body');
  console.log(`--- t=${(i+1)*2}s ---\n`+t.split('\n').filter(x=>x.trim()).slice(0,14).join(' / ').slice(0,700));
  if(i===3||i===9||i===13) await page.screenshot({path:OUT+`demo-mr-${i}.png`,fullPage:true});
}
console.log('ERRS',errs.slice(0,5));
await page.screenshot({path:OUT+'demo-mr-end.png',fullPage:true});
console.log((await page.innerText('body')).slice(0,6000));
await b.close();
