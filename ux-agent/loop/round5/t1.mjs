import {launch,journey,OUT} from './ui5.mjs';
const b=await launch();
const r=await journey(b,'en',['I want to start a bakery','Pune','thirty five lakh','General']);
console.log(r.ok,r.k,r.trace);const t=await r.page.innerText('body');console.log(t.slice(0,900));
await r.page.screenshot({path:OUT+'t1.png'});await b.close();
