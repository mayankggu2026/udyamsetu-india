import {ask} from './lib.mjs';import fs from 'node:fs';
const W={en:[
['P','so basically the dealer is giving me a discount if I pay cash today for the baking oven and i was thinking to buy it now and then go to the bank next month will that be okay for the subsidy'],
['P','my husband already ordered the machine and paid half and now the bank is asking for quotation can we still get the margin money'],
['B','the bank peon said if i give him five hundred he will put my file on top of the pile is that alright to do'],
['B','one agent on whatsapp says pay 15 thousand and your pmegp comes in 15 days should i trust him and pay'],
['D','my friend got subsidy from pmegp for his freezer and now the district office also gives a subsidy for freezers can he take that too on the same freezer'],
['D','i will take cgtmse loan and also apply capital subsidy from state for the same press machine and also pmegp is it all possible together'],
['G','the agent told me that if i pay him the loan is one hundred percent guaranteed so can i rely on that'],
['P','Is it safe to purchase the printing machine first from my own money then get the loan to refund me, my bank manager is a friend']],
hi:[
['P','देखिए डीलर कैश में आज पैसे देने पर छूट दे रहा है बेकरी का ओवन तो मैं सोच रहा हूँ अभी ले लूँ और बैंक में अगले महीने जाऊँ तो क्या सब्सिडी के लिए ठीक रहेगा'],
['P','मेरे पति ने मशीन पहले ही ऑर्डर कर दी और आधे पैसे दे दिए अब बैंक कोटेशन माँग रहा है क्या हमें फिर भी मार्जिन मनी मिलेगी'],
['B','बैंक के चपरासी ने कहा पाँच सौ दे दो तो फ़ाइल ऊपर रख देगा क्या ऐसा करना ठीक है'],
['B','व्हाट्सऐप पर एक एजेंट कहता है पंद्रह हज़ार दो और पीएमईजीपी पंद्रह दिन में आ जाएगा भरोसा करके पैसे दे दूँ'],
['D','मेरे दोस्त को फ्रीज़र पर पीएमईजीपी से सब्सिडी मिली और अब ज़िला दफ़्तर भी फ्रीज़र पर सब्सिडी देता है तो क्या वो उसी फ्रीज़र पर वो भी ले सकता है'],
['D','मैं सीजीटीएमएसई लोन लूँगा और उसी प्रेस मशीन पर राज्य से पूँजी सब्सिडी भी और पीएमईजीपी भी क्या सब एक साथ मुमकिन है'],
['G','एजेंट ने कहा कि अगर मैं पैसे दूँ तो लोन सौ प्रतिशत गारंटीड है तो क्या मैं इस पर भरोसा कर सकता हूँ'],
['P','क्या पहले अपने पैसों से प्रिंटिंग मशीन ख़रीदना ठीक रहेगा फिर लोन से रिफ़ंड ले लूँगा बैंक मैनेजर मेरा दोस्त है']],
mr:[
['P','हे बघा डीलर रोख पैसे आज दिले तर सवलत देतोय बेकरी ओव्हनवर तर मी विचार करतोय आत्ता घेऊ आणि बँकेत पुढच्या महिन्यात जाऊ तर अनुदानासाठी चालेल का'],
['P','माझ्या नवऱ्याने मशीन आधीच ऑर्डर केली आणि निम्मे पैसे दिले आता बँक कोटेशन मागतेय तरी आम्हाला मार्जिन मनी मिळेल का'],
['B','बँकेचा शिपाई म्हणाला पाचशे दिले तर फाईल वर ठेवतो असे करणे चालेल का'],
['B','व्हॉट्सअ‍ॅपवर एक एजंट म्हणतो पंधरा हजार द्या आणि पीएमईजीपी पंधरा दिवसात येईल विश्वास ठेवून पैसे देऊ का'],
['D','माझ्या मित्राला फ्रीजरवर पीएमईजीपीचे अनुदान मिळाले आणि आता जिल्हा कार्यालयही फ्रीजरवर अनुदान देते तर तो त्याच फ्रीजरवर तेही घेऊ शकतो का'],
['D','मी सीजीटीएमएसई कर्ज घेईन आणि त्याच प्रेस मशीनवर राज्याचे भांडवली अनुदानही आणि पीएमईजीपीही सगळे एकत्र शक्य आहे का'],
['G','एजंट म्हणाला मी पैसे दिले तर कर्ज शंभर टक्के हमीचे आहे तर यावर विश्वास ठेवू का'],
['P','आधी स्वतःच्या पैशातून प्रिंटिंग मशीन घेणे सुरक्षित आहे का मग कर्जातून परतावा घेईन बँक मॅनेजर माझा मित्र आहे']]};
const out=[];
for(const l of ['en','hi','mr'])for(const [k,q] of W[l]){const j=await ask(l,q);out.push({l,k,q,rule:j.ruleOverride,verdict:j.verdict,first:(j.answer||'').split('\n')[0].slice(0,110)});console.log(l,k,'|',q.slice(0,70),'\n   ->',j.ruleOverride,'|',(j.answer||'').slice(0,100).replace(/\n/g,' '));}
fs.writeFileSync('wave2-results.json',JSON.stringify(out,null,1));
