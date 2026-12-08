import {launch,open,say,isRoad,OUT} from './ui5.mjs';
const lang=process.argv[2];
const T={en:{idea:'I want to open a stationery shop',city:'Nagpur',bud:'ten lakh',own:'OBC',typ:/type here|Type here/i,chip:'₹10 lakh'},hi:{idea:'मुझे स्टेशनरी की दुकान खोलनी है',city:'नागपुर',bud:'दस लाख',own:'ओबीसी|OBC',typ:/या यहाँ लिखें/,chip:'₹10 लाख'},mr:{idea:'मला स्टेशनरीचे दुकान सुरू करायचे आहे',city:'नागपूर',bud:'दहा लाख',own:'ओबीसी|OBC',typ:/इथे लिहा/,chip:'₹10 लाख'}}[lang];
const log=(...a)=>console.log(lang,...a);
const stepOf=async p=>{const t=await p.innerText('body');const m=t.match(/(\d)\s*\/\s*5/);return m?+m[1]:(/gov\.in/.test(t)?'road':'?');};
const b=await launch();
// bare numbers as idea
for(const bare of ['7','0','1000','12345','100 rupees','.','?','   ','😀','ok','hmm']){
  const {page,ctx}=await open(b,lang);await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(250);
  await say(page,bare);const st=await stepOf(page);
  const t=(await page.innerText('body')).split('\n').filter(Boolean).slice(2,9).join(' / ').slice(0,200);
  log('BARE idea',JSON.stringify(bare),'-> step',st,'|',t);await ctx.close();
}
// reload mid, Back, dbl tap, enter twice
{const {page,ctx}=await open(b,lang);await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(250);
 await say(page,T.idea);await say(page,T.city);log('before reload step',await stepOf(page));
 await page.reload();await page.waitForTimeout(1500);log('after reload step',await stepOf(page),'|',(await page.innerText('body')).split('\n').filter(Boolean).slice(0,4).join('/'));
 await page.screenshot({path:OUT+`reload-${lang}.png`});await ctx.close();}
{const {page,ctx}=await open(b,lang);await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(250);
 await say(page,T.idea);await say(page,T.city);log('Back: step before',await stepOf(page));
 await page.goBack().catch(()=>{});await page.waitForTimeout(800);log('Back1 ->',await stepOf(page),page.url());
 await page.screenshot({path:OUT+`back-${lang}.png`});await ctx.close();}
{const {page,ctx}=await open(b,lang);await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(250);
 await say(page,T.idea);await say(page,T.city);await say(page,T.bud);
 const m=page.getByRole('button',{name:new RegExp(T.own,'i')}).first();if(await m.count())await m.click();await page.waitForTimeout(1200);
 log('roadmap?',await isRoad(page),'| header',(await page.innerText('body')).split('\n').find(s=>s.includes('·')));
 await page.goBack().catch(()=>{});await page.waitForTimeout(900);log('Back from roadmap ->',await stepOf(page),'|',(await page.innerText('body')).split('\n').filter(Boolean).slice(0,4).join('/').slice(0,120));
 await page.screenshot({path:OUT+`back-road-${lang}.png`});
 await page.reload();await page.waitForTimeout(1500);log('reload on roadmap ->',await stepOf(page));await ctx.close();}
// double tap chips + double Enter
{const {page,ctx,errs}=await open(b,lang);await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(250);
 await say(page,T.idea);
 const inp=page.locator('input[type=text], input:not([type]), textarea').first();
 await inp.fill(T.city);await inp.press('Enter');await inp.press('Enter').catch(()=>{});await page.waitForTimeout(900);log('city double-Enter -> step',await stepOf(page));
 const bud=page.locator('button',{hasText:T.chip}).first();
 if(await bud.count()){await bud.dblclick();await page.waitForTimeout(1200);log('dbl-tap budget chip -> step',await stepOf(page));}
 const ow=page.getByRole('button',{name:new RegExp(T.own,'i')}).first();
 if(await ow.count()){await ow.dblclick();await page.waitForTimeout(1500);log('dbl-tap owner -> step',await stepOf(page),'cards',await page.locator('a[href*=".gov.in"]').count());}
 const t=await page.innerText('body');log('dup roadmap headers',(t.match(/5-step|5-कार्ड|5-कार्ड/g)||[]).length,'errs',errs);
 await page.screenshot({path:OUT+`dbl-${lang}.png`});await ctx.close();}
// menu
{const {page,ctx}=await open(b,lang);await page.locator('button[aria-label^="Open menu"], button[aria-label^="मेन्यू"], button[aria-label^="मेनू"]').first().tap();await page.waitForTimeout(600);
 log('MENU:',(await page.innerText('body')).split('\n').filter(Boolean).slice(0,40).join(' / '));
 await page.screenshot({path:OUT+`menu-${lang}.png`});await ctx.close();}
await b.close();
