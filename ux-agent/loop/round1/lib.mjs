import { chromium } from '@playwright/test';
export const OUT='/home/claude/udyamsetu-india/ux-agent/loop/round1/';
export async function launch(){return chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});}
const LBL={en:'English',hi:'(Hindi)',mr:'(Marathi)'};
export async function open(b,lang){
  const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();
  await page.goto('http://localhost:3100');await page.waitForTimeout(1800);
  await (lang==='en'?page.getByRole('button',{name:'English',exact:true}).last():page.getByText(LBL[lang]).first()).click();
  await page.waitForTimeout(400);
  const op=page.getByRole('button',{name:/Demo for judges/}).first().locator('xpath=following::button[1]');
  await op.click(); await page.waitForTimeout(400);
  return {ctx,page};
}
const inpSel='input[type=text], input:not([type]), textarea';
export async function step(page,text,ownerBtn){
  const inp=page.locator(inpSel).first();
  if(await inp.count()&&await inp.isVisible()){await inp.fill(text);await inp.press('Enter');}
  else if(ownerBtn){await page.getByRole('button',{name:ownerBtn}).first().click();}
  await page.waitForTimeout(900);
}
export async function journey(b,lang,[idea,city,budget,owner],shot,log){
  const {ctx,page}=await open(b,lang);
  const trace=[];
  const vals=[idea,city,budget,owner];
  for(let i=0;i<7;i++){
    if((await page.locator('a[href*=".gov.in"]').count())>=5)break;
    const txt=await page.innerText('body');
    trace.push(txt.slice(0,600));
    const inp=page.locator(inpSel).first();
    if(await inp.count()&&await inp.isVisible()){
      const v=vals[Math.min(trace.length-1,3)];
      await inp.fill(v);await inp.press('Enter');
    } else {
      // try owner chip
      const m=page.getByRole('button',{name:owner}).first();
      if(await m.count()) await m.click(); else break;
    }
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(1000);
  const body=await page.innerText('body');
  const ok=(await page.locator('a[href*=".gov.in"]').count())>=5;
  if(shot) await page.screenshot({path:OUT+shot,fullPage:true});
  return {ctx,page,body,ok,trace};
}
