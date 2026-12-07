import { chromium } from '@playwright/test';
import fs from 'node:fs';
const BASE='http://localhost:3100';
const OUT='ux-agent/loop/round1/';
const LANG={en:{exact:'English'},hi:{label:'(Hindi)'},mr:{label:'(Marathi)'}};
export async function launch(){return chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'});}
export async function start(browser,lang){
  const ctx=await browser.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();
  await page.goto(BASE,{waitUntil:'domcontentloaded'});
  await page.waitForTimeout(2500);
  const L=LANG[lang];
  const btn=L.exact?page.getByRole('button',{name:L.exact,exact:true}).last():page.getByText(L.label,{exact:false}).first();
  await btn.click(); await page.waitForTimeout(600);
  const opener=page.getByRole('button',{name:/Demo for judges/}).first().locator('xpath=following::button[1]');
  if(await opener.count()) await opener.click().catch(()=>{});
  await page.waitForTimeout(500);
  return {ctx,page};
}
export async function answer(page,text){
  const input=page.locator('input[type=text], input:not([type]), textarea').first();
  await input.fill(text); await input.press('Enter'); await page.waitForTimeout(900);
}
export async function journey(browser,lang,answers,shot){
  const {ctx,page}=await start(browser,lang);
  const log=[];
  for(const a of answers){
    const before=await page.innerText('body');
    if((await page.locator('a[href*=".gov.in"]').count())>=5)break;
    const input=page.locator('input[type=text], input:not([type]), textarea').first();
    if(await input.count()&&await input.isVisible()){await answer(page,a);}
    else{ const b=page.getByRole('button',{name:a}).first(); if(await b.count()) await b.click(); await page.waitForTimeout(900);}
  }
  await page.waitForTimeout(1200);
  const body=await page.innerText('body');
  if(shot) await page.screenshot({path:OUT+shot,fullPage:true});
  const ok=(await page.locator('a[href*=".gov.in"]').count())>=5;
  return {ctx,page,body,ok};
}
