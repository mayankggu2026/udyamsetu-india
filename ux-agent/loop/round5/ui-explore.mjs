import {launch,open,OUT} from './ui5.mjs';
const b=await launch();
for(const l of ['en','hi','mr']){
  const {page}=await open(b,l);
  await page.screenshot({path:OUT+`home-${l}.png`});
  const btns=await page.locator('button, a, input, [role=button]').evaluateAll(e=>e.filter(x=>x.getBoundingClientRect().width>0).map(x=>({t:(x.innerText||x.getAttribute('aria-label')||x.placeholder||'').trim().replace(/\n/g,' ').slice(0,36),w:Math.round(x.getBoundingClientRect().width),h:Math.round(x.getBoundingClientRect().height),tag:x.tagName})));
  console.log('==',l,'HOME text:',(await page.innerText('body')).split('\n').filter(Boolean).slice(0,22).join(' / '));
  console.log(btns.map(x=>`${x.tag}:${x.t}:${x.w}x${x.h}`).join(' | '));
  const small=btns.filter(x=>x.h<44||x.w<44);console.log('SMALL(<44):',small.map(x=>`${x.t}:${x.w}x${x.h}`).join(' | '));
  await b.contexts();
  await page.context().close();
}
await b.close();
