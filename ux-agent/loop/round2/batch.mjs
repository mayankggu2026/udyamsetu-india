import {launch,journey,OUT} from './lib.mjs';
import fs from 'node:fs';
// [key, expected, en, hi, mr]
const IDEAS=[
['vague-shop','retail?/ask','shop','dukan','dukan'],
['vague-work','ask','i want to start some business','kuch apna kaam shuru karna hai','kahi tari suru karaycha ahe'],
['chai','food','tea stall','चाय की टपरी','चहाची टपरी'],
['samosa','food','samosa kachori stall','samose kachori ka thela','वडापाव गाडी'],
['paneer','food/dairy','paneer making unit','paneer banana','paneer banvane'],
['mushroom','farm/agri','mushroom farming','मशरूम की खेती','मशरूम शेती'],
['bees','farm','bee keeping','मधुमक्खी पालन','मधमाशी पालन'],
['mithai','food','sweet shop','मिठाई की दुकान','मिठाईचे दुकान'],
['carpenter','manufacturing','furniture carpentry workshop','बढ़ई फर्नीचर workshop','सुतारकाम फर्निचर'],
['electrician','localService','electrician and plumber service','bijli mistri ka kaam','इलेक्ट्रिशियन सेवा'],
['pickle','food','pickle and papad making','achaar papad banana','लोणचे पापड'],
['icecream','food','icecream parlour','आइसक्रीम पार्लर','आईस्क्रीम पार्लर'],
['erickshaw','transport','e-rickshaw','ई रिक्शा चलाना','ई रिक्षा'],
['laundry','localService','laundry dry cleaning','लॉन्ड्री धोबी','लाँड्री ड्रायक्लीन'],
['computer','coaching','computer training institute','कंप्यूटर सेंटर','संगणक प्रशिक्षण केंद्र'],
['lab','clinic','pathology lab','पैथोलॉजी लैब','पॅथॉलॉजी लॅब'],
['daycare','coaching/local','day care creche','बच्चों का झूलाघर','पाळणाघर'],
['tent','localService','tent house event management','टेंट हाउस','मंडप डेकोरेटर'],
['garments','retail','readymade garments shop','कपड़े की दुकान','कपड्यांचे दुकान'],
['hardware','retail','hardware and paint shop','hardware paint ki dukan','हार्डवेअर दुकान'],
['sabzi','retail/food','vegetable vendor','सब्ज़ी का ठेला','भाजीपाला विक्री'],
['cycle','repair','cycle puncture repair shop','cycle puncture ki dukan','सायकल पंक्चर दुरुस्ती'],
['flourmill','manufacturing/food','flour and spice mill','आटा और मसाला चक्की','पीठ आणि मसाला गिरणी'],
['tiffin','food/cloudkitchen','tiffin service','टिफिन सर्विस','डबा सर्व्हिस'],
['software','itServices','app development freelancing','ऐप बनाने का काम','ॲप डेव्हलपमेंट'],
['coldstorage','?','cold storage','कोल्ड स्टोरेज','कोल्ड स्टोरेज'],
['jutebag','manufacturing/tailoring','jute bag making','jute bag banana','कापडी पिशव्या'],
['pottery','manufacturing','pottery','कुम्हार मिट्टी के बर्तन','कुंभारकाम'],
['mensalon','salon','mens salon barber','नाई की दुकान','सलून'],
['fertilizer','retail+licence','fertilizer pesticide shop','khad beej ki dukan','खत बियाणे दुकान'],
['spice','food/manufacturing','masala powder making','masala powder banana','मसाला उद्योग'],
['typo1','pharmaRetail','medicl stor','medical stor kholna','medikal store suru kara'],
['typo2','tailoring','tailer shop','darzi ka kaam','shivankam'],
['ramble','tailoring','my wife knows stitching and we want to start something small near our house please tell what to do','meri biwi ko silai aati hai ghar ke paas kuch chhota shuru karna hai','mazya bayko la shivan yete, gharaat kahi suru karaych'],
['mixed','dairy','dairy business ke liye','dairy ka business karna hai','dairy cha vyavsay'],
];
const CFG={en:{city:'Pune',budget:'8 lakh',owner:'General'},hi:{city:'Faridabad',budget:'आठ लाख',owner:'सामान्य'},mr:{city:'Pune',budget:'आठ लाख',owner:'सामान्य'}};
const lang=process.argv[2];
const b=await launch();const out=[];
for(let i=0;i<IDEAS.length;i++){
  const idea=IDEAS[i][2+['en','hi','mr'].indexOf(lang)];
  const c=CFG[lang];let rec={key:IDEAS[i][0],exp:IDEAS[i][1],idea};
  try{const r=await journey(b,lang,[idea,c.city,c.budget,c.owner]);rec.ok=r.ok;rec.body=r.body;
   if(i%8===0) await r.page.screenshot({path:`${OUT}b-${lang}-${IDEAS[i][0]}.png`,fullPage:true});
   await r.ctx.close();}catch(e){rec.err=String(e).slice(0,200);}
  out.push(rec);fs.writeFileSync(`${OUT}batch-${lang}.json`,JSON.stringify(out,null,1));
}
await b.close();console.log('done',lang);
