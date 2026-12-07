// Round-3 UI verification against :3100: header tap targets, business kinds in 3 languages, no-figure for unknown, demo stages 5-7.
import { launch, journey, open } from '../round3/lib.mjs';
import fs from 'node:fs';
const OUT = new URL('./', import.meta.url).pathname;
const b = await launch();
const res = { header: {}, kinds: [], unknown: [], demo: [] };

// 1. header tap targets and aria, all three languages
for (const lang of ['en', 'hi', 'mr']) {
  const { ctx, page } = await open(b, lang);
  const boxes = await page.evaluate(() => [...document.querySelectorAll('header button')].map((el) => { const r = el.getBoundingClientRect(); return { label: el.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height) }; }));
  res.header[lang] = boxes;
  await ctx.close();
}

// 2. kinds: same idea, same card in en / hi / mr
const IDEAS = [
  ['cyber cafe', 'साइबर कैफे', 'सायबर कॅफे'],
  ['medical store', 'दवाई की दुकान', 'औषधाचे दुकान'],
  ['auto garage', 'ऑटो गैरेज', 'ऑटो गॅरेज'],
  ['driving school', 'ड्राइविंग स्कूल', 'ड्रायव्हिंग स्कूल'],
  ['catering', 'कैटरिंग', 'कॅटरिंग'],
];
const OWN = { en: 'General', hi: 'सामान्य', mr: 'सर्वसाधारण' };
const BUD = { en: '8 lakh', hi: 'आठ लाख', mr: 'आठ लाख' };
for (const row of IDEAS) {
  for (const [i, lang] of ['en', 'hi', 'mr'].entries()) {
    const r = await journey(b, lang, [row[i], lang === 'mr' ? 'Pune' : 'Faridabad', BUD[lang], OWN[lang]]);
    const t = await r.page.innerText('body');
    const head = t.split('\n').find((l) => /·/.test(l) && /(lakh|लाख)/.test(l)) || '';
    res.kinds.push({ idea: row[i], lang, road: r.ok, head: head.slice(0, 110), fssai: /FSSAI/i.test(t), rto: /RTO/.test(t), cyber: /Cyber Cafe|साइबर कैफे|सायबर कॅफे/.test(t) });
    await r.ctx.close();
  }
}

// 3. unrecognised business: no rupee figure on the subsidy card
for (const [lang, idea] of [['en', 'quantum widgets'], ['hi', 'क्वांटम विजेट'], ['mr', 'क्वांटम विजेट']]) {
  const r = await journey(b, lang, [idea, lang === 'mr' ? 'Pune' : 'Faridabad', BUD[lang], OWN[lang]]);
  const t = await r.page.innerText('body');
  const i = t.search(/Check with DIC|DIC से पूछें|DIC कडे विचारा/);
  res.unknown.push({ lang, road: r.ok, snippet: t.slice(Math.max(0, i), i + 160).replace(/\n/g, ' ') });
  await r.ctx.close();
}

// 4. Marathi judge demo: stages 5, 6, 7 must show the question; the answer must be visible by stage 7
{
  const { ctx, page } = await open(b, 'mr');
  const btn = page.getByRole('button', { name: /परीक्षक|Judge|डेमो/i }).first();
  await page.evaluate(() => window.scrollTo(0, 0));
  if (await btn.count()) { await btn.click(); } else { await page.getByRole('button', { name: /menu|मेनू/i }).first().click(); await page.getByText(/परीक्षक|Judge/i).first().click(); }
  for (const [sec, tag] of [[36, 'stage5'], [8, 'stage6'], [9, 'stage7a'], [6, 'stage7b']]) {
    await page.waitForTimeout(sec * 1000);
    const q = await page.locator('input[type=text], textarea').last().inputValue().catch(() => '');
    const hasNo = /(^|\n)\s*(नाही|नको)[.।]/.test(await page.innerText('body'));
    const vis = await page.evaluate(() => { const h = [...document.querySelectorAll('h3')].find((x) => /सल्ला|प्रश्न|Ask/i.test(x.textContent || '')); if (!h) return null; const r = h.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    res.demo.push({ tag, questionFilled: q.length > 0, answerNoShown: hasNo, advisorHeadingInViewport: vis });
    await page.screenshot({ path: OUT + `demo-${tag}.png` });
  }
  await ctx.close();
}
fs.writeFileSync(OUT + 'verify-ui.json', JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
await b.close();
