import {launch,journey} from './lib.mjs';
import fs from 'node:fs';
const IDEAS=[
['medical store','मेडिकल स्टोर खोलना है','मेडिकल स्टोअर सुरू करायचे आहे'],
['pharma distribution','दवा का थोक डिस्ट्रीब्यूशन','औषध वितरण (डिस्ट्रीब्युशन) व्यवसाय'],
['dawai ki dukan','dawai ki dukan kholni hai','औषधांचे दुकान'],
['tailoring','सिलाई की दुकान','शिवणकाम'],
['dairy','डेयरी / दूध का काम','दूध डेअरी'],
['poultry','मुर्गी पालन','कुक्कुटपालन'],
['goat farm','बकरी पालन','शेळीपालन'],
['bakery','बेकरी','बेकरी'],
['beauty parlour','ब्यूटी पार्लर','ब्युटी पार्लर'],
['restaurant','ढाबा','हॉटेल / ढाबा'],
['kirana','किराना दुकान','किराणा दुकान'],
['mobile repair','मोबाइल रिपेयरिंग','मोबाईल दुरुस्ती'],
['gym','जिम','जिम'],
['tuition','ट्यूशन सेंटर','शिकवणी वर्ग'],
['truck transport','ट्रक ट्रांसपोर्ट','ट्रक वाहतूक'],
['solar panel','सोलर पैनल लगाने का काम','सोलर पॅनेल'],
['agarbatti','अगरबत्ती बनाना','अगरबत्ती'],
['atta chakki','आटा चक्की','पिठाची गिरणी'],
['handloom','हथकरघा','हातमाग'],
['jewellery','ज्वैलरी की दुकान','सोन्याचे दागिन्यांचे दुकान'],
['online selling','ऑनलाइन सामान बेचना','ऑनलाइन विक्री'],
['cloud kitchen','क्लाउड किचन','क्लाउड किचन'],
['homestay','होमस्टे','होमस्टे'],
['ayurvedic medicine','आयुर्वेदिक दवा बनाना','आयुर्वेदिक औषध निर्मिती'],
['cosmetics','कॉस्मेटिक सामान बनाना','सौंदर्यप्रसाधने'],
['printing press','प्रिंटिंग प्रेस','छपाई प्रेस'],
['brick kiln','ईंट भट्ठा','वीटभट्टी'],
['car wash','कार वॉश','कार वॉश'],
['photo studio','फोटो स्टूडियो','फोटो स्टुडिओ'],
['cattle feed','पशु आहार','पशुखाद्य'],
['organic farming','जैविक खेती','सेंद्रिय शेती'],
['fish farming','मछली पालन','मत्स्यपालन'],
];
const CFG={en:{city:'Faridabad',budget:'5 lakh',owner:'Woman Entrepreneur'},hi:{city:'फरीदाबाद',budget:'दस लाख',owner:'Woman Entrepreneur'},mr:{city:'पुणे',budget:'दहा लाख',owner:'Woman Entrepreneur'}};
const lang=process.argv[2];
const b=await launch();
const out=[];
for(let i=0;i<IDEAS.length;i++){
  const idea=lang==='en'?IDEAS[i][0]:lang==='hi'?IDEAS[i][1]:IDEAS[i][2];
  const c=CFG[lang];
  let rec={n:IDEAS[i][0],idea,ok:false};
  try{
    const r=await journey(b,lang,[idea,c.city,c.budget,c.owner],null);
    rec.ok=r.ok;rec.body=r.body;
    if(i%6===0) await r.page.screenshot({path:`/home/claude/udyamsetu-india/ux-agent/loop/round1/b-${lang}-${i}.png`,fullPage:true});
    await r.ctx.close();
  }catch(e){rec.err=String(e).slice(0,200);}
  out.push(rec);
  fs.writeFileSync(`/home/claude/udyamsetu-india/ux-agent/loop/round1/batch-${lang}.json`,JSON.stringify(out,null,1));
}
await b.close();
console.log('done',lang);
