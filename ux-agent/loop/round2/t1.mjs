import {launch,open,say} from './lib.mjs';
const b=await launch();
const {ctx,page}=await open(b,'hi');
for(const v of ['सिलाई','फरीदाबाद','पांच लाख']){
 console.log('-----');console.log((await page.innerText('body')).slice(0,900));
 console.log('BTNS',(await page.locator('button').allInnerTexts()).join('|'));
 await say(page,v);
}
console.log('-----');console.log((await page.innerText('body')).slice(0,900));
console.log('BTNS',(await page.locator('button').allInnerTexts()).join('|'));
await page.getByRole('button',{name:/महिला/}).first().click();await page.waitForTimeout(1000);
console.log('=====ROADMAP');console.log(await page.innerText('body'));
await page.screenshot({path:'/home/claude/udyamsetu-india/ux-agent/loop/round2/hi-road.png',fullPage:true});
await b.close();
