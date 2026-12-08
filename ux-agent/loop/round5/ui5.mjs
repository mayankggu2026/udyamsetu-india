import { chromium } from '@playwright/test';
export const OUT='/home/claude/udyamsetu-india/ux-agent/loop/round5/';
export async function launch(){return chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});}
const LBL={en:/^English$/,hi:/Hindi/,mr:/Marathi/};
export async function open(b,lang){
  const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  page.on('console',m=>{if(m.type()==='error'&&!/firestore|firebase|ERR_|CORS|Failed to load resource/i.test(m.text()))errs.push(m.text().slice(0,200));});
  await page.goto('http://localhost:3100');await page.waitForTimeout(1200);
  await page.getByRole('button',{name:LBL[lang]}).last().click();await page.waitForTimeout(400);
  return {ctx,page,errs};
}
export const isRoad=async p=>(await p.locator('a[href*=".gov.in"]').count())>=4;
export async function say(page,text){
  const inp=page.locator('input[type=text], input:not([type]), textarea').first();
  await inp.fill(text);await inp.press('Enter');await page.waitForTimeout(600);
}
const TL={en:/type here|Type here/i,hi:/या यहाँ लिखें/,mr:/येथे लिहा|इथे लिहा|किंवा येथे/};
export async function journey(b,lang,[idea,city,budget,owner]){
  const {ctx,page,errs}=await open(b,lang);
  const vals=[idea,city,budget,owner];let k=0;const trace=[];
  const tb=page.getByText(TL[lang]).first();if(await tb.count())await tb.click().catch(()=>{});
  await page.waitForTimeout(300);
  for(let i=0;i<8&&!(await isRoad(page));i++){
    const inp=page.locator('input[type=text], input:not([type]), textarea').first();
    if(await inp.count()&&await inp.isVisible()&&k<3){await say(page,vals[k]);trace.push([k,vals[k],(await page.innerText('body')).match(/(\d)\s*\/\s*5/)?.[1]]);k++;}
    else{const m=page.getByRole('button',{name:new RegExp(owner.replace(/[.*+?()\\[\]]/g,'\\$&'),'i')}).first();
      if(await m.count()){await m.click();k++;await page.waitForTimeout(900);}else break;}
  }
  await page.waitForTimeout(800);
  return {ctx,page,errs,ok:await isRoad(page),k,trace};
}
