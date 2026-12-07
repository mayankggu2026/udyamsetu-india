import {launch,journey} from './lib.mjs';
const b=await launch();
const C=['sabji mandi ke paas','Delhi','Bangalore','Goa','Pondicherry','Srinagar','Port Blair','Navi Mumbai','Gurgaon','Poona','Shillong','uttar pradesh','Kolhapurr','Ranchi','पुणें','Mumbai','नई दिल्ली','Hyderabad','Kolkata','Chennai','Chandigarh','Noida','Ghaziabad','Jaipur'];
for(const c of C){const r=await journey(b,'hi',['सिलाई',c,'पांच लाख','सामान्य']);
 const h=r.body.split('\n').find(x=>/·/.test(x));
 const t=r.body.split('\n').filter(x=>x.trim());const i5=t.findIndex(x=>/^5\./.test(x));
 console.log(c,'=>',r.ok?h:'NO',' || DIC:',t[i5+1]);await r.ctx.close();}
await b.close();
