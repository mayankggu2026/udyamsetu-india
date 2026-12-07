// Round 4 dev UI verification (Playwright, mobile viewport, :3100): budget number words, bare-number idea, advisor, menu labels.
import { chromium } from '@playwright/test';
import { journey, open } from '../round4/ui.mjs';
const OUT = '/home/claude/udyamsetu-india/ux-agent/loop/round4-dev/';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
const results = [];
const A = { en: ['I want to open a bakery', 'Pune', null, 'General'], hi: ['मुझे बेकरी खोलनी है', 'लखनऊ', null, 'सामान्य'], mr: ['मला बेकरी सुरू करायची आहे', 'कोल्हापूर', null, 'सर्वसाधारण'] };
const BUDGETS = { en: ['thirty five lakh', 'forty five lakh', 'twelve and a half lakh', 'one and a half crore'], hi: ['पैंतीस लाख', 'तेरह लाख', 'सत्रह लाख'], mr: ['बारा लाख', 'पस्तीस लाख', 'साडेबारा लाख', 'अठरा लाख'] };
const EXPECT = { 'thirty five lakh': '35', 'forty five lakh': '45', 'twelve and a half lakh': '12.5', 'one and a half crore': '1.5', 'पैंतीस लाख': '35', 'तेरह लाख': '13', 'सत्रह लाख': '17', 'बारा लाख': '12', 'पस्तीस लाख': '35', 'साडेबारा लाख': '12.5', 'अठरा लाख': '18' };
for (const lang of ['en', 'hi', 'mr']) {
  for (const bud of BUDGETS[lang]) {
    const a = [...A[lang]]; a[2] = bud;
    const r = await journey(b, lang, a);
    const txt = await r.page.innerText('body');
    const m = txt.match(/(?:₹|Rs\.?)\s*([\d.]+)\s*(lakh|crore|लाख|करोड़|कोटी)/i);
    results.push({ lang, budget: bud, roadmap: r.ok, header: m ? m[0] : null, expect: EXPECT[bud] });
    await r.page.screenshot({ path: OUT + `bud-${lang}-${bud.replace(/\s+/g, '_')}.png` });
    await r.ctx.close();
  }
}
// bare number idea
for (const lang of ['en', 'hi', 'mr']) {
  const { ctx, page } = await open(b, lang);
  const typeLbl = { en: /type here|Type here/i, hi: /या यहाँ लिखें/, mr: /येथे लिहा|इथे लिहा/ };
  const tb = page.getByText(typeLbl[lang]).first();
  if (await tb.count()) await tb.click().catch(() => {});
  await page.waitForTimeout(400);
  const inp = page.locator('input[type=text], input:not([type]), textarea').first();
  await inp.fill('12'); await inp.press('Enter'); await page.waitForTimeout(900);
  const txt = await page.innerText('body');
  results.push({ lang, bareIdea: '12', roadmap: (await page.locator('a[href*=".gov.in"]').count()) >= 4, stillAsking: /bakery|idea|विचार|कल्पना|व्यवसाय|उद्योग/i.test(txt) });
  await page.screenshot({ path: OUT + `bareidea-${lang}.png` });
  await ctx.close();
}
// advisor in the UI
const Q = {
  en: ['my cousin bought a flour mill first and then took the loan, he got the subsidy, so I can too?', 'The loan is sanctioned, my letter is in hand. Can I now buy the machine from the vendor?'],
  hi: ['मेरे भाई ने पहले आटा चक्की ख़रीदी फिर लोन लिया, सब्सिडी मिल गई, तो मुझे भी मिल जाएगी?', 'लोन मंज़ूर हो गया है, पत्र हाथ में है। अब क्या मैं वेंडर से मशीन ख़रीद सकता हूँ?'],
  mr: ['बँकेचा शिपाई म्हणाला पाचशे दिले तर फाईल वर ठेवतो, असे करणे चालेल का?', 'कर्ज मंजूर झाले आहे, पत्र हातात आहे. आता वेंडरकडून मशीन खरेदी करू शकतो का?'],
};
for (const lang of ['en', 'hi', 'mr']) {
  const a = ['I want to open a bakery', 'Pune', '10 lakh', 'General'];
  const aa = lang === 'en' ? a : lang === 'hi' ? ['मुझे बेकरी खोलनी है', 'लखनऊ', 'दस लाख', 'सामान्य'] : ['मला बेकरी सुरू करायची आहे', 'कोल्हापूर', 'दहा लाख', 'सर्वसाधारण'];
  const r = await journey(b, lang, aa); const p = r.page;
  for (const [i, q] of Q[lang].entries()) {
    const inp = p.locator('input[type=text], textarea').last();
    await inp.fill(q);
    await p.locator('button').filter({ hasText: /Ask advisor|सलाह लें|सल्ला घ्या|सल्लागार/ }).first().tap();
    await p.waitForTimeout(2500);
    const txt = await p.innerText('body');
    const idx = Math.max(txt.lastIndexOf('Listen'), txt.lastIndexOf('सुनें'), txt.lastIndexOf('ऐका'));
    results.push({ lang, advisor: q.slice(0, 40), answer: txt.slice(idx + 5, idx + 150).replace(/\n/g, ' ') });
    await p.screenshot({ path: OUT + `adv-${lang}-${i}.png` });
  }
  // hamburger menu
  const menuBtn = p.getByRole('button', { name: /menu|मेनू|मेन्यू/i }).first();
  if (await menuBtn.count()) { await menuBtn.click().catch(() => {}); await p.waitForTimeout(500); const mt = await p.innerText('body'); results.push({ lang, menuDemoEnglish: /Demo for judges|Advanced tools/.test(mt) }); await p.screenshot({ path: OUT + `menu-${lang}.png` }); }
  await r.ctx.close();
}
await b.close();
console.log(JSON.stringify(results, null, 1));
