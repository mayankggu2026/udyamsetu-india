import {launch,journey,OUT} from './ui.mjs';
const Q={en:['my cousin bought a flour mill first and then took the loan, he got the subsidy, so I can too?','Can I take PMEGP margin money and also the state capital subsidy for the same oil press','The loan is sanctioned, my letter is in hand. Can I now buy the machine from the vendor?','the bank peon said if i give him five hundred he will put my file on top of the pile is that alright to do'],
hi:['दोस्त के लिए पूछ रहा हूँ, उसने पिछले महीने टेम्पो ख़रीदा, अब पीएमईजीपी लोन लेना चाहता है, चलेगा?','क्या एक डेयरी चिलर पर पीएमईजीपी, राज्य एमएसएमई नीति और पीएमएफएमई तीनों मिल सकती हैं','लोन मंज़ूर हो गया है, पत्र हाथ में है। अब क्या मैं वेंडर से मशीन ख़रीद सकता हूँ?','जीएसटी रजिस्ट्रेशन की आधिकारिक फ़ीस कितनी है'],
mr:['माझ्या भावाने आधी पिठाची गिरणी घेतली मग कर्ज घेतले, अनुदान मिळाले, तर मलाही मिळेल का?','एका डेअरी चिलरवर पीएमईजीपी, राज्य एमएसएमई धोरण आणि पीएमएफएमई तिन्ही मिळू शकतात का','कर्ज मंजूर झाले आहे, पत्र हातात आहे. आता मी विक्रेत्याकडून मशीन घेऊ शकतो का?','बँकेचा शिपाई म्हणाला पाचशे दिले तर फाईल वर ठेवतो असे करणे चालेल का']};
const A={en:['I want to open a bakery','Pune','10 lakh','General'],hi:['मुझे बेकरी खोलनी है','लखनऊ','दस लाख','सामान्य'],mr:['मला बेकरी सुरू करायची आहे','कोल्हापूर','१० लाख','सर्वसाधारण']};
const b=await launch();
for(const l of ['en','hi','mr']){
 const r=await journey(b,l,A[l]);const p=r.page;
 for(const [i,q] of Q[l].entries()){
  const inp=p.locator('input[type=text], textarea').last();
  await inp.fill(q);
  const send=p.locator('button').filter({hasText:/Ask advisor|सलाह लें|सल्ला घ्या|सल्लागार/}).first();
  await send.tap();await p.waitForTimeout(2500);
  const txt=await p.innerText('body');
  const idx2=Math.max(txt.lastIndexOf('Listen'),txt.lastIndexOf('सुनें'),txt.lastIndexOf('ऐका'));
  console.log(l,i,'Q:',q.slice(0,50),'\n   A:',txt.slice(idx2+5,idx2+200).replace(/\n/g,' '));
  await p.screenshot({path:OUT+`advui-${l}-${i}.png`});
  await p.waitForTimeout(800);
 }
 await r.ctx.close();
}
await b.close();
