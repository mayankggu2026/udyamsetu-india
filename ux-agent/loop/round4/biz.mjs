import {launch,journey,OUT} from './ui.mjs';import fs from 'node:fs';
const lang=process.argv[2];
const B={
en:[['medical store','I want to open a medical store'],['kirana','I want to start a kirana shop'],['tailoring','I want to start tailoring work'],['cyber cafe','I want to open a cyber cafe'],['ice cream parlour','I want to open an ice cream parlour'],['pathology lab','I want to start a pathology lab'],['poultry','I want to start a poultry farm'],['cloud kitchen','I want to start a cloud kitchen'],['e-rickshaw','I want to buy e-rickshaws and run them'],['driving school','I want to open a driving school'],['bakery','I want to start a bakery'],['medical store (mr word)','औषधाचे दुकान']],
hi:[['medical store','मुझे मेडिकल स्टोर खोलना है'],['kirana','मुझे किराना दुकान शुरू करनी है'],['tailoring','मुझे सिलाई का काम शुरू करना है'],['cyber cafe','मुझे साइबर कैफे खोलना है'],['ice cream parlour','मुझे आइसक्रीम पार्लर खोलना है'],['pathology lab','मुझे पैथोलॉजी लैब शुरू करनी है'],['poultry','मुझे मुर्गी पालन शुरू करना है'],['cloud kitchen','मुझे क्लाउड किचन शुरू करना है'],['e-rickshaw','मुझे ई-रिक्शा चलाने का काम शुरू करना है'],['driving school','मुझे ड्राइविंग स्कूल खोलना है'],['bakery','मुझे बेकरी शुरू करनी है'],['medical store (mr word)','औषधाचे दुकान']],
mr:[['medical store','मला मेडिकल स्टोअर सुरू करायचे आहे'],['kirana','मला किराणा दुकान सुरू करायचे आहे'],['tailoring','मला शिवणकाम सुरू करायचे आहे'],['cyber cafe','मला सायबर कॅफे सुरू करायचे आहे'],['ice cream parlour','मला आइस्क्रीम पार्लर सुरू करायचे आहे'],['pathology lab','मला पॅथॉलॉजी लॅब सुरू करायची आहे'],['poultry','मला कुक्कुटपालन सुरू करायचे आहे'],['cloud kitchen','मला क्लाउड किचन सुरू करायचे आहे'],['e-rickshaw','मला ई-रिक्षा चालवायचे काम सुरू करायचे आहे'],['driving school','मला ड्रायव्हिंग स्कूल सुरू करायचे आहे'],['bakery','मला बेकरी सुरू करायची आहे'],['medical store (mr word)','औषधाचे दुकान']]};
const CITY={en:'Pune',hi:'लखनऊ',mr:'कोल्हापूर'},BUD={en:'12 lakh',hi:'बारह लाख',mr:'१२ लाख'},OWN={en:'General',hi:'सामान्य',mr:'सामान्य'};
const b=await launch();const out=[];
for(const [name,idea] of B[lang]){
  const t0=Date.now();
  const r=await journey(b,lang,[idea,CITY[lang],BUD[lang],OWN[lang]]);
  const body=await r.page.innerText('body');
  await r.page.screenshot({path:OUT+`biz-${lang}-${name.replace(/\W+/g,'_')}.png`});
  out.push({lang,name,ok:r.ok,k:r.k,sec:((Date.now()-t0)/1000).toFixed(1),errs:r.errs,head:body.split('\n').filter(Boolean).slice(3,9).join(' | '),body});
  await r.ctx.close();
}
fs.writeFileSync(OUT+`biz-${lang}.json`,JSON.stringify(out,null,1));
await b.close();
