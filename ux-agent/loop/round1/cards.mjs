import {launch,journey} from './lib.mjs';
const b=await launch();
const cases=[
['hi',['mujhe dawaai ki dukan kholni hai','Faridabad','5 L','SC']],
['hi',['किराना','लखनऊ','50000','General']],
['hi',['भाई मेरे पास थोड़ी ज़मीन है गाँव में और मेरी बीवी सिलाई जानती है तो सोच रहा हूँ','मथुरा','50000','nahi pata']],
['mr',['malaa shivankaam suru karayche aahe','Satara','डेढ़ करोड़','SC']],
['mr',['सिलाई','कोल्हापूर','दहा लाख','महिला']],
['en',['tailoring','Lucknow','1.5 crore','SHG']],
['en',['tailoring','Lucknow','50000','general']],
['hi',['पशु आहार की फैक्ट्री','जयपुर','20 लाख','general']],
];
for(const [l,v] of cases){
  const r=await journey(b,l,v,null);
  const h=r.body.split('\n');
  const s=h.findIndex(x=>/^(1|१)\. /.test(x)), e=h.findIndex(x=>/^(5|५)\. /.test(x));
  console.log('#####',l,JSON.stringify(v),r.ok);
  console.log(h.slice(s-3,e).filter(x=>x.trim()).join('\n').slice(0,2600));
  await r.ctx.close();
}
await b.close();
