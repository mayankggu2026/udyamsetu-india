import {launch,start,answer} from './run.mjs';
const b=await launch();
for(const lang of ['hi','mr','en']){
const {ctx,page}=await start(b,lang);
await page.screenshot({path:`ux-agent/loop/round1/home-${lang}.png`,fullPage:true});
console.log('=====',lang); console.log(await page.innerText('body'));
await ctx.close();}
await b.close();
