import {launch,open,say,isRoad,OUT} from './ui5.mjs';
const A={en:['stationery shop','Nagpur','ten lakh'],hi:['स्टेशनरी की दुकान','नागपुर','दस लाख'],mr:['स्टेशनरीचे दुकान','नागपूर','दहा लाख']};
const O={en:['OBC','I am from SC community','woman and also SC','ex serviceman','minority','physically handicapped','my wife will own it','partnership with my brother','not sure','mera naam Ravi hai'],hi:['ओबीसी','मैं अनुसूचित जाति से हूँ','पिछड़ा वर्ग','पूर्व सैनिक','अल्पसंख्यक','दिव्यांग','मेरी पत्नी के नाम पर','भाई के साथ साझेदारी','पता नहीं','मेरा नाम रवि है'],mr:['ओबीसी','मी अनुसूचित जातीचा आहे','इतर मागासवर्ग','माजी सैनिक','अल्पसंख्याक','दिव्यांग','माझ्या बायकोच्या नावावर','भावासोबत भागीदारी','माहित नाही','माझे नाव रवी आहे']};
const b=await launch();
for(const l of ['en','hi','mr'])for(const o of O[l]){
 const {page,ctx}=await open(b,l);
 await page.getByText({en:/type here/i,hi:/या यहाँ लिखें/,mr:/इथे लिहा/}[l]).first().click().catch(()=>{});
 for(const v of A[l])await say(page,v);
 await say(page,o);await page.waitForTimeout(900);
 const t=await page.innerText('body');
 const road=await isRoad(page);const hdr=t.split('\n').find(s=>s.includes('·')&&/₹/.test(s));
 console.log(l,JSON.stringify(o),'| road',road,'|',road?hdr:t.split('\n').filter(Boolean).slice(3,8).join(' / ').slice(0,160));
 await ctx.close();}
await b.close();
