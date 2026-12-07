import {launch,open} from './lib.mjs';
const b=await launch();
const sel='input[type=text], input:not([type]), textarea';
async function t(lang,name,vals){
  const {ctx,page}=await open(b,lang);
  const out=[];
  for(const v of vals){
    const inp=page.locator(sel).first();
    if(!(await inp.count()&&await inp.isVisible())){out.push(['(no input)',(await page.innerText('body')).slice(0,300).replace(/\n+/g,' / ')]);break;}
    await inp.fill(v);await inp.press('Enter');await page.waitForTimeout(1000);
    const body=await page.innerText('body');
    const ok=(await page.locator('a[href*=".gov.in"]').count())>=5;
    const m=body.split('\n').slice(2,14).join(' / ');
    out.push([v,ok?'ROADMAP: '+body.split('\n').slice(4,8).join(' / '):m.slice(0,330)]);
    if(ok)break;
  }
  console.log('#### ',lang,name);out.forEach(o=>console.log('  IN:',o[0],'\n  OUT:',o[1]));
  await page.screenshot({path:`m-${lang}-${name}.png`,fullPage:true});
  await ctx.close();
}
const cases=process.argv[2];
const S={
hi:[
['short',['दुकान','फरीदाबाद','पांच लाख','महिला']],
['rambling',['भाई मेरे पास थोड़ी ज़मीन है गाँव में और मेरी बीवी सिलाई जानती है तो सोच रहा हूँ कुछ अपना काम शुरू करूँ पर पता नहीं क्या करूँ बच्चों की फीस भी भरनी है','मथुरा','50000','nahi pata']],
['hinglish-typo',['mujhe dawaai ki dukan kholni hai','Faridabad','5 L','SC']],
['village-district',['सिलाई','गाँव बड़कल','डेढ़ करोड़','OBC']],
['state-only',['आटा चक्की','हरियाणा','bahut kam','महिला']],
['gibberish-city',['बेकरी','asdfgh','paanch lakh','SHG']],
['numerals',['किराना','लखनऊ','50000','General']],
],
mr:[
['short',['दुकान','पुणे','पाच लाख','महिला']],
['rambling',['माझ्याकडे थोडी जमीन आहे गावात आणि बायकोला शिवणकाम येतं म्हणून काहीतरी सुरू करावं असं वाटतं पण काय ते कळत नाही','कोल्हापूर','५०००००','माहीत नाही']],
['typo',['malaa shivankaam suru karayche aahe','Satara','डेढ़ करोड़','SC']],
['village',['पिठाची गिरणी','गाव कागल','दीड कोटी','OBC']],
['state',['डेअरी','महाराष्ट्र','खूप कमी','महिला']],
],
en:[
['short',['shop','Lucknow','5 lakh','women']],
['rambling',['i dont know what to do but my wife can stitch clothes and we have some land in village and kids fees also to pay so maybe something small please help','Mathura','50000','nahi pata']],
['typo',['i want to open a medicl stor','Lukhnow','5 L','SC']],
['village',['tailoring','village Barkal','1.5 crore','OBC']],
['state',['flour mill','Uttar Pradesh','very little','woman']],
['budgetwords',['bakery','Pune','paanch lakh','SHG']],
]};
for(const [n,v] of S[cases]) await t(cases,n,v);
await b.close();
