import {launch,journey,OUT} from './ui5.mjs';import fs from 'node:fs';
const lang=process.argv[2];
const B={
en:[['medical_store','planning a medical store near my house'],['kirana','kirana shop in my colony'],['tailoring','ladies tailoring boutique'],['cyber_cafe','a small cyber cafe with printing'],['ice_cream','ice cream parlour'],['pathology_lab','pathology lab for blood tests'],['poultry','poultry farm with 2000 birds'],['cloud_kitchen','cloud kitchen for biryani delivery'],['e_rickshaw','three e-rickshaws on rent'],['driving_school','driving school with two cars'],['bakery','home bakery for cakes'],['aushadh','औषधाचे दुकान']],
hi:[['medical_store','घर के पास दवाई की दुकान खोलनी है'],['kirana','कॉलोनी में किराने की दुकान'],['tailoring','लेडीज़ टेलरिंग बुटीक'],['cyber_cafe','प्रिंटिंग के साथ छोटा साइबर कैफ़े'],['ice_cream','आइसक्रीम की दुकान'],['pathology_lab','ख़ून की जाँच की पैथोलॉजी लैब'],['poultry','दो हज़ार मुर्गियों का फ़ार्म'],['cloud_kitchen','बिरयानी डिलीवरी के लिए क्लाउड किचन'],['e_rickshaw','तीन ई-रिक्शा किराये पर चलाना'],['driving_school','दो गाड़ियों वाला ड्राइविंग स्कूल'],['bakery','घर पर केक की बेकरी'],['aushadh','औषधाचे दुकान']],
mr:[['medical_store','घराजवळ औषधाचे दुकान काढायचे आहे'],['kirana','वसाहतीत किराणा दुकान'],['tailoring','लेडीज टेलरिंग बुटीक'],['cyber_cafe','प्रिंटिंगसह छोटा सायबर कॅफे'],['ice_cream','आईस्क्रीम पार्लर'],['pathology_lab','रक्त तपासणीची पॅथॉलॉजी लॅब'],['poultry','दोन हजार कोंबड्यांचे पोल्ट्री फार्म'],['cloud_kitchen','बिर्याणी डिलिव्हरीसाठी क्लाउड किचन'],['e_rickshaw','तीन ई-रिक्षा भाड्याने चालवणे'],['driving_school','दोन गाड्यांची ड्रायव्हिंग स्कूल'],['bakery','घरगुती केकची बेकरी'],['aushadh','औषधाचे दुकान']]};
const CITY={en:'Jaipur',hi:'नोएडा',mr:'नाशिक'},BUD={en:'eighteen lakh',hi:'अठारह लाख',mr:'सतरा लाख'},OWN={en:'Woman',hi:'महिला',mr:'महिला'};
const b=await launch();const out=[];
for(const [n,idea] of B[lang]){const t0=Date.now();
  const r=await journey(b,lang,[idea,CITY[lang],BUD[lang],OWN[lang]]);
  const body=await r.page.innerText('body');
  await r.page.screenshot({path:OUT+`biz-${lang}-${n}.png`});
  out.push({lang,n,idea,ok:r.ok,k:r.k,sec:((Date.now()-t0)/1000).toFixed(1),errs:r.errs,head:body.split('\n').filter(Boolean).slice(3,7).join(' | '),body});
  console.log(lang,n,r.ok,r.k,out.at(-1).head.slice(0,140));
  await r.ctx.close();}
fs.writeFileSync(OUT+`biz5-${lang}.json`,JSON.stringify(out,null,1));await b.close();
