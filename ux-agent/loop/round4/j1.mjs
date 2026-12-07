import {launch,journey,OUT} from './ui.mjs';
const b=await launch();
const r=await journey(b,'hi',['मुझे सिलाई का काम शुरू करना है','लखनऊ','दस लाख','महिला']);
console.log(r.ok,r.k,r.errs);console.log(r.steps);
await r.page.screenshot({path:OUT+'x-road-hi.png',fullPage:false});
console.log((await r.page.innerText('body')).slice(0,2500));
await b.close();
