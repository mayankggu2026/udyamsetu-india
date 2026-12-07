import {open} from './lib.mjs';
import {launch} from './lib.mjs';
const b=await launch();
const {ctx,page}=await open(b,'hi');
const sel='input[type=text], input:not([type]), textarea';
await page.locator(sel).first().fill('सिलाई');await page.locator(sel).first().press('Enter');await page.waitForTimeout(900);
for(let i=0;i<3;i++){ await page.getByText('Skip').first().click().catch(()=>console.log('noskip'));await page.waitForTimeout(900);}
const body=await page.innerText('body');
console.log(body.split('\n').slice(0,40).join(' / ').slice(0,1500));
await page.screenshot({path:'skip-hi.png',fullPage:true});
await b.close();
