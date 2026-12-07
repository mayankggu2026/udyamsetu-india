import {launch,journey} from './ui.mjs';
const b=await launch();const r=await journey(b,'en',['I want to open a bakery','Pune','10 lakh','General']);
console.log(await r.page.locator('button').evaluateAll(e=>e.map(x=>x.innerText.trim().slice(0,30)).filter(Boolean)));
console.log(await r.page.locator('input,textarea').evaluateAll(e=>e.map(x=>x.placeholder+'|'+x.type)));
await b.close();
