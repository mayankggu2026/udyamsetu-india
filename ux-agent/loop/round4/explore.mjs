import {launch,open,OUT} from './ui.mjs';
const b=await launch();const {page}=await open(b,'hi');
await page.screenshot({path:OUT+'x-home-hi.png'});
console.log((await page.innerText('body')).slice(0,800));
const btns=await page.locator('button').evaluateAll(e=>e.map(x=>x.innerText.trim().slice(0,40)+'|'+Math.round(x.getBoundingClientRect().width)+'x'+Math.round(x.getBoundingClientRect().height)));
console.log(btns);
await b.close();
