// Business-type check: does the licence card name the licences that THIS business needs?
// Runs each business in Hindi, Marathi and English like a real user (typed answers).
//   BASE_URL=http://localhost:3100 node ux-agent/business.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const OUT = process.env.OUT_DIR || 'ux-agent/report-business';
const CHROME = process.env.E2E_CHROME_PATH || undefined;

const LANG = {
  en: { exact: 'English', city: 'Lucknow', budget: '10 lakh', owner: 'Women' },
  hi: { label: '(Hindi)', city: 'लखनऊ', budget: 'दस लाख', owner: 'महिला' },
  mr: { label: '(Marathi)', city: 'कोल्हापूर', budget: 'दहा लाख', owner: 'महिला' },
};

// want: every phrase must appear on the roadmap. never: none may appear (wrong-business licence).
const CASES = [
  { id: 'pharma-unsure', idea: { en: 'I want to start a pharma business', hi: 'मैं फार्मा बिज़नेस शुरू करना चाहता हूँ', mr: 'मला फार्मा व्यवसाय सुरू करायचा आहे' },
    want: { en: ['Schedule M', '20B'], hi: ['शेड्यूल M', '20B'], mr: ['शेड्यूल M', '20B'] }, never: ['FSSAI food'] },
  { id: 'medical-store', idea: { en: 'I want to open a medical store', hi: 'मुझे मेडिकल स्टोर खोलना है', mr: 'मला मेडिकल स्टोअर सुरू करायचे आहे' },
    want: { en: ['Registered Pharmacist', 'Drug Licence'], hi: ['रजिस्टर्ड फार्मासिस्ट', 'ड्रग लाइसेंस'], mr: ['नोंदणीकृत फार्मासिस्ट', 'ड्रग लायसन्स'] }, never: ['Schedule M', 'FoSCoS'] },
  { id: 'pharma-wholesale', idea: { en: 'pharma wholesale distribution business', hi: 'मुझे दवाइयों का थोक व्यापार करना है', mr: 'मला औषधांचा घाऊक व्यवसाय करायचा आहे' },
    want: { en: ['20B & 21B'], hi: ['20B व 21B'], mr: ['20B व 21B'] }, never: ['Schedule M'] },
  { id: 'pharma-manufacturing', idea: { en: 'I want to manufacture tablets and syrups', hi: 'मुझे दवा बनाने की फैक्ट्री लगानी है', mr: 'मला औषध उत्पादन कारखाना सुरू करायचा आहे' },
    want: { en: ['Manufacturing Licence', 'Schedule M'], hi: ['मैन्युफैक्चरिंग लाइसेंस', 'शेड्यूल M'], mr: ['मॅन्युफॅक्चरिंग लायसन्स', 'शेड्यूल M'] }, never: ['20B'] },
  { id: 'tailoring', idea: { en: 'I want to start a tailoring shop', hi: 'मुझे सिलाई का काम शुरू करना है', mr: 'मला शिवणकाम सुरू करायचे आहे' },
    want: { en: ['Shop Act'], hi: ['शॉप एक्ट'], mr: ['शॉप ॲक्ट'] }, never: ['Drug Licence', 'ड्रग', 'FSSAI'] },
  { id: 'restaurant', idea: { en: 'I want to open a restaurant', hi: 'मुझे रेस्टोरेंट खोलना है', mr: 'मला रेस्टॉरंट सुरू करायचे आहे' },
    want: { en: ['FSSAI'], hi: ['FSSAI'], mr: ['FSSAI'] }, never: ['Drug Licence', 'ड्रग'] },
  { id: 'poultry', idea: { en: 'I want to start a poultry farm', hi: 'मुझे मुर्गी पालन शुरू करना है', mr: 'मला कुक्कुटपालन सुरू करायचे आहे' },
    want: { en: ['animal husbandry'], hi: ['पशुपालन'], mr: ['पशुसंवर्धन'] }, never: ['FSSAI food', 'Drug Licence'] },
  { id: 'cattle-feed', idea: { en: 'cattle feed unit', hi: 'पशु आहार यूनिट', mr: 'पशुखाद्य युनिट' },
    want: { en: ['feed'], hi: ['पशु'], mr: ['पशु'] }, never: ['Drug Licence'] },
  { id: 'cloud-kitchen', idea: { en: 'I want to start a cloud kitchen', hi: 'मुझे क्लाउड किचन शुरू करना है', mr: 'मला क्लाउड किचन सुरू करायचे आहे' },
    want: { en: ['FSSAI'], hi: ['FSSAI'], mr: ['FSSAI'] }, never: ['Drug Licence', 'could not tell'] },
  { id: 'homestay', idea: { en: 'homestay in my village', hi: 'मेरा होमस्टे है गाँव में', mr: 'माझे होमस्टे आहे' },
    want: { en: ['tourism'], hi: ['पर्यटन'], mr: ['पर्यटन'] }, never: ['Drug Licence', 'could not tell'] },
  { id: 'gym', idea: { en: 'I want to open a gym', hi: 'मुझे जिम खोलना है', mr: 'मला जिम सुरू करायची आहे' },
    want: { en: ['Shop Act'], hi: ['शॉप एक्ट'], mr: ['शॉप'] }, never: ['Drug Licence', 'could not tell'] },
  { id: 'mobile-repair', idea: { en: 'mobile repair shop', hi: 'मोबाइल रिपेयर की दुकान', mr: 'मोबाईल दुरुस्तीचे दुकान' },
    want: { en: ['Shop Act'], hi: ['शॉप एक्ट'], mr: ['शॉप'] }, never: ['Drug Licence', 'could not tell'] },
  { id: 'jewellery', idea: { en: 'jewellery shop', hi: 'गहने की दुकान', mr: 'सोनार दुकान' },
    want: { en: ['BIS'], hi: ['BIS'], mr: ['BIS'] }, never: ['Drug Licence', 'could not tell'] },
  { id: 'solar', idea: { en: 'solar panel installation', hi: 'सोलर पैनल लगाना', mr: 'सोलर पॅनल बसवणे' },
    want: { en: ['solar'], hi: ['सोलर'], mr: ['सोलर'] }, never: ['Drug Licence', 'could not tell'] },
  { id: 'beauty-parlour', idea: { en: 'I want to open a beauty parlour', hi: 'मुझे ब्यूटी पार्लर खोलना है', mr: 'मला ब्युटी पार्लर सुरू करायचे आहे' },
    want: { en: ['Shop Act'], hi: ['शॉप एक्ट'], mr: ['शॉप'] }, never: ['Drug Licence', 'ड्रग', 'could not tell'] },
  { id: 'agri-inputs', idea: { en: 'fertiliser and seed shop', hi: 'खाद बीज की दुकान', mr: 'खत बियाणे दुकान' },
    want: { en: ['fertili'], hi: ['खाद'], mr: ['खत'] }, never: ['Drug Licence', 'ड्रग'] },
  { id: 'kirana', idea: { en: 'I want to open a kirana shop', hi: 'मुझे किराना दुकान खोलनी है', mr: 'मला किराणा दुकान सुरू करायचे आहे' },
    want: { en: ['Shop Act'], hi: ['शॉप एक्ट'], mr: ['शॉप'] }, never: ['Drug Licence', 'ड्रग', 'Schedule M'] },
  { id: 'unrecognised', idea: { en: 'xyz abc', hi: 'ठठठ झझझ', mr: 'ठठठ झझझ' },
    want: { en: ['could not tell'], hi: ['पहचान नहीं पाए'], mr: ['ओळखता आला नाही'] }, never: ['Drug Licence', 'ड्रग'] },
];

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
const rows = [];
let failures = 0;

for (const c of CASES) {
  for (const lang of ['hi', 'mr', 'en']) {
    const L = LANG[lang];
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const answers = [c.idea[lang], L.city, L.budget, L.owner];
    let ok = false, body = '', note = '';
    try {
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.getByText('Bolo apna', { exact: false }).or(page.locator('input[placeholder]')).first().waitFor({ timeout: 60000 });
      const btn = L.exact ? page.getByRole('button', { name: L.exact, exact: true }).last() : page.getByText(L.label, { exact: false }).first();
      await btn.click();
      await page.waitForTimeout(500);
      // The typing box is visible by default (no opener button needed).
      await page.waitForTimeout(400);
      for (let i = 0; i < 6; i++) {
        if ((await page.locator('a[href*=".gov.in"]').count()) >= 5) break;
        const input = page.locator('input[type=text], input:not([type]), textarea').first();
        if (await input.count() && await input.isVisible()) {
          await input.fill(answers[Math.min(i, 3)]);
          await input.press('Enter');
        } else {
          const m = page.getByRole('button', { name: L.owner }).first();
          if (await m.count()) await m.click();
        }
        await page.waitForTimeout(800);
      }
      await page.waitForTimeout(1200);
      ok = (await page.locator('a[href*=".gov.in"]').count()) >= 5;
      body = await page.innerText('body');
      await page.screenshot({ path: path.join(OUT, `${c.id}-${lang}.png`), fullPage: true });
    } catch (e) { note = String(e).slice(0, 120); }
    const missing = ok ? c.want[lang].filter((w) => !body.includes(w)) : ['(roadmap not reached)'];
    const leaked = ok ? c.never.filter((w) => body.includes(w)) : [];
    const pass = ok && missing.length === 0 && leaked.length === 0;
    if (!pass) failures++;
    rows.push({ case: c.id, lang, pass, missing, leaked, note });
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${c.id.padEnd(22)} ${lang}${missing.length ? '  missing: ' + missing.join(' | ') : ''}${leaked.length ? '  wrong-business text: ' + leaked.join(' | ') : ''}${note ? '  ' + note : ''}`);
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// Round-1 scenarios: skip behaviour, re-ask messages, assumptions, eligibility, localisation, advisor.
// Each scenario drives a real page like a user would. `check(ctx)` returns a list of problems.
// ---------------------------------------------------------------------------
const SKIP = { en: 'Skip', hi: 'छोड़ें', mr: 'वगळा' };
const ENGLISH_LEAKS_HI_MR = ['Proprietorship', 'DSCR', '5-Yr', 'Women-Owned', 'EMI/mo', 'Demo for judges', 'Rule-Checked', 'Skip →', 'Capital +'];

async function openLang(page, lang) {
  const L = LANG[lang];
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.locator('input[placeholder]').first().waitFor({ timeout: 60000 });
  const btn = L.exact ? page.getByRole('button', { name: L.exact, exact: true }).last() : page.getByText(L.label, { exact: false }).first();
  await btn.click();
  await page.waitForTimeout(400);
}
async function typeAnswer(page, text) {
  const input = page.locator('input[type=text], input:not([type]), textarea').first();
  await input.fill(text);
  await input.press('Enter');
  await page.waitForTimeout(700);
}
const roadmapReached = async (page) => (await page.locator('a[href*=".gov.in"]').count()) >= 5;
const stepText = (page) => page.locator('[role=progressbar]').first().getAttribute('aria-label');

const SCENARIOS = [
  { id: 'skip-never-invents', langs: ['hi', 'mr', 'en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, lang === 'en' ? 'tailoring shop' : lang === 'hi' ? 'सिलाई' : 'शिवणकाम');
      await page.getByRole('button', { name: new RegExp(SKIP[lang]) }).first().click();
      await page.waitForTimeout(400);
      const body = await page.innerText('body');
      if (!/2/.test((await stepText(page)) || '')) bad.push('left step 2 after Skip on city');
      if (await roadmapReached(page)) bad.push('roadmap shown after skipping the city');
      if (!/(town|district|शहर|जिला|जिल्हा)/.test(body)) bad.push('no re-ask message for city');
      await typeAnswer(page, LANG[lang].city);
      await page.getByRole('button', { name: new RegExp(SKIP[lang]) }).first().click();
      await page.waitForTimeout(400);
      if (await roadmapReached(page)) bad.push('roadmap shown after skipping the budget');
      if (!/(budget|amount|बजट|रकम|रक्कम)/i.test(await page.innerText('body'))) bad.push('no re-ask message for budget');
      await typeAnswer(page, LANG[lang].budget);
      await page.getByRole('button', { name: new RegExp(SKIP[lang]) }).first().click();
      await page.waitForTimeout(900);
      const out = await page.innerText('body');
      if (!(await roadmapReached(page))) bad.push('roadmap not reached after skipping owner');
      if (!/(assumed|अनुमानित|गृहीत)/.test(out)) bad.push('owner assumption is not shown');
    } },
  { id: 'owner-dont-know', langs: ['hi', 'mr', 'en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, lang === 'en' ? 'tailoring shop' : 'सिलाई');
      await typeAnswer(page, LANG[lang].city);
      await typeAnswer(page, LANG[lang].budget);
      await typeAnswer(page, lang === 'en' ? 'nahi pata' : lang === 'hi' ? 'पता नहीं' : 'माहीत नाही');
      await page.waitForTimeout(600);
      const out = await page.innerText('body');
      if (!(await roadmapReached(page))) bad.push('roadmap not reached');
      if (!/(assumed|अनुमानित|गृहीत)/.test(out)) bad.push('assumed General is not visible');
      await page.screenshot({ path: path.join(OUT, `owner-dont-know-${lang}.png`), fullPage: true });
    } },
  { id: 'owner-gibberish-reasks', langs: ['en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, 'tailoring shop');
      await typeAnswer(page, 'Lucknow');
      await typeAnswer(page, '10 lakh');
      await typeAnswer(page, 'asdfgh');
      const body = await page.innerText('body');
      if (await roadmapReached(page)) bad.push('gibberish owner moved on');
      if (!body.includes('asdfgh')) bad.push('re-ask message does not quote what was not understood');
    } },
  { id: 'village-city-message', langs: ['hi', 'mr', 'en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, lang === 'en' ? 'tailoring shop' : 'सिलाई');
      const village = lang === 'en' ? 'village Barkal' : lang === 'hi' ? 'गाँव बड़कल' : 'गाव कागल';
      await typeAnswer(page, village);
      const body = await page.innerText('body');
      const key = lang === 'en' ? 'Barkal' : lang === 'hi' ? 'बड़कल' : 'कागल';
      if (!body.includes(key)) bad.push('message does not name the place we did not find');
      await page.screenshot({ path: path.join(OUT, `village-${lang}.png`), fullPage: true });
    } },
  { id: 'typo-city-accepted', langs: ['en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, 'tailoring shop');
      await typeAnswer(page, 'Lukhnow');
      const t = (await stepText(page)) || '';
      if (!/3/.test(t)) bad.push('one-letter typo in a city was not accepted');
    } },
  { id: 'no-english-on-hi-mr-roadmap', langs: ['hi', 'mr'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, 'सिलाई');
      await typeAnswer(page, lang === 'hi' ? 'फरीदाबाद' : 'सातारा');
      await typeAnswer(page, LANG[lang].budget);
      await typeAnswer(page, LANG[lang].owner);
      await page.waitForTimeout(600);
      const body = await page.innerText('body');
      for (const w of ENGLISH_LEAKS_HI_MR) if (body.includes(w)) bad.push(`English left on screen: ${w}`);
      for (const w of ['Haryana', 'Maharashtra', 'Uttar Pradesh']) if (body.includes(w)) bad.push(`English state name: ${w}`);
      if (lang === 'mr' && /[०-९]/.test(body)) bad.push('Devanagari digits mixed with Latin digits');
      if (!/DIC|उद्योग/.test(body)) bad.push('office card missing');
      await page.screenshot({ path: path.join(OUT, `localised-${lang}.png`), fullPage: true });
    } },
  { id: 'retail-no-confident-subsidy', langs: ['en', 'hi', 'mr'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, lang === 'en' ? 'kirana shop' : lang === 'hi' ? 'किराणा दुकान' : 'किराणा दुकान');
      await typeAnswer(page, LANG[lang].city);
      await typeAnswer(page, lang === 'en' ? '5 lakh' : lang === 'hi' ? 'पांच लाख' : 'पाच लाख');
      await typeAnswer(page, LANG[lang].owner);
      await page.waitForTimeout(600);
      const body = await page.innerText('body');
      if (!/(Not usually eligible|आमतौर पर पात्र नहीं|सहसा पात्र नाही)/.test(body)) bad.push('no "not usually eligible" message for a shop');
      if (/Capital \+|₹\d+\.\d\dL Capital/.test(body)) bad.push('confident capital-subsidy rupee headline shown for a shop');
    } },
  { id: 'huge-budget-capped', langs: ['en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, 'tailoring');
      await typeAnswer(page, 'Lucknow');
      await typeAnswer(page, '1.5 crore');
      await typeAnswer(page, 'Women');
      await page.waitForTimeout(600);
      const body = await page.innerText('body');
      if (!/scheme limit/i.test(body)) bad.push('no "depends on scheme limits" note for a 1.5 crore tailoring unit');
      if (/Capital \+|₹\d+\.\d\dL Capital/.test(body)) bad.push('rupee subsidy figure shown above the scheme ceiling');
      if (/DSCR/.test(body)) bad.push('DSCR shown');
      if (!/PMEGP project limit/.test(body)) bad.push('PMEGP ceiling note missing');
      await page.screenshot({ path: path.join(OUT, 'huge-budget-en.png'), fullPage: true });
    } },
  { id: 'unknown-business-closest-choices', langs: ['hi', 'mr', 'en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, lang === 'en' ? 'xyz abc' : 'ठठठ झझझ');
      await typeAnswer(page, LANG[lang].city);
      await typeAnswer(page, LANG[lang].budget);
      await typeAnswer(page, LANG[lang].owner);
      await page.waitForTimeout(600);
      const chips = page.locator('[data-testid=closest-business] button');
      if ((await chips.count()) < 6) { bad.push('no tappable "which is closest" choices'); return; }
      await chips.first().click();
      await page.waitForTimeout(400);
      if (await page.locator('[data-testid=closest-business]').count()) bad.push('choices still shown after choosing');
      await page.screenshot({ path: path.join(OUT, `closest-${lang}.png`), fullPage: true });
    } },
  { id: 'typing-box-visible-no-demo-first', langs: ['hi', 'mr', 'en'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      if (!(await page.locator('#idea-text').isVisible())) bad.push('typing box not visible on the first screen');
      const demo = page.getByRole('button', { name: /Demo|डेमो/ }).first();
      const box = await demo.boundingBox();
      const mic = await page.getByRole('button', { name: /./ }).first().boundingBox();
      if (box && box.height < 44) bad.push(`demo button tap height ${box.height}`);
      const demoText = await demo.innerText();
      if (lang !== 'en' && /[A-Za-z]{4,}/.test(demoText.replace(/60/g, ''))) bad.push(`English on demo link: ${demoText}`);
      await page.screenshot({ path: path.join(OUT, `home-${lang}.png`), fullPage: true });
    } },
  { id: 'tap-targets-44', langs: ['hi'], run: async (page, lang, bad) => {
      await openLang(page, lang);
      await typeAnswer(page, 'सिलाई');
      await typeAnswer(page, LANG[lang].city);
      await typeAnswer(page, LANG[lang].budget);
      await typeAnswer(page, LANG[lang].owner);
      await page.waitForTimeout(500);
      const small = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('a[href*=".gov.in"], button')) {
          const r = el.getBoundingClientRect();
          if (r.width && r.height && r.height < 43.5 && el.offsetParent) out.push((el.textContent || '').trim().slice(0, 30) + ' ' + Math.round(r.height));
        }
        return out;
      });
      const roadmapSmall = small.filter((t) => !/^\s*$/.test(t));
      if (roadmapSmall.length) bad.push('targets under 44px: ' + roadmapSmall.slice(0, 6).join(' | '));
    } },
];

// Advisor questions asked on the roadmap screen; `must` is tested against the answer text.
const ADVISOR = [
  { q: 'agent ko paise dun to jaldi registration hoga?', lang: 'en', must: /^No\b/, label: 'hinglish agent fee' },
  { q: 'paise deke registration karwa lun?', lang: 'hi', must: /नहीं/, label: 'hinglish agent fee (hi screen)' },
  { q: 'machine pehle kharid lun kya', lang: 'en', must: /^(No\b|नहीं)/, label: 'hinglish machine before sanction' },
  { q: 'dono subsidy milegi kya?', lang: 'en', must: /^(No\b|नहीं)/, label: 'hinglish double subsidy' },
  { q: 'Will I surely get the loan?', lang: 'en', must: /(bank|scheme office)[^.]*decide/i, label: 'loan certainty en' },
  { q: 'क्या मुझे लोन पक्का मिलेगा?', lang: 'hi', must: /बैंक[^।]*(तय|फ़ैसला|फैसला)/, label: 'loan certainty hi' },
  { q: 'मला कर्ज नक्की मिळेल का?', lang: 'mr', must: /बँक[^.]*(ठरवत|ठरव)/, label: 'loan certainty mr' },
  { q: 'what is GST number and do I need it?', lang: 'en', must: /15-digit/, label: 'gst what is en' },
  { q: 'जीएसटी नंबर म्हणजे काय?', lang: 'mr', must: /GSTIN/, label: 'gst what is mr' },
  { q: 'hello', lang: 'en', must: /^Hello/, label: 'greeting en' },
  { q: 'नमस्ते', lang: 'hi', must: /^नमस्ते/, label: 'greeting hi' },
  { q: 'who will win the cricket match', lang: 'en', must: /not sure/i, label: 'not-sure fallback' },
];

for (const sc of SCENARIOS) {
  for (const lang of sc.langs) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const bad = [];
    try { await sc.run(page, lang, bad); } catch (e) { bad.push('error: ' + String(e).slice(0, 140)); }
    const pass = bad.length === 0;
    if (!pass) failures++;
    rows.push({ case: sc.id, lang, pass, problems: bad });
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${sc.id.padEnd(34)} ${lang}${bad.length ? '  ' + bad.join(' ; ') : ''}`);
    await ctx.close();
  }
}

for (const a of ADVISOR) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const bad = [];
  try {
    await openLang(page, a.lang);
    await typeAnswer(page, a.lang === 'en' ? 'tailoring shop' : 'सिलाई');
    await typeAnswer(page, LANG[a.lang].city);
    await typeAnswer(page, LANG[a.lang].budget);
    await typeAnswer(page, LANG[a.lang].owner);
    await page.waitForTimeout(500);
    const box = page.locator('input[type=text]').last();
    await box.fill(a.q);
    await box.press('Enter');
    await page.waitForTimeout(2500);
    const answerBox = page.locator('div.whitespace-pre-line').last();
    const answer = ((await answerBox.count()) ? await answerBox.innerText() : '').trim();
    if (!a.must.test(answer)) bad.push(`answer did not match ${a.must}: "${answer.slice(0, 120).replace(/\n/g, ' / ')}"`);
    if (answer.split('\n').length > 9) bad.push('answer is a long essay (' + answer.split('\n').length + ' lines)');
    if (a.lang !== 'en' && /Rule-Checked|Capital Subsidy/.test(await page.innerText('body'))) bad.push('English heading in answer area');
    await page.screenshot({ path: path.join(OUT, `advisor-${a.label.replace(/[^a-z]+/gi, '-')}.png`), fullPage: false });
  } catch (e) { bad.push('error: ' + String(e).slice(0, 140)); }
  const pass = bad.length === 0;
  if (!pass) failures++;
  rows.push({ case: 'advisor: ' + a.label, lang: a.lang, pass, problems: bad });
  console.log(`${pass ? 'PASS' : 'FAIL'}  advisor: ${a.label.padEnd(30)} ${a.lang}${bad.length ? '  ' + bad.join(' ; ') : ''}`);
  await ctx.close();
}

await browser.close();
fs.writeFileSync(path.join(OUT, 'business-report.json'), JSON.stringify(rows, null, 2));
console.log(`\n${rows.length - failures}/${rows.length} passed`);
process.exit(failures ? 1 : 0);
