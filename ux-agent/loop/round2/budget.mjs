import {launch,open,say,isRoad,OUT} from './lib.mjs';
const lang=process.argv[2];const b=await launch();
const stepOf=async p=>{const t=await p.innerText('body');const m=t.match(/(?:Step|चरण|टप्पा) (\d) (?:of|\/) 5/);return m?+m[1]:0};
const IDEA={en:'tailoring',hi:'सिलाई',mr:'शिवणकाम'}[lang];
const CITY={en:'Pune',hi:'फरीदाबाद',mr:'पुणे'}[lang];
const BUD=['1','100','500','5000','50000','0','-5','five','5 lakh 20 thousand','सवा लाख','ढाई लाख','डेढ़ करोड़','paanch hazaar','₹5,00,000','5,00,000','5.5 L','twenty lakh','10 crore','1000 crore','99999999999','1 arab','पांच','5','०','पाच हजार','पन्नास हजार','एक कोटी','दीड कोटी','five hundred rupees','bahut kam','paisa nahi hai','khup kami','20 lakh'];
for(const v of BUD){
  const {ctx,page}=await open(b,lang);await say(page,IDEA);await say(page,CITY);await say(page,v);
  let s=await stepOf(page);let out='';
  if(s===4){await page.getByRole('button',{name:/General|सामान्य|सर्वसाधारण/}).first().click();await page.waitForTimeout(800);}
  if(await isRoad(page)){
   const t=(await page.innerText('body')).split('\n').filter(x=>x.trim());
   const h=t.find(x=>/·/.test(x));const i3=t.findIndex(x=>/^3\./.test(x));const i4=t.findIndex(x=>/^4\./.test(x));
   out=`ROADMAP ${h} || C3: ${t.slice(i3+1,i3+2)} || C4: ${t.slice(i4+1,i4+2)}`;
   const note=t.filter(x=>/40%|50 लाख|ceiling|सीमा|limit|मर्यादा/i.test(x)).slice(0,2).join(' ## ');
   out+=' || NOTE: '+note.slice(0,260);
  } else {out='stays step'+s+': '+(await page.innerText('body')).split('\n').filter(x=>x.trim()).slice(3,9).join(' / ').slice(0,220);}
  console.log(`budget ${JSON.stringify(v)} => ${out}`);
  await ctx.close();
}
await b.close();
