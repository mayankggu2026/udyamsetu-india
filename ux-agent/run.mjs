// UX agent: opens the live app like a first-time phone user, runs the whole journey
// once per language (a loop over all 11), and writes an honest report.
//
//   node ux-agent/run.mjs                       # tests http://localhost:3100
//   BASE_URL=https://udyamsetu-india.onrender.com node ux-agent/run.mjs
//   LANGS=hi,ta node ux-agent/run.mjs           # only some languages
//
// It does not use an API key. It measures what a person would feel (time, errors, English
// text left on a local-language screen, tiny buttons, overflow) and saves screenshots so a
// reviewer (human or Claude) can look at every screen.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const OUT = process.env.OUT_DIR || 'ux-agent/report';
const CHROME = process.env.E2E_CHROME_PATH || undefined;

// label = text on the language button; sample = what a real user from that region might say.
const LANGS = [
  { code: 'en', label: '(English)'.replace('(', '').replace(')', ''), exact: 'English', city: 'Lucknow', state: 'Uttar Pradesh', idea: 'I want to start a tailoring shop', budget: '10 lakh', owner: 'Women' },
  { code: 'hi', label: '(Hindi)', city: 'लखनऊ', state: 'Uttar Pradesh', idea: 'मुझे सिलाई का काम शुरू करना है', budget: 'दस लाख', owner: 'महिला' },
  { code: 'mr', label: '(Marathi)', city: 'कोल्हापूर', state: 'Maharashtra', idea: 'मला शिवणकाम सुरू करायचे आहे', budget: 'दहा लाख', owner: 'महिला' },
  { code: 'bn', label: '(Bengali)', city: 'কলকাতা', state: 'West Bengal', idea: 'আমি দর্জির দোকান শুরু করতে চাই', budget: '১০ লাখ', owner: 'মহিলা' },
  { code: 'te', label: '(Telugu)', city: 'హైదరాబాద్', state: 'Telangana', idea: 'నేను టైలరింగ్ వ్యాపారం ప్రారంభించాలి', budget: '10 లక్షలు', owner: 'మహిళ' },
  { code: 'ta', label: '(Tamil)', city: 'சென்னை', state: 'Tamil Nadu', idea: 'நான் தையல் தொழில் தொடங்க வேண்டும்', budget: '10 லட்சம்', owner: 'பெண்' },
  { code: 'gu', label: '(Gujarati)', city: 'અમદાવાદ', state: 'Gujarat', idea: 'મારે સિલાઈનું કામ શરૂ કરવું છે', budget: '10 લાખ', owner: 'મહિલા' },
  { code: 'kn', label: '(Kannada)', city: 'ಬೆಂಗಳೂರು', state: 'Karnataka', idea: 'ನಾನು ಹೊಲಿಗೆ ವ್ಯಾಪಾರ ಆರಂಭಿಸಬೇಕು', budget: '10 ಲಕ್ಷ', owner: 'ಮಹಿಳೆ' },
  { code: 'ml', label: '(Malayalam)', city: 'കൊച്ചി', state: 'Kerala', idea: 'എനിക്ക് തയ്യൽ ബിസിനസ് തുടങ്ങണം', budget: '10 ലക്ഷം', owner: 'സ്ത്രീ' },
  { code: 'pa', label: '(Punjabi)', city: 'ਲੁਧਿਆਣਾ', state: 'Punjab', idea: 'ਮੈਂ ਸਿਲਾਈ ਦਾ ਕੰਮ ਸ਼ੁਰੂ ਕਰਨਾ ਹੈ', budget: '10 ਲੱਖ', owner: 'ਔਰਤ' },
  { code: 'or', label: '(Odia)', city: 'ଭୁବନେଶ୍ୱର', state: 'Odisha', idea: 'ମୁଁ ସିଲେଇ ବ୍ୟବସାୟ ଆରମ୍ଭ କରିବାକୁ ଚାହେଁ', budget: '10 ଲକ୍ଷ', owner: 'ମହିଳା' },
];
const only = (process.env.LANGS || '').split(',').filter(Boolean);
const run = only.length ? LANGS.filter((l) => only.includes(l.code)) : LANGS;

// Words that are fine to stay in English (official names, units, acronyms).
const OK_LATIN = new Set(('udyamsetu udyam gst pmegp dscr emi dic cgtmse gov in msme dpr ai pan aadhaar sources ' +
  'rs lakh crore pdf url cgtmse nic kvic kviconline udyamregistration niveshmitra mudra jsmes sidbi psb ' +
  'dpi ok uk sgst igst tds roi').split(' '));

const findings = [];
const results = [];

for (const L of run) {
  const dir = path.join(OUT, L.code);
  fs.mkdirSync(dir, { recursive: true });
  const r = { code: L.code, steps: [], problems: [], good: [] };
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  // Firebase is not reachable from every network; that is not a user-facing bug.
  page.on('console', (m) => { if (m.type() === 'error' && !/firestore|firebase|ERR_|CORS/i.test(m.text())) errors.push(m.text().slice(0, 200)); });

  const t0 = Date.now();
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.getByText('Bolo apna', { exact: false }).or(page.locator('input[placeholder]')).first().waitFor({ timeout: 60000 });
    r.firstScreenSec = +((Date.now() - t0) / 1000).toFixed(1);
    await page.screenshot({ path: path.join(dir, '1-home-en.png') });

    // Switch language
    const btn = L.exact ? page.getByRole('button', { name: L.exact, exact: true }).last() : page.getByText(L.label, { exact: false }).first();
    await btn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(dir, '2-home-local.png') });
    r.homeText = (await page.innerText('body')).split('\n').filter(Boolean);

    // Answer the 4 questions by typing (the agent has no microphone).
    const answers = [L.idea, L.city, L.budget, L.owner];
    let reachedRoadmap = false;
    // The "type instead" link is the button right after "Demo for judges" (its text is local).
    const opener = page.getByRole('button', { name: /Demo for judges/ }).first().locator('xpath=following::button[1]');
    if (await opener.count()) await opener.click().catch(() => {});
    await page.waitForTimeout(500);
    for (let i = 0; i < 6 && !reachedRoadmap; i++) {
      const gov = await page.locator('a[href*=".gov.in"]').count();
      if (gov >= 5) { reachedRoadmap = true; break; }
      const input = page.locator('input[type=text], input:not([type]), textarea').first();
      if (await input.count() && await input.isVisible()) {
        const a = answers[Math.min(i, 3)];
        await input.fill(a);
        await input.press('Enter');
        r.steps.push(`typed "${a}"`);
      } else {
        // owner question may be buttons: tap the one that matches, else the first
        const match = page.getByRole('button', { name: L.owner }).first();
        if (await match.count()) { await match.click(); r.steps.push(`tapped "${L.owner}"`); }
        else r.problems.push({ sev: 'high', text: `Step ${i + 1}: no input and no button matching the owner answer` });
      }
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(dir, `3-step${i + 1}.png`) });
    }
    await page.waitForTimeout(1500);
    reachedRoadmap = (await page.locator('a[href*=".gov.in"]').count()) >= 5;
    r.reachedRoadmap = reachedRoadmap;
    r.journeySec = +((Date.now() - t0) / 1000).toFixed(1);
    await page.screenshot({ path: path.join(dir, '4-roadmap.png'), fullPage: true });

    if (!reachedRoadmap) r.problems.push({ sev: 'high', text: 'Did not reach the 5-card roadmap with the answers a local user would give.' });
    const body = await page.innerText('body');
    r.body = body.split('\n').map((s) => s.trim()).filter(Boolean);

    // 1) Did it understand the place?
    if (reachedRoadmap) {
      if (body.includes(L.state)) r.good.push(`Understood the city and showed ${L.state}.`);
      else r.problems.push({ sev: 'high', text: `City "${L.city}" did not resolve to ${L.state} on screen.` });
    }

    // 2) English left on a local-language screen
    if (L.code !== 'en') {
      const leaks = [];
      for (const line of r.body) {
        const words = line.match(/[A-Za-z][A-Za-z'’\-]+/g) || [];
        const bad = words.filter((w) => !OK_LATIN.has(w.toLowerCase()) && w.length > 2);
        const nonLatin = (line.match(/[^\u0000-ɏ\s\d₹.,:;()\-–—/&%+×·→"'!?|]/g) || []).length;
        if (bad.length >= 2 || (bad.length >= 1 && nonLatin === 0 && words.length >= 2)) leaks.push(line);
      }
      r.englishLeaks = [...new Set(leaks)].slice(0, 25);
      r.englishLeakCount = new Set(leaks).size;
      const total = r.body.length || 1;
      const pct = Math.round((100 * r.englishLeakCount) / total);
      if (pct >= 25) r.problems.push({ sev: 'medium', text: `${pct}% of text lines (${r.englishLeakCount}/${total}) are still English.` });
      else r.good.push(`Only ${pct}% of text lines are English.`);
    }

    // 3) Layout and tap targets
    const layout = await page.evaluate(() => {
      const over = document.documentElement.scrollWidth > window.innerWidth + 2;
      const small = [...document.querySelectorAll('button,a,[role=button]')].filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && (b.height < 36 || b.width < 36) && (e.innerText || e.getAttribute('aria-label') || '').trim();
      }).map((e) => (e.innerText || e.getAttribute('aria-label')).trim().slice(0, 30));
      const unnamed = [...document.querySelectorAll('button')].filter((e) => !(e.innerText || '').trim() && !e.getAttribute('aria-label') && !e.getAttribute('title')).length;
      const voices = window.speechSynthesis ? speechSynthesis.getVoices().length : -1;
      return { over, small: [...new Set(small)].slice(0, 12), unnamed, voices, lang: document.documentElement.lang };
    });
    r.layout = layout;
    if (layout.over) r.problems.push({ sev: 'high', text: 'Page scrolls sideways on a 360px phone.' });
    else r.good.push('No sideways scrolling on a small phone.');
    if (layout.small.length) r.problems.push({ sev: 'low', text: `Small tap targets (<36px): ${layout.small.join(', ')}` });
    if (layout.unnamed) r.problems.push({ sev: 'medium', text: `${layout.unnamed} buttons have no name for screen readers.` });
    if (layout.lang !== L.code && L.code !== 'en') r.problems.push({ sev: 'low', text: `Page language tag is "${layout.lang}", not "${L.code}" (affects screen readers and Google).` });

    // 4) Typed placeholder in the right language?
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    if (L.exact) await page.getByRole('button', { name: L.exact, exact: true }).last().click();
    else await page.getByText(L.label, { exact: false }).first().click();
    await page.waitForTimeout(500);
    const opener2 = page.getByRole('button', { name: /Demo for judges/ }).first().locator('xpath=following::button[1]');
    if (await opener2.count()) await opener2.click().catch(() => {});
    await page.waitForTimeout(400);
    const ph = await page.locator('input[placeholder]').first().getAttribute('placeholder', { timeout: 3000 }).catch(() => '');
    r.placeholder = ph;
    if (L.code !== 'en' && ph && /^[\x00-\x7F]+$/.test(ph)) r.problems.push({ sev: 'medium', text: `The typing box hint is English ("${ph}").` });
  } catch (e) {
    r.problems.push({ sev: 'high', text: 'Agent could not finish: ' + String(e).slice(0, 160) });
  }
  if (errors.length) r.problems.push({ sev: 'high', text: `Page errors: ${[...new Set(errors)].slice(0, 3).join(' | ')}` });
  else r.good.push('No page errors.');
  await browser.close();
  results.push(r);
  console.log(`[${L.code}] done · roadmap=${r.reachedRoadmap} · problems=${r.problems.length}`);
}

// ---- report ----
const sevOrder = { high: 0, medium: 1, low: 2 };
let md = `# UdyamSetu UX agent report\n\nApp: ${BASE}\nRun: ${new Date().toISOString()}\nPhone: 360x740, typed answers (no microphone)\n\n| Language | Reached roadmap | First screen (s) | Whole journey (s) | High | Medium | Low |\n|---|---|---|---|---|---|---|\n`;
for (const r of results) {
  const c = (s) => r.problems.filter((p) => p.sev === s).length;
  md += `| ${r.code} | ${r.reachedRoadmap ? 'yes' : 'NO'} | ${r.firstScreenSec ?? '-'} | ${r.journeySec ?? '-'} | ${c('high')} | ${c('medium')} | ${c('low')} |\n`;
}
for (const r of results) {
  md += `\n## ${r.code}\n`;
  md += r.good.map((g) => `- OK: ${g}`).join('\n') + '\n';
  md += r.problems.sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev]).map((p) => `- ${p.sev.toUpperCase()}: ${p.text}`).join('\n') + '\n';
  if (r.englishLeaks?.length) md += `\nEnglish lines still shown:\n${r.englishLeaks.slice(0, 12).map((l) => `  - ${l.slice(0, 110)}`).join('\n')}\n`;
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'report.md'), md);
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(results, null, 1));
console.log(`Report: ${OUT}/report.md`);
