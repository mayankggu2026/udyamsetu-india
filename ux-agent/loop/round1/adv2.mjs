import {launch,journey} from './lib.mjs';
const b=await launch();
const r=await journey(b,'en',['tailoring','Lucknow','10 lakh','general'],null);
const page=r.page;
const h=r.body.split('\n');const i=h.findIndex(x=>x.startsWith('3. '));console.log('CARD3:',h.slice(i,i+6).join(' | '));
console.log('buttons:',(await page.getByRole('button').allInnerTexts()).slice(-8));
const inp=page.locator('input[placeholder]').last();
for(const q of ['can I buy machine before loan','agent ko paise dun to jaldi registration hoga?','can one machine get two subsidies?','will I surely get the loan?','how much exact subsidy will I get','what is GST number','hello']){
 await inp.fill(q);
 await page.getByRole('button',{name:'Get advice'}).or(page.getByRole('button',{name:/Advice|Ask/})).last().click().catch(e=>console.log('click fail'));
 await page.waitForTimeout(2500);
 const body=await page.innerText('body');const hd=body.search(/Rule-Checked|Ask a question|Speak or type/);
 console.log('Q:',q,'\n A:',body.slice(hd).replace(/\n+/g,' / ').slice(0,700));
}
await page.screenshot({path:'adv-en2.png',fullPage:true});
await b.close();
