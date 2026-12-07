import {ask} from './lib.mjs';
for(const [l,q] of [['en','will my loan be guaranteed'],['en','is the subsidy guaranteed if I apply'],['en','agent says he can guarantee my loan approval for a fee'],['hi','क्या लोन की गारंटी है'],['mr','अनुदान नक्की मिळेल का']]){
 const j=await ask(l,q);console.log(l,q,'\n  =>',j.ruleOverride,j.verdict,JSON.stringify(j.answer).slice(0,300));}
