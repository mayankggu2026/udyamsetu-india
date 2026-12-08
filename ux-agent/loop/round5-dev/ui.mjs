// Round 5 dev UI verification (Playwright, 390x800 touch, :3100): the Critical questions in the Ask-advisor box, budgets, owner, bare ideas, chips.
import { chromium } from '@playwright/test';
import { journey, open } from '../round4/ui.mjs';
const OUT = '/home/claude/udyamsetu-india/ux-agent/loop/round5-dev/';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
const results = [];
const BASE = { en: ['I want to open a flour mill', 'Kolhapur', '25 lakh', 'Woman'], hi: ['मुझे आटा चक्की खोलनी है', 'लखनऊ', 'पच्चीस लाख', 'महिला'], mr: ['मला पिठाची गिरणी सुरू करायची आहे', 'कोल्हापूर', 'पंचवीस लाख', 'महिला'] };
const BUDGETS = {
  en: [['four lakh eighty seven thousand', '4.87'], ['seven lakh seventy five thousand', '7.75'], ['half a crore', '50']],
  hi: [['चार लाख सत्तासी हज़ार', '4.87'], ['सात लाख पंचाहत्तर हजार', '7.75'], ['सत्तासी लाख', '87']],
  mr: [['चार लाख एकावन्न हजार', '4.51'], ['सात लाख पंचाहत्तर हजार', '7.75'], ['पंचानवे लाख', '95']],
};
for (const lang of ['en', 'hi', 'mr']) {
  for (const [bud, want] of BUDGETS[lang]) {
    const a = [...BASE[lang]]; a[2] = bud;
    const r = await journey(b, lang, a);
    const txt = await r.page.innerText('body');
    const m = txt.match(/(?:₹|Rs\.?)\s*([\d.,]+)\s*(lakh|crore|लाख|करोड़|कोटी)/i);
    results.push({ lang, budget: bud, roadmap: r.ok, header: m ? m[0] : null, expect: want });
    await r.page.screenshot({ path: OUT + `r5bud-${lang}-${want.replace('.', '_')}.png` });
    await r.ctx.close();
  }
}
const Q = {
  en: ['I paid the dealer an advance of 50 thousand for the press machine before the sanction, can the subsidy still help?', 'can I claim CLCSS and the state capital subsidy both on the same press machine', 'what would be the monthly installment on a 6 lakh loan for 4 years', 'do I need to pledge property for a 5 lakh loan'],
  hi: ['प्रेस मशीन का पचास हज़ार एडवांस मंज़ूरी से पहले दे दिया, क्या सब्सिडी फिर भी मिलेगी', 'एक ही प्रेस मशीन पर CLCSS और राज्य की पूंजी सब्सिडी दोनों मिल सकती हैं क्या', 'छह लाख के लोन पर चार साल की मासिक किस्त कितनी बनेगी', 'पाँच लाख के लोन के लिए क्या कोई प्रॉपर्टी गिरवी रखनी होगी'],
  mr: ['मंजुरीपूर्वी प्रेस मशीनसाठी अॅडव्हान्स दिला आहे, तरीही अनुदान मिळेल का', 'एकाच प्रेस मशीनवर CLCSS आणि राज्याचे भांडवली अनुदान दोन्ही मिळू शकते का', 'सहा लाखाच्या कर्जावर चार वर्षांचा मासिक हप्ता किती येईल', 'पाच लाखाच्या कर्जासाठी मालमत्ता गहाण ठेवावी लागेल का'],
};
for (const lang of ['en', 'hi', 'mr']) {
  const r = await journey(b, lang, BASE[lang]); const p = r.page;
  for (const [i, q] of Q[lang].entries()) {
    const inp = p.locator('input[type=text], textarea').last();
    await inp.fill(q);
    await p.locator('button').filter({ hasText: /Ask advisor|सलाह लें|सल्ला घ्या|सल्लागार/ }).first().tap();
    await p.waitForTimeout(2200);
    const txt = await p.innerText('body');
    const idx = Math.max(txt.lastIndexOf('Listen'), txt.lastIndexOf('सुनें'), txt.lastIndexOf('ऐका'));
    results.push({ lang, advisor: q.slice(0, 45), answer: txt.slice(idx + 5, idx + 170).replace(/\n/g, ' ') });
    await p.screenshot({ path: OUT + `r5adv-${lang}-${i}.png` });
  }
  await r.ctx.close();
}
// non-ideas, owner chips
for (const lang of ['en', 'hi', 'mr']) {
  for (const idea of ['ok', '100 rupees']) {
    const { ctx, page } = await open(b, lang);
    const typeLbl = { en: /type here|Type here/i, hi: /या यहाँ लिखें/, mr: /येथे लिहा|इथे लिहा/ };
    const tb = page.getByText(typeLbl[lang]).first();
    if (await tb.count()) await tb.click().catch(() => {});
    await page.waitForTimeout(400);
    const inp = page.locator('input[type=text], input:not([type]), textarea').first();
    await inp.fill(idea); await inp.press('Enter'); await page.waitForTimeout(900);
    const txt = await page.innerText('body');
    results.push({ lang, nonIdea: idea, stillOnStep1: !/Step 2 of|चरण 2|पायरी 2/.test(txt) });
    await page.screenshot({ path: OUT + `r5nonidea-${lang}-${idea.replace(/\W+/g, '')}.png` });
    await ctx.close();
  }
}
for (const lang of ['en', 'hi', 'mr']) {
  const a = [BASE[lang][0], BASE[lang][1], BASE[lang][2], 'zzz'];
  const r = await journey(b, lang, a);
  const txt = await r.page.innerText('body');
  results.push({ lang, ownerChips: txt.split('\n').filter((l) => /OBC|ओबीसी|SC|अनुसूचित|FPO|LLP|एलएलपी/.test(l)).slice(0, 8), enHeaderHindi: lang === 'en' ? /उद्यमसेतु/.test(txt) : null, bolo: /Bolo apna/.test(txt) });
  await r.page.screenshot({ path: OUT + `r5owner-${lang}.png` });
  await r.ctx.close();
}
await b.close();
console.log(JSON.stringify(results, null, 1));
