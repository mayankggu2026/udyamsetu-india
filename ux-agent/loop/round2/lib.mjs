import { chromium } from '@playwright/test';
export const OUT='/home/claude/udyamsetu-india/ux-agent/loop/round2/';
export async function launch(){return chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});}
const LBL={en:/^English$/,hi:/Hindi/,mr:/Marathi/};
export async function open(b,lang,ctxOpts={}){
  const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true,...ctxOpts});
  const page=await ctx.newPage();
  await page.goto('http://localhost:3100');await page.waitForTimeout(1500);
  await page.getByRole('button',{name:LBL[lang]}).last().click();
  await page.waitForTimeout(400);
  return {ctx,page};
}
export const isRoad=async p=>(await p.locator('a[href*=".gov.in"]').count())>=4;
export async function say(page,text){
  const inp=page.locator('input[type=text], input:not([type]), textarea').first();
  await inp.fill(text);await inp.press('Enter');await page.waitForTimeout(800);
}
export async function journey(b,lang,[idea,city,budget,owner],o={}){
  const {ctx,page}=await open(b,lang);
  const vals=[idea,city,budget,owner];let k=0;
  for(let i=0;i<8&&!(await isRoad(page));i++){
    const inp=page.locator('input[type=text], input:not([type]), textarea').first();
    if(await inp.count()&&await inp.isVisible()&&k<4){await say(page,vals[k++]);}
    else {
      const m=page.getByRole('button',{name:new RegExp(owner.replace(/[.*+?()\\[\]]/g,'\\$&'),'i')}).first();
      if(await m.count()){await m.click();k++;await page.waitForTimeout(800);} else break;
    }
  }
  await page.waitForTimeout(800);
  const body=await page.innerText('body');
  return {ctx,page,body,ok:await isRoad(page)};
}
