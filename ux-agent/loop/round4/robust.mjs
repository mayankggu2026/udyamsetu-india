import {launch,open,say,isRoad,OUT} from './ui.mjs';
const lang=process.argv[2];
const T={en:{idea:'I want to open a bakery',city:'Pune',bud:'10 lakh',own:'General',typ:/type here|Type here/i,chip:'₹10 lakh'},hi:{idea:'मुझे बेकरी खोलनी है',city:'लखनऊ',bud:'दस लाख',own:'सामान्य',typ:/या यहाँ लिखें/,chip:'₹10 लाख'},mr:{idea:'मला बेकरी सुरू करायची आहे',city:'कोल्हापूर',bud:'१० लाख',own:'सर्वसाधारण',typ:/येथे लिहा|इथे लिहा|किंवा येथे/,chip:'₹10 लाख'}}[lang];
const log=(...a)=>console.log(lang,...a);
const stepOf=async p=>{const t=await p.innerText('body');const m=t.match(/(\d)\s*\/\s*5/);return m?+m[1]:(/gov\.in/.test(t)?'road':'?');};
const b=await launch();
// header buttons
{const {page}=await open(b,lang);
 const hb=await page.locator('header button, header a, [role=banner] button').evaluateAll(e=>e.map(x=>({t:(x.innerText||'').trim().slice(0,20),al:x.getAttribute('aria-label'),ti:x.getAttribute('title'),w:Math.round(x.getBoundingClientRect().width),h:Math.round(x.getBoundingClientRect().height)})));
 log('HEADER',JSON.stringify(hb));
 // tap each
 const n=await page.locator('header button').count();
 for(let i=0;i<n;i++){const btn=page.locator('header button').nth(i);const lab=(await btn.getAttribute('aria-label'))||(await btn.innerText());
  await btn.tap().catch(e=>log('tap fail',i,String(e).slice(0,80)));await page.waitForTimeout(500);
  await page.screenshot({path:OUT+`hdr-${lang}-${i}.png`});log('tap header',i,lab.trim().slice(0,30),'->',(await page.innerText('body')).split('\n').filter(Boolean).slice(0,6).join('/').slice(0,120));
  await page.keyboard.press('Escape');await page.reload();await page.waitForTimeout(1200);
  await page.getByRole('button',{name:{en:/^English$/,hi:/Hindi/,mr:/Marathi/}[lang]}).last().click().catch(()=>{});await page.waitForTimeout(300);}
}
// reload mid-journey
{const {page}=await open(b,lang);
 await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(300);
 await say(page,T.idea);await say(page,T.city);log('before reload step',await stepOf(page));
 await page.reload();await page.waitForTimeout(1500);
 log('after reload step',await stepOf(page),'| lang kept:',(await page.innerText('body')).split('\n').filter(Boolean).slice(1,3).join('/'));
 await page.screenshot({path:OUT+`reload-${lang}.png`});
}
// Back button
{const {page}=await open(b,lang);
 await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(300);
 await say(page,T.idea);await say(page,T.city);log('Back: step before',await stepOf(page),'url',page.url());
 await page.goBack().catch(()=>{});await page.waitForTimeout(800);log('Back1 ->',await stepOf(page),page.url());
 const backBtn=page.locator('button[aria-label*="back" i], button[aria-label*="Back"], button:has-text("पीछे"), button:has-text("मागे"), button:has-text("Back")');log('in-app back buttons',await backBtn.count());
 await page.screenshot({path:OUT+`back-${lang}.png`});
}
// finish then Back from roadmap
{const {page}=await open(b,lang);
 await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(300);
 await say(page,T.idea);await say(page,T.city);await say(page,T.bud);
 const m=page.getByRole('button',{name:new RegExp(T.own)}).first();if(await m.count())await m.click();await page.waitForTimeout(1200);
 log('roadmap?',await isRoad(page));
 await page.goBack().catch(()=>{});await page.waitForTimeout(900);log('Back from roadmap ->',await stepOf(page),'| text:',(await page.innerText('body')).split('\n').filter(Boolean).slice(0,5).join('/').slice(0,140));
 await page.screenshot({path:OUT+`back-road-${lang}.png`});
 await page.reload();await page.waitForTimeout(1500);log('reload on roadmap ->',await stepOf(page));
}
// double tap chips
{const {page}=await open(b,lang);
 await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(300);
 await say(page,T.idea);
 const city=page.locator('button').filter({hasText:/,/}).first();
 const cb=await city.count();
 if(cb){await city.dblclick();await page.waitForTimeout(1200);log('dbl-tap city chip -> step',await stepOf(page));}
 const bud=page.locator('button',{hasText:T.chip}).first();
 if(await bud.count()){await bud.dblclick();await page.waitForTimeout(1200);log('dbl-tap budget chip -> step',await stepOf(page));}
 const ow=page.locator('button').filter({hasText:new RegExp(T.own)}).first();
 if(await ow.count()){await ow.dblclick();await page.waitForTimeout(1500);log('dbl-tap owner chip -> step',await stepOf(page));}
 const nb=page.locator('button:has-text("हाँ"), button:has-text("होय")');
 log('road cards count',await page.locator('a[href*=".gov.in"]').count());
 await page.screenshot({path:OUT+`dbl-${lang}.png`});
}
// Enter twice quickly in input
{const {page}=await open(b,lang);
 await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(300);
 const inp=page.locator('input[type=text], input:not([type]), textarea').first();
 await inp.fill(T.idea);await inp.press('Enter');await inp.press('Enter');await page.waitForTimeout(1200);log('double Enter on idea -> step',await stepOf(page));
}
// bare numbers
for(const [stepName,pre,vals] of [['idea',[],['5','12','1','.','???','0']],['city',['idea'],['12','5','0','1','Delhi','दिल्ली','Mumbai','mumbai pune']],['budget',['idea','city'],['12','5','0','-5','1000','12.5','500','1','100000','एक','abc']],['owner',['idea','city','bud'],['1','2','yes','हाँ','ok']]]){
 for(const v of vals){
  const {page}=await open(b,lang);
  await page.getByText(T.typ).first().click().catch(()=>{});await page.waitForTimeout(300);
  for(const p of pre){await say(page,T[p]);}
  const before=await stepOf(page);
  await say(page,v);await page.waitForTimeout(500);
  const t=(await page.innerText('body')).split('\n').filter(Boolean);
  const after=await stepOf(page);
  const hdr=t.slice(2,8).join(' / ').slice(0,170);
  log(`BARE[${stepName}] "${v}" step ${before}->${after} |`,hdr);
  if(after==='road'){const x=(await page.innerText('body')).match(/(बजट|बजेट|budget)[^\n]{0,30}/i);log('   roadmap summary:',(await page.innerText('body')).split('\n').filter(Boolean).slice(4,6).join(' | ').slice(0,200));}
  await page.context().close();
 }}
await b.close();
