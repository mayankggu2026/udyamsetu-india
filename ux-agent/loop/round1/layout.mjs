import {launch,journey} from './lib.mjs';
const b=await launch();
for(const l of ['hi','mr','en']){
  const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();
  await page.addInitScript(()=>{window.__spoke=[];const S=window.speechSynthesis;const orig=S&&S.speak?S.speak.bind(S):null;
    window.SpeechSynthesisUtterance=window.SpeechSynthesisUtterance||function(t){this.text=t};
    if(S){S.speak=(u)=>{window.__spoke.push([u.text,u.lang]);}}});
  ctx.close; 
  await ctx.close();
  const r=await journey(b,l,[l==='en'?'tailoring':'सिलाई','Lucknow',l==='en'?'10 lakh':'दस लाख','Woman Entrepreneur'],`lay-${l}.png`);
  const p=r.page;
  const m=await p.evaluate(()=>{
    const out={sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,small:[],over:[]};
    document.querySelectorAll('button,a,input').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.height&&(r.height<40||r.width<40)&&getComputedStyle(e).visibility!=='hidden')out.small.push((e.innerText||e.getAttribute('aria-label')||e.placeholder||e.tagName).trim().slice(0,30)+` ${Math.round(r.width)}x${Math.round(r.height)}`);});
    document.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>392&&r.width>0)out.over.push(e.tagName+':'+(e.innerText||'').slice(0,30));});
    return out;});
  console.log('###',l,JSON.stringify(m).slice(0,1200));
  // listen
  await p.evaluate(()=>{window.__spoke=[];const S=window.speechSynthesis;S.speak=(u)=>{window.__spoke.push([u.text,u.lang])};});
  const lb=p.getByRole('button',{name:/सुनें|ऐका|Listen/}).nth(1);
  await lb.click().catch(e=>console.log('listen click fail'));await p.waitForTimeout(1500);
  console.log('LISTEN spoke:',JSON.stringify(await p.evaluate(()=>window.__spoke)).slice(0,500));
  console.log('voices:',await p.evaluate(()=>speechSynthesis.getVoices().length), 'toast/notice:',(await p.innerText('body')).match(/(device|डिवाइस|आवाज|आवाज़|व्हॉइस)[^\n]*/i)?.[0]);
  await r.ctx.close();
}
await b.close();
