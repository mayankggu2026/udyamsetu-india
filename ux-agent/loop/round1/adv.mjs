import {launch,journey} from './lib.mjs';
const b=await launch();
const Q={
en:['can I buy machine before loan','agent ko paise dun to jaldi registration hoga?','can one machine get two subsidies?','will I surely get the loan?','how much exact subsidy will I get','what is GST number and do I need it?','can I start without any registration','hello'],
hi:['क्या लोन से पहले मशीन खरीद सकता हूँ?','agent ko paise dun to jaldi registration hoga?','एक मशीन पर दो सब्सिडी मिल सकती है?','क्या मुझे लोन पक्का मिलेगा?','मुझे कितनी सब्सिडी मिलेगी सही सही','जीएसटी नंबर क्या होता है, ज़रूरी है?','बिना रजिस्ट्रेशन काम शुरू कर दूँ','नमस्ते'],
mr:['कर्जाआधी मशीन खरेदी करू शकतो का?','एजंटला पैसे दिले तर नोंदणी लवकर होईल का?','एका मशीनवर दोन अनुदाने मिळू शकतात का?','मला कर्ज नक्की मिळेल का?','मला नेमके किती अनुदान मिळेल','जीएसटी नंबर म्हणजे काय?','नोंदणीशिवाय सुरू करू का','नमस्कार'],
};
const ideas={en:'tailoring',hi:'सिलाई',mr:'सिलाई'};
for(const l of ['hi','mr','en']){
  const r=await journey(b,l,[ideas[l],l==='mr'?'पुणे':'Lucknow',l==='en'?'10 lakh':'दस लाख','general'],null);
  const page=r.page;
  const inp=page.locator('input[placeholder]').last();
  console.log('#### ADVISOR',l,'inputvisible',await inp.isVisible(),'ph',await inp.getAttribute('placeholder'));
  for(const q of Q[l]){
    const before=(await page.innerText('body')).length;
    await inp.fill(q);
    const t0=Date.now();
    await page.getByRole('button',{name:/सलाह लें|सल्ला घ्या|Get advice|Ask/i}).last().click();
    await page.waitForTimeout(2500);
    const body=await page.innerText('body');
    const hd=body.search(/बोलकर या लिखकर|बोलून किंवा लिहून|Ask a question/);const i=hd;
    console.log('Q:',q,'\n  A(',Date.now()-t0,'ms ):',body.slice(i>=0?i:0).replace(/\n+/g,' / ').slice(0,650));
  }
  await page.screenshot({path:`adv-${l}.png`,fullPage:true});
  await r.ctx.close();
}
await b.close();
