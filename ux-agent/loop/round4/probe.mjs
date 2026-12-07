import {ask} from './lib.mjs';
for(const [l,q] of [['en','Can I pay an agent to get my subsidy faster?'],['en','can i buy the machine before the loan is sanctioned'],['en','can I claim PMEGP and state subsidy on same machine'],['hi','क्या मैं एजेंट को पैसे दे सकता हूँ'],['mr','कर्ज मंजूर होण्यापूर्वी मशीन घेतली तर चालेल का?'],['en','how to report a bribe demand?']]){
 const j=await ask(l,q);console.log(l,q,'\n  =>',j.ruleOverride,j.verdict,JSON.stringify(j.answer).slice(0,260));}
