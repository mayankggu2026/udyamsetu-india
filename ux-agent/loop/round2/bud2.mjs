import {launch,open,say,isRoad} from './lib.mjs';
const b=await launch();
const stepOf=async p=>{const t=await p.innerText('body');const m=t.match(/(?:Step|चरण|टप्पा) (\d) (?:of|\/) 5/);return m?+m[1]:0};
const L='hi';
for(const v of ['5 L','paanch lakh','५०००००','dus lakh','1.5 crore','15 लाख','10 lakhs','10L','₹10 lakh','ten lakhs','साढ़े तीन लाख','3.5 lakh','sava lakh','2 lakh 50 hazar','पचास हज़ार','1 crore']){
 const {ctx,page}=await open(b,L);await say(page,'सिलाई');await say(page,'फरीदाबाद');await say(page,v);
 let s=await stepOf(page);let h='';
 if(s===4){await page.getByRole('button',{name:/सामान्य/}).first().click();await page.waitForTimeout(700);h=(await page.innerText('body')).split('\n').find(x=>/·/.test(x))}
 console.log(JSON.stringify(v),'=>',s===4?h:'STAYS step'+s);await ctx.close();}
await b.close();
