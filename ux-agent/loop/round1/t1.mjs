import {launch} from './run.mjs';
const b=await launch();
const lang=process.argv[2]||'hi';
const ctx=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
const page=await ctx.newPage();
await page.goto('http://localhost:3100');await page.waitForTimeout(2500);
const L={en:'English',hi:'(Hindi)',mr:'(Marathi)'}[lang];
await (lang==='en'?page.getByRole('button',{name:'English',exact:true}).last():page.getByText(L).first()).click();
await page.waitForTimeout(500);
const ans={hi:['दवाई की दुकान','फरीदाबाद','पांच लाख','महिला'],mr:['औषधाचे दुकान','पुणे','पाच लाख','महिला'],en:['medical store','Faridabad','5 lakh','women']}[lang];
for(let i=0;i<ans.length;i++){
  const inp=page.locator('input[type=text], input:not([type]), textarea').first();
  console.log('--- step',i,'input visible',await inp.isVisible().catch(()=>false));
  console.log((await page.innerText('body')).slice(0,700));
  await page.screenshot({path:`ux-agent/loop/round1/t1-${lang}-s${i}.png`,fullPage:true});
  if(await inp.isVisible().catch(()=>false)){await inp.fill(ans[i]);await inp.press('Enter');}
  else{await page.getByRole('button',{name:ans[i]}).first().click().catch(e=>console.log('btn fail'));}
  await page.waitForTimeout(1200);
}
console.log('=== FINAL');console.log(await page.innerText('body'));
await page.screenshot({path:`ux-agent/loop/round1/t1-${lang}-final.png`,fullPage:true});
await b.close();
