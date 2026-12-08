import {launch,journey,OUT} from './ui5.mjs';import {S} from './data5.mjs';
const pick={en:[2,17,35,52+0],hi:[1,18,36,53],mr:[20,34,44,3]}; // indexes into S[l]
const A={en:['I want to open a bakery','Pune','10 lakh','General'],hi:['मुझे बेकरी खोलनी है','लखनऊ','दस लाख','सामान्य'],mr:['मला बेकरी सुरू करायची आहे','कोल्हापूर','दहा लाख','सर्वसाधारण']};
const b=await launch();
for(const l of ['en','hi','mr']){
 const r=await journey(b,l,A[l]);const p=r.page;
 for(const [i,idx] of pick[l].entries()){
  const q=S[l][idx][1];
  const inp=p.locator('input[type=text], textarea').last();await inp.fill(q);
  await p.locator('button').filter({hasText:/Ask advisor|सलाह लें|सल्ला घ्या/}).first().tap();await p.waitForTimeout(2500);
  const txt=await p.innerText('body');const k=Math.max(txt.lastIndexOf('Listen'),txt.lastIndexOf('सुनें'),txt.lastIndexOf('ऐका'));
  console.log(l,S[l][idx][0],'Q:',q.slice(0,60),'\n   UI A:',txt.slice(k+5,k+170).replace(/\n/g,' '));
  await p.screenshot({path:OUT+`advui-${l}-${i}.png`});await p.waitForTimeout(700);
 }
 await r.ctx.close();}
await b.close();
