import {launch,journey} from './lib.mjs';
const b=await launch();
for(const [l,idea,city,bud,own,qs] of [
 ['en','tailoring','Pune','10 lakh','General',['क्या लोन से पहले मशीन खरीद सकता हूँ?','एजंटला पैसे द्यावेत का?','एक मशीन पर दो सब्सिडी मिल सकती है?','can I buy machine before loan','क्या मुझे लोन पक्का मिलेगा?']],
 ['hi','सिलाई','फरीदाबाद','दस लाख','सामान्य',['can I buy machine before loan','should I pay agent for udyam?','can one machine get two subsidies','will I surely get the loan','कर्जाआधी मशीन खरेदी करू का?','एजंटला पैसे द्यावेत का?']],
 ['mr','शिवणकाम','पुणे','दहा लाख','सर्वसाधारण',['can I buy machine before loan','should I pay agent for udyam?','क्या लोन से पहले मशीन खरीद सकता हूँ?','एजेंट को पैसे दूँ?']]]){
 const r=await journey(b,l,[idea,city,bud,own]);const inp=r.page.locator('input[type=text], input:not([type]), textarea').last();
 console.log('####',l,r.ok);
 for(const q of qs){await inp.fill(q);await r.page.locator('button').filter({hasText:/सलाह लें|सल्ला घ्या|Ask advisor/}).last().click();await r.page.waitForTimeout(900);
  const bd=await r.page.innerText('body');const ms=[...bd.matchAll(/(सुनें|ऐका|Listen)\n/g)];const a=bd.slice(ms[ms.length-1].index+7);console.log('Q:',q,'\n A:',a.slice(0,150).replace(/\n+/g,' / '));}
 await r.ctx.close();}
await b.close();
