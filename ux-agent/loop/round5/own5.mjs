import {launch,open,say,OUT} from './ui5.mjs';
const b=await launch();
for(const l of ['en','hi','mr']){const {page,ctx}=await open(b,l);
 await page.getByText({en:/type here/i,hi:/या यहाँ लिखें/,mr:/इथे लिहा/}[l]).first().click().catch(()=>{});
 await say(page,{en:'stationery shop',hi:'स्टेशनरी की दुकान',mr:'स्टेशनरीचे दुकान'}[l]);await say(page,{en:'Nagpur',hi:'नागपुर',mr:'नागपूर'}[l]);await say(page,{en:'ten lakh',hi:'दस लाख',mr:'दहा लाख'}[l]);
 console.log(l,(await page.locator('button').allInnerTexts()).map(s=>s.trim().replace(/\n/g,' ')).filter(Boolean).join(' | '));
 await page.screenshot({path:OUT+`owner-${l}.png`});await ctx.close();}
await b.close();
