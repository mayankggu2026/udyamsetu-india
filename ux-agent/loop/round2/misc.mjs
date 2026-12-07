import {launch,open,say,isRoad,OUT} from './lib.mjs';
const b=await launch();
const stepOf=async p=>{const t=await p.innerText('body');const m=t.match(/(?:Step|चरण|टप्पा) (\d) (?:of|\/) 5/);return m?+m[1]:0};
const short=async p=>(await p.innerText('body')).split('\n').filter(x=>x.trim()).slice(0,8).join(' / ').slice(0,260);
for(const lang of ['hi','mr','en']){
 console.log('######',lang);
 const IDEA={en:'tailoring',hi:'सिलाई',mr:'शिवणकाम'}[lang],CITY={en:'Pune',hi:'फरीदाबाद',mr:'पुणे'}[lang],BUD={en:'5 lakh',hi:'पांच लाख',mr:'पाच लाख'}[lang];
 // reload mid journey
 let {ctx,page}=await open(b,lang);await say(page,IDEA);await say(page,CITY);
 console.log('before reload step',await stepOf(page));
 await page.reload();await page.waitForTimeout(1800);
 console.log('after reload mid-journey:',await short(page));
 await ctx.close();
 // reload on roadmap
 ({ctx,page}=await open(b,lang));await say(page,IDEA);await say(page,CITY);await say(page,BUD);
 await page.getByRole('button',{name:/General|सामान्य|सर्वसाधारण/}).first().click();await page.waitForTimeout(800);
 console.log('roadmap?',await isRoad(page));
 await page.reload();await page.waitForTimeout(1800);
 console.log('after reload on roadmap:',await short(page),'| roadmap?',await isRoad(page),'| lang chosen kept?');
 await page.screenshot({path:OUT+`reload-road-${lang}.png`,fullPage:true});
 // browser back button on roadmap
 await page.goBack().catch(()=>{});await page.waitForTimeout(800);console.log('after browser-back:',await short(page));
 await ctx.close();
 // double tap on chip & continue
 ({ctx,page}=await open(b,lang));await say(page,IDEA);
 const chip=page.locator('button').filter({hasText:/Kolhapur|कोल्हापुर|कोल्हापूर/}).first();
 await chip.dblclick();await page.waitForTimeout(900);console.log('dbl-tap city chip =>',await stepOf(page),'|',(await short(page)).slice(0,150));
 const chip2=page.locator('button').filter({hasText:/₹10|10 lakh|10 लाख/}).first();await chip2.dblclick();await page.waitForTimeout(900);
 console.log('dbl-tap budget chip => step',await stepOf(page));
 const own=page.getByRole('button',{name:/General|सामान्य|सर्वसाधारण/}).first();await own.dblclick();await page.waitForTimeout(1200);
 console.log('dbl-tap owner chip => roadmap?',await isRoad(page),'| header:',(await page.innerText('body')).split('\n').find(x=>/·/.test(x)));
 const cnt=await page.locator('a[href*="udyamregistration"]').count();console.log(' udyam links (dup check):',cnt);
 // rapid enter twice at step1 (new context)
 await ctx.close();
 ({ctx,page}=await open(b,lang));
 const inp=page.locator('input[type=text]').first();await inp.fill(IDEA);await inp.press('Enter');await inp.press('Enter').catch(()=>{});await page.waitForTimeout(900);
 console.log('enter-twice step1 =>',await stepOf(page),'|',(await short(page)).slice(0,200));
 await ctx.close();
}
await b.close();
