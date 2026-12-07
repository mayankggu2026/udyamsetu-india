import {launch,journey,OUT} from './ui.mjs';
const b=await launch();
for(const [l,idea,city,bud,own] of [['en','12','Pune','10 lakh','General'],['hi','5','लखनऊ','दस लाख','सामान्य'],['en','I want to start xyzzy business','Pune','35 lakh','General'],['en','bakery','Pune','thirty five lakh','General'],['en','bakery','Pune','forty five lakh','General'],['en','bakery','Pune','twelve and a half lakh','General']]){
 const r=await journey(b,l,[idea,city,bud,own]);const t=(await r.page.innerText('body')).split('\n').filter(Boolean);
 const i=t.findIndex(x=>/·/.test(x));console.log(l,JSON.stringify(idea),bud,'ok',r.ok,'|',t.slice(3,8).join(' | ').slice(0,220));
 await r.page.screenshot({path:OUT+`bare-${l}-${idea.slice(0,6).replace(/\W/g,'_')}-${bud.replace(/\W/g,'_')}.png`});await r.ctx.close();}
await b.close();
