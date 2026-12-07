import {launch,open,say,isRoad,OUT} from './lib.mjs';
import fs from 'node:fs';
const lang=process.argv[2];
const log=[];const L=(...a)=>{const s=a.join(' ');log.push(s);console.log(s)};
const b=await launch();
const stepOf=async p=>{const t=await p.innerText('body');const m=t.match(/(?:Step|चरण|टप्पा) (\d) (?:of|\/) 5/);return m?+m[1]:0};
async function summ(p){
  const t=(await p.innerText('body')).split('\n').filter(x=>x.trim());
  const road=await isRoad(p);
  if(road){const i=t.findIndex(x=>/·/.test(x));return 'ROADMAP: '+t[i];}
  const st=await stepOf(p);
  // title + alerts: lines between header and chips; take lines 3..9
  return `step${st}: `+t.slice(3,9).join(' / ').slice(0,260);
}
const IDEA={en:'tailoring',hi:'सिलाई',mr:'शिवणकाम'}[lang];
const CITY0={en:'Pune',hi:'फरीदाबाद',mr:'पुणे'}[lang];
async function toStep(p,n){ // answer idea (and city, budget) to reach step n
  const vals=[IDEA,CITY0,{en:'5 lakh',hi:'पांच लाख',mr:'पाच लाख'}[lang]];
  while((await stepOf(p))<n&&!(await isRoad(p))){const s=await stepOf(p);await say(p,vals[s-1]);}
}
async function fresh(n){const o=await open(b,lang);await toStep(o.page,n);return o;}
const sect=n=>L('\n=== '+n+' ['+lang+']');
// A: empty
sect('A empty answers');
{const {ctx,page}=await open(b,lang);
 for(const v of ['','   ','.','?']){const inp=page.locator('input[type=text], input:not([type]), textarea').first();await inp.fill(v);await inp.press('Enter');await page.waitForTimeout(600);L('idea',JSON.stringify(v),'=>',await summ(page));}
 // click Continue with empty
 const c=page.getByRole('button',{name:/Continue|आगे बढ़ें|पुढे जा/});await c.first().click({force:true}).catch(e=>L('continue click err'));await page.waitForTimeout(500);L('continue-empty =>',await summ(page));
 await page.screenshot({path:OUT+`A-empty-${lang}.png`,fullPage:true});await ctx.close();}
// B: skip
sect('B skip');
{const {ctx,page}=await open(b,lang);await say(page,IDEA);
 const skip=()=>page.getByRole('button',{name:/Skip|छोड़ें|वगळा/}).first();
 for(let i=0;i<3;i++){await skip().click().catch(()=>L('no skip'));await page.waitForTimeout(700);L('skip',i+2,'=>',await summ(page));}
 await page.screenshot({path:OUT+`B-skip-${lang}.png`,fullPage:true});
 // then type owner General after skipping
 await ctx.close();}
// B2: skip then give valid values
{const {ctx,page}=await open(b,lang);await say(page,IDEA);
 const skip=()=>page.getByRole('button',{name:/Skip|छोड़ें|वगळा/}).first();
 await skip().click();await page.waitForTimeout(500);L('skip city then type city =>');await say(page,CITY0);L(' ',await summ(page));
 await skip().click();await page.waitForTimeout(500);L(' skip budget =>',await summ(page));await say(page,{en:'5 lakh',hi:'पांच लाख',mr:'पाच लाख'}[lang]);L(' budget typed =>',await summ(page));
 await skip().click();await page.waitForTimeout(700);L(' skip owner =>',await summ(page));
 const body=await page.innerText('body');L(' amber/assumed note present:',/assum|मान(ा|कर)|गृहीत|गृहित|अंदाज/i.test(body));
 await page.screenshot({path:OUT+`B2-skip-owner-${lang}.png`,fullPage:true});await ctx.close();}
// C: back and change
sect('C back & change');
{const {ctx,page}=await open(b,lang);await toStep(page,4);L('at',await summ(page));
 const back=()=>page.getByRole('button',{name:/Back|पीछे|मागे/}).first();
 await back().click();await page.waitForTimeout(500);L('back1 =>',await summ(page));
 const inpv=await page.locator('input[type=text]').first().inputValue().catch(()=>'?');L(' prefilled input value:',JSON.stringify(inpv));
 await back().click();await page.waitForTimeout(500);L('back2 =>',await summ(page));
 const inpv2=await page.locator('input[type=text]').first().inputValue().catch(()=>'?');L(' prefilled:',JSON.stringify(inpv2));
 await back().click();await page.waitForTimeout(500);L('back3 =>',await summ(page));
 const inpv3=await page.locator('input[type=text]').first().inputValue().catch(()=>'?');L(' prefilled:',JSON.stringify(inpv3));
 await back().click().catch(()=>L(' no back at step1 (ok)'));await page.waitForTimeout(400);L('back4 =>',await summ(page));
 // change idea to something else and go forward
 await say(page,{en:'bakery',hi:'बेकरी',mr:'बेकरी'}[lang]);L('new idea =>',await summ(page));
 await say(page,{en:'Lucknow',hi:'लखनऊ',mr:'नागपूर'}[lang]);L('new city =>',await summ(page));
 await say(page,{en:'20 lakh',hi:'बीस लाख',mr:'वीस लाख'}[lang]);L('new budget =>',await summ(page));
 const chip=page.getByRole('button',{name:/Woman|महिला/}).first();await chip.click();await page.waitForTimeout(900);L('owner chip =>',await summ(page));
 // back from roadmap?
 const bb=await page.getByRole('button',{name:/Back|पीछे|मागे/}).count();L(' back button on roadmap:',bb);
 await page.screenshot({path:OUT+`C-changed-${lang}.png`,fullPage:true});await ctx.close();}
// D budgets
sect('D budgets');
const BUD=['1','100','500','5000','50000','0','-5','five','5 lakh 20 thousand','सवा लाख','ढाई लाख','डेढ़ करोड़','paanch hazaar','₹5,00,000','5,00,000','5.5 L','twenty lakh','10 crore','1000 crore','99999999999','1 arab','1 lakh crore','पांच','5','०','पाच हजार','पन्नास हजार','एक कोटी','five hundred rupees','bahut kam','paisa nahi hai'];
{let o=await fresh(3);
 for(const v of BUD){
   await say(o.page,v);const s=await summ(o.page);
   if(await isRoad(o.page)){const t=await o.page.innerText('body');const c3=t.split('\n').filter(x=>x.trim());const i=c3.findIndex(x=>/^3\./.test(x));const i4=c3.findIndex(x=>/^4\./.test(x));L('budget',JSON.stringify(v),'=>',s.slice(0,140),'|| C3:',c3.slice(i+1,i+2).join(' '),'|| C4:',c3.slice(i4+1,i4+2).join(' '));
     await o.page.screenshot({path:OUT+`D-${lang}-${v.replace(/[^a-z0-9]/gi,'_').slice(0,15)}.png`,fullPage:false}).catch(()=>{});
     await o.ctx.close();o=await fresh(3);}
   else L('budget',JSON.stringify(v),'=>',s.slice(0,230));
 }
 await o.ctx.close();}
// E cities
sect('E cities');
const CITY=['Barkal','Kagal','Lukhnow','Faridbad','Ghaziabadd','Gurgaon','Gurugram','Bombay','Poona','Delhi','Bangalore','uttar pradesh','UP','Haryana','Maharashtra','Kolhapurr','nowhere','123','गुड़गांव','पुणें','गाव कागल','mera gaon','sabji mandi ke paas','Vasai Virar','Navi Mumbai','Mathura','Hapur','Bhiwadi','Sonipat','Panipat','Nashik','Satara','Latur','Dhule','Amravati','Ujjain','Raipur','Ranchi','Dehradun','Srinagar','Shillong','Port Blair','Goa','Pondicherry'];
{let o=await fresh(2);
 for(const v of CITY){
   await say(o.page,v);const s=await summ(o.page);
   if(await stepOf(o.page)>=3||await isRoad(o.page)){const t=await o.page.innerText('body');L('city',JSON.stringify(v),'=> ACCEPTED',s.slice(0,60));await o.ctx.close();o=await fresh(2);}
   else L('city',JSON.stringify(v),'=> stays:',s.slice(0,200));
 }
 await o.ctx.close();}
// F owners
sect('F owners');
const OWN=['mahila','mahilla','woman','ladies','SC','obc','OBC','st','shg','self help group','bachat gat','general','gen','jenral','private limited','pvt ltd','llp','ex-serviceman','divyang','minority','nahi pata','asdf','SC/ST','sc st','महिला','अनुसूचित जाति','बचत गट','सामान्य','जनरल','खुला','ओबीसी','स्वयं सहायता समूह','मी महिला आहे','main ek aurat hoon','meri biwi ke naam par','company','partnership firm'];
{let o=await fresh(4);
 for(const v of OWN){
   await say(o.page,v);
   if(await isRoad(o.page)){const s=await summ(o.page);L('owner',JSON.stringify(v),'=>',s);await o.ctx.close();o=await fresh(4);}
   else L('owner',JSON.stringify(v),'=> stays:',(await summ(o.page)).slice(0,200));
 }
 await o.ctx.close();}
fs.writeFileSync(OUT+`hostile-${lang}.log`,log.join('\n'));
await b.close();
