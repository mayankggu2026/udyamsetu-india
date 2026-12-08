import {launch,journey,OUT} from './ui5.mjs';import fs from 'node:fs';
const A={en:['I want to start a bakery','Pune','General'],hi:['मुझे बेकरी शुरू करनी है','लखनऊ','सामान्य'],mr:['मला बेकरी सुरू करायची आहे','कोल्हापूर','सर्वसाधारण']};
const B={
en:[['thirty five lakh',35],['twenty two lakh fifty thousand',22.5],['forty five lakh rupees',45],['two crore fifty lakh',250],['2 crore 50 lakh',250],['1.5 cr',150],['one and a half crore',150],['twelve and a half lakh',12.5],['fifty thousand',0.5],['rs 7,50,000',7.5],['I think around 8 lakh',8],['10 lakh 50 thousand',10.5],['around ten to twelve lakh',null],['seventy five lakh',75],['5L',5]],
hi:[['पंद्रह लाख',15],['साढ़े बारह लाख',12.5],['पचास हज़ार',0.5],['दो करोड़',200],['डेढ़ करोड़',150],['पैंतीस लाख',35],['तेरह लाख',13],['सात लाख पचहत्तर हज़ार',7.75],['दो करोड़ पचास लाख',250],['१२ लाख 50 हजार',12.5],['bees lakh',20],['चार लाख सत्तासी हज़ार',4.87],['ढाई लाख',2.5],['सवा लाख',1.25],['बजट है 1.5 करोड़',150]],
mr:[['पंधरा लाख',15],['साडे बारा लाख',12.5],['पन्नास हजार',0.5],['दोन कोटी',200],['दीड कोटी',150],['बारा लाख',12],['पस्तीस लाख',35],['सात लाख पंच्याहत्तर हजार',7.75],['दोन कोटी पन्नास लाख',250],['चार लाख एकावन्न हजार',4.51],['अडीच लाख',2.5],['सव्वा लाख',1.25],['१२ लाख ५० हजार',12.5],['माझे बजेट वीस लाख आहे',20],['पंचेचाळीस लाख',45]]};
const b=await launch();const out=[];
for(const l of ['en','hi','mr'])for(const [t,exp] of B[l]){
  const r=await journey(b,l,[A[l][0],A[l][1],t,A[l][2]]);
  const body=await r.page.innerText('body');
  const m=body.match(/(budget|बजट|बजेट)[^\n·]{0,40}/i);
  const hdr=m?m[0]:null;
  out.push({l,t,exp,ok:r.ok,hdr});
  console.log(l,JSON.stringify(t),'exp',exp,'| road',r.ok,'|',hdr);
  await r.ctx.close();
}
fs.writeFileSync('numui5.json',JSON.stringify(out,null,1));await b.close();
