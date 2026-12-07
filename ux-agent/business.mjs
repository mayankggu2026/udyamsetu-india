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
    want: { en: ['Schedule M', '20B'], hi: ['शेड्यूल M', '20B'], mr: ['शेड्यूल M', '२०B'] }, never: ['FSSAI food'] },
  { id: 'medical-store', idea: { en: 'I want to open a medical store', hi: 'मुझे मेडिकल स्टोर खोलना है', mr: 'मला मेडिकल स्टोअर सुरू करायचे आहे' },
    want: { en: ['Registered Pharmacist', 'Drug Licence'], hi: ['रजिस्टर्ड फार्मासिस्ट', 'ड्रग लाइसेंस'], mr: ['नोंदणीकृत फार्मासिस्ट', 'ड्रग लायसन्स'] }, never: ['Schedule M', 'FoSCoS'] },
  { id: 'pharma-wholesale', idea: { en: 'pharma wholesale distribution business', hi: 'मुझे दवाइयों का थोक व्यापार करना है', mr: 'मला औषधांचा घाऊक व्यवसाय करायचा आहे' },
    want: { en: ['20B & 21B'], hi: ['20B व 21B'], mr: ['२०B व २१B'] }, never: ['Schedule M'] },
  { id: 'pharma-manufacturing', idea: { en: 'I want to manufacture tablets and syrups', hi: 'मुझे दवा बनाने की फैक्ट्री लगानी है', mr: 'मला औषध उत्पादन कारखाना सुरू करायचा आहे' },
    want: { en: ['Manufacturing Licence', 'Schedule M'], hi: ['मैन्युफैक्चरिंग लाइसेंस', 'शेड्यूल M'], mr: ['मॅन्युफॅक्चरिंग लायसन्स', 'शेड्यूल M'] }, never: ['20B'] },
  { id: 'tailoring', idea: { en: 'I want to start a tailoring shop', hi: 'मुझे सिलाई का काम शुरू करना है', mr: 'मला शिवणकाम सुरू करायचे आहे' },
    want: { en: ['Shop Act'], hi: ['शॉप एक्ट'], mr: ['शॉप ॲक्ट'] }, never: ['Drug Licence', 'ड्रग', 'FSSAI'] },
  { id: 'restaurant', idea: { en: 'I want to open a restaurant', hi: 'मुझे रेस्टोरेंट खोलना है', mr: 'मला रेस्टॉरंट सुरू करायचे आहे' },
    want: { en: ['FSSAI'], hi: ['FSSAI'], mr: ['FSSAI'] }, never: ['Drug Licence', 'ड्रग'] },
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
      const opener = page.getByRole('button', { name: /Demo for judges/ }).first().locator('xpath=following::button[1]');
      if (await opener.count()) await opener.click().catch(() => {});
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
await browser.close();
fs.writeFileSync(path.join(OUT, 'business-report.json'), JSON.stringify(rows, null, 2));
console.log(`\n${rows.length - failures}/${rows.length} passed`);
process.exit(failures ? 1 : 0);
