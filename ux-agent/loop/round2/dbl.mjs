import {launch,open,say,isRoad,OUT} from './lib.mjs';
const b=await launch();
for(const lang of ['hi','mr','en']){
 const IDEA={en:'tailoring',hi:'सिलाई',mr:'शिवणकाम'}[lang];
 const {ctx,page}=await open(b,lang);await say(page,IDEA);
 const cc=page.locator('button').filter({hasText:/Kolhapur|कोल्हापुर|कोल्हापूर/}).first();
 await cc.dblclick();await page.waitForTimeout(900);
 let t=await page.innerText('body');console.log(lang,'after city dbl:',t.match(/(?:Step|चरण|टप्पा) (\d)/)?.[1]);
 const bc=page.locator('button').filter({hasText:/₹10/}).first();await bc.dblclick();await page.waitForTimeout(1200);
 console.log(lang,'after budget dbl: roadmap',await isRoad(page),'|',(await page.innerText('body')).split('\n').find(x=>/·/.test(x)));
 // tap by touch quickly (two taps 80ms apart)
 await ctx.close();
}
await b.close();
