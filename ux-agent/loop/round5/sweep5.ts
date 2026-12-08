import {interpretBudget} from '../../../src/utils/guidedFlowHelpers';
import fs from 'node:fs';
const HI='एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'.split(' ');
const MR='एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस एकेचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एकावन्न बावन्न त्रेपन्न चोपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एक्काहत्तर बाहत्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी एक्क्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्क्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्व्याण्णव'.split(' ');
const EN='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
for(let t=0;t<8;t++){EN.push(tens[t]);for(let u=1;u<=9;u++)EN.push(tens[t]+' '+EN[u-1]);}
console.log(HI.length,MR.length,EN.length);
const U={en:['lakh','thousand'],hi:['लाख','हज़ार'],mr:['लाख','हजार']};
const W={en:EN,hi:HI,mr:MR};
const res:any[]=[];
for(const l of ['en','hi','mr'] as const){
 W[l].forEach((w,i)=>{const n=i+1;
  // N lakh
  let r:any=interpretBudget(`${w} ${U[l][0]}`);
  res.push({l,t:`${w} ${U[l][0]}`,exp:n,kind:r.kind,got:r.lakhs,st:r.kind==='amount'?(Math.abs(r.lakhs-n)<1e-6?'pass':'WRONG'):'reask'});
  // N thousand (only multiples making 0.01*n lakh) -> n thousand = n/100 lakh ; only for n>=10
  if(n>=10){r=interpretBudget(`${w} ${U[l][1]}`);const e=n/100;
   res.push({l,t:`${w} ${U[l][1]}`,exp:e,kind:r.kind,got:r.lakhs,st:r.kind==='amount'?(Math.abs(r.lakhs-e)<1e-6?'pass':'WRONG'):'reask'});}
  // 4 lakh + N thousand
  if(n>=10&&n<=99){const t=`${W[l][3]} ${U[l][0]} ${w} ${U[l][1]}`;r=interpretBudget(t);const e=4+n/100;
   res.push({l,t,exp:e,kind:r.kind,got:r.lakhs,st:r.kind==='amount'?(Math.abs(r.lakhs-e)<1e-6?'pass':'WRONG'):'reask'});}
 });}
fs.writeFileSync('sweep5-raw.json',JSON.stringify(res,null,1));
const tal:any={};for(const r of res){tal[r.l]??={pass:0,reask:0,WRONG:0};tal[r.l][r.st]++;}console.log(tal);
for(const l of ['en','hi','mr']){const w=res.filter(r=>r.l===l&&r.st==='WRONG');console.log(l,'WRONG',w.length,w.slice(0,12).map(r=>r.t+'=>'+r.got+'(exp '+r.exp+')').join(' ; '));
 const ra=res.filter(r=>r.l===l&&r.st==='reask');console.log(l,'REASK',ra.length,ra.slice(0,25).map(r=>r.t).join(' ; '));}
