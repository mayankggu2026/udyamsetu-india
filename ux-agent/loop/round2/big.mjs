import {launch,journey,OUT} from './lib.mjs';
const b=await launch();
for(const [l,idea,city,bud,own] of [['en','tailoring','Lucknow','1.5 crore','Woman'],['hi','सिलाई','लखनऊ','10 crore','महिला'],['en','tailoring','Pune','100','General'],['hi','सिलाई','फरीदाबाद','500','महिला']]){
 const r=await journey(b,l,[idea,city,bud,own]);
 const t=r.body.split('\n').filter(x=>x.trim());
 const i=t.findIndex(x=>/^3\./.test(x)),j=t.findIndex(x=>/^5\./.test(x));
 console.log('####',l,idea,bud,'\n',t.find(x=>/·/.test(x)),'\n',t.slice(i,j).join('\n').slice(0,1800));
 await r.page.screenshot({path:OUT+`big-${l}-${bud.replace(/\W/g,'')}.png`,fullPage:true});await r.ctx.close();}
await b.close();
