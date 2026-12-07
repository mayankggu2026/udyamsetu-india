import {launch,journey} from './lib.mjs';
const b=await launch();
const r=await journey(b,'hi',['दवाई की दुकान','फरीदाबाद','पांच लाख','महिला'],'t2-hi.png');
console.log(r.ok);r.trace.forEach((t,i)=>console.log('--- trace',i,'\n',t));console.log('=== BODY\n',r.body);
await b.close();
