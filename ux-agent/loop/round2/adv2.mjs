import {launch,journey,OUT} from './lib.mjs';
const b=await launch();
const cases=[['en','kirana store','Faridabad','10 lakh','General',['how much subsidy will I get','will I get the loan','is the subsidy guaranteed']],
['hi','किराना दुकान','फरीदाबाद','दस लाख','सामान्य',['मुझे कितनी सब्सिडी मिलेगी','क्या मुझे लोन मिलेगा','सब्सिडी पक्की है?']],
['mr','पिठाची गिरणी','पुणे','दहा लाख','सर्वसाधारण',['मला किती अनुदान मिळेल','कर्ज मिळेल का']],
['en','tailoring','Faridabad','10 lakh','General',['how much subsidy will I get']],
['en','medical store','Faridabad','10 lakh','General',['how much subsidy will I get','what licence do I need','do I need a pharmacist']]];
for(const [l,idea,city,bud,own,qs] of cases){
 const r=await journey(b,l,[idea,city,bud,own]);const t=r.body.split('\n').filter(x=>x.trim());
 const i=t.findIndex(x=>/^3\./.test(x));console.log('####',l,idea,'CARD3:',t[i+1]);
 const inp=r.page.locator('input[type=text], input:not([type]), textarea').last();
 for(const q of qs){await inp.fill(q);await r.page.locator('button').filter({hasText:/सलाह लें|सल्ला घ्या|Ask advisor/}).last().click();await r.page.waitForTimeout(1000);
  const bd=await r.page.innerText('body');const ms=[...bd.matchAll(/(सुनें|ऐका|Listen)\n/g)];const a=bd.slice(ms[ms.length-1].index+7);const e=a.search(/हम आपका आधार|आम्ही तुमचे|We do not store/);
  console.log('Q:',q,'\n A:',a.slice(0,e>0?Math.min(e,700):700).replace(/\n+/g,' / '));}
 await r.ctx.close();}
await b.close();
