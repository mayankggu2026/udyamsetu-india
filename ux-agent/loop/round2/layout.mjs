import {launch,open,say,isRoad,OUT} from './lib.mjs';
const b=await launch();
const ALLOW=/^(UdyamSetu|Udyam|GST|GSTIN|DIC|EMI|PMEGP|CGTMSE|DPR|AI|PAN|KYC|FSSAI|RTGS|SC|ST|OBC|SHG|FPO|LLP|MSME|BIS|NOC|ODOP|PMFME|HEEP|PADMA|RBI|MIDC|SGST|HSIIDC|CIS|JanSamarth|gov|in|org|com|www|udyamregistration|gst|kviconline|investharyana|maitri|maharashtra|foscos|fssai|Haryana|Maharashtra|MIDC|Directorate|MSME|PSI|EGP|CM|HUID|AYUSH|FCO|RTO|PMEGP|DSCR|Aadhaar)$/i;
async function stats(page,label){
  const r=await page.evaluate(()=>{
    const out={sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,small:[],clip:[]};
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    document.querySelectorAll('button,a,input,[role=button]').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();
      if(r.height<44||r.width<44){out.small.push((e.innerText||e.getAttribute('aria-label')||e.placeholder||e.tagName).trim().slice(0,30)+` ${Math.round(r.width)}x${Math.round(r.height)}`)}});
    document.querySelectorAll('*').forEach(e=>{const s=getComputedStyle(e);if(e.children.length===0&&e.innerText&&(s.overflow==='hidden'||s.textOverflow==='ellipsis')&&e.scrollWidth>e.clientWidth+1)out.clip.push(e.innerText.slice(0,40))});
    return out;});
  console.log(label,'overflowX:',r.sw>r.cw,`(${r.sw}/${r.cw})`,'| small targets:',JSON.stringify(r.small.slice(0,14)),'| clipped:',JSON.stringify(r.clip.slice(0,6)));
}
for(const lang of ['hi','mr','en']){
  console.log('#####',lang);
  const IDEA={en:'tailoring',hi:'सिलाई',mr:'शिवणकाम'}[lang],CITY={en:'Lucknow',hi:'लखनऊ',mr:'पुणे'}[lang],BUD={en:'10 lakh',hi:'दस लाख',mr:'दहा लाख'}[lang];
  const {ctx,page}=await open(b,lang);
  await stats(page,'home');
  await say(page,IDEA);await stats(page,'step2');
  await say(page,CITY);await stats(page,'step3');
  await say(page,BUD);await stats(page,'step4');
  await page.getByRole('button',{name:/Woman|महिला/}).first().click();await page.waitForTimeout(900);
  await stats(page,'roadmap');
  const body=await page.innerText('body');
  if(lang!=='en'){
    const toks=[...new Set(body.match(/[A-Za-z][A-Za-z'’\-]{3,}/g)||[])].filter(t=>!ALLOW.test(t));
    console.log('ENGLISH TOKENS on',lang,'roadmap:',toks.join(', '));
    const dev=(body.match(/[०-९]/g)||[]).length,lat=(body.match(/₹\s?\d/g)||[]).length;console.log('devanagari digits:',dev,'latin ₹digits:',lat);
  }
  // header buttons
  console.log('header btns:',(await page.locator('header button, header a').allInnerTexts()).join('|'));
  console.log('aria labels:',JSON.stringify(await page.locator('header [aria-label], button[aria-label]').evaluateAll(e=>e.map(x=>x.getAttribute('aria-label')).slice(0,10))));
  // listen text capture
  await page.evaluate(()=>{window.__said=[];const o=window.speechSynthesis&&window.speechSynthesis.speak?window.speechSynthesis.speak.bind(window.speechSynthesis):null;if(window.speechSynthesis)window.speechSynthesis.speak=u=>{window.__said.push(u.text+' [lang='+u.lang+']')};window.SpeechSynthesisUtterance=window.SpeechSynthesisUtterance||function(t){this.text=t}});
  const lb=page.getByRole('button',{name:/Listen|सुनें|ऐका/});console.log('listen buttons:',await lb.count());
  await lb.nth(2).click().catch(e=>console.log('listen click err'));await page.waitForTimeout(800);
  console.log('LISTEN card3 text:',JSON.stringify(await page.evaluate(()=>window.__said)).slice(0,700));
  await page.screenshot({path:OUT+`layout-${lang}.png`,fullPage:true});
  await ctx.close();
}
await b.close();
