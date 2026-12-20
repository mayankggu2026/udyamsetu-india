import { test, expect, type Page } from '@playwright/test';

// "Start selling" card on the results screen: one question, four taps, only the matching path, on a 390x844 phone.

type Lang = 'en' | 'hi' | 'mr';
const LANG = {
  en: { exact: 'English', city: 'Lucknow', budget: '10 lakh', owner: 'Women', idea: 'I want to start a tailoring shop' },
  hi: { label: '(Hindi)', city: 'लखनऊ', budget: 'दस लाख', owner: 'महिला', idea: 'मुझे सिलाई का काम शुरू करना है' },
  mr: { label: '(Marathi)', city: 'कोल्हापूर', budget: 'दहा लाख', owner: 'महिला', idea: 'मला शिवणकाम सुरू करायचे आहे' },
} as const;

const TEXT = {
  question: { en: 'Who will buy from you?', hi: 'आपसे कौन ख़रीदेगा?', mr: 'तुमच्याकडून कोण खरेदी करेल?' },
  government: { en: 'GeM seller registration: ₹0', hi: 'GeM विक्रेता रजिस्ट्रेशन: ₹0', mr: 'GeM विक्रेता नोंदणी: ₹0' },
  abroad: { en: 'IEC: ₹500 government fee', hi: 'IEC: ₹500 सरकारी शुल्क', mr: 'IEC: ₹500 सरकारी शुल्क' },
  checked: { en: 'Last checked: 20 Dec 2026', hi: 'आख़िरी जाँच: 20 दिसंबर 2026', mr: 'शेवटची तपासणी: 20 डिसेंबर 2026' },
} as const;

async function reachRoadmap(page: Page, lang: Lang) {
  const L = LANG[lang];
  await page.goto('/');
  await page.locator('input[placeholder]').first().waitFor({ timeout: 60_000 });
  const btn = 'exact' in L ? page.getByRole('button', { name: L.exact, exact: true }).last() : page.getByText(L.label, { exact: false }).first();
  await btn.click();
  await page.waitForTimeout(400);
  const answers = [L.idea, L.city, L.budget, L.owner];
  for (let i = 0; i < 6; i++) {
    if ((await page.locator('[data-testid=start-selling]').count()) > 0) break;
    const input = page.locator('input[type=text], input:not([type]), textarea').first();
    if ((await input.count()) && (await input.isVisible())) {
      await input.fill(answers[Math.min(i, 3)]);
      await input.press('Enter');
    } else {
      const m = page.getByRole('button', { name: L.owner }).first();
      if (await m.count()) await m.click();
    }
    await page.waitForTimeout(800);
  }
  await expect(page.locator('[data-testid=start-selling]')).toBeAttached();
}

for (const lang of ['en', 'hi', 'mr'] as const) {
  test(`start selling in ${lang}: four choices, one path at a time, ticks stay on the phone`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await reachRoadmap(page, lang);

    const card = page.locator('[data-testid=start-selling]');
    await card.scrollIntoViewIfNeeded();
    await expect(card).toContainText(TEXT.question[lang]);
    await expect(card.locator('[data-buyer]')).toHaveCount(4);
    // nothing chosen yet: no path shown
    await expect(card.locator('[data-testid=selling-path]')).toHaveCount(0);

    // government: GeM, free, official link, last-checked date
    await card.locator('[data-buyer=government]').click();
    const path = card.locator('[data-testid=selling-path]');
    await expect(path).toHaveAttribute('data-path', 'government');
    await expect(path).toContainText(TEXT.government[lang]);
    await expect(path.locator('a[href="https://gem.gov.in/"]')).toBeVisible();
    await expect(card.locator('[data-testid=selling-last-checked]')).toHaveText(TEXT.checked[lang]);

    await card.screenshot({ path: `test-results/card-government-${lang}.png` });

    // switching shows ONE path, never two
    await card.locator('[data-buyer=abroad]').click();
    await expect(card.locator('[data-testid=selling-path]')).toHaveCount(1);
    await expect(card.locator('[data-testid=selling-path]')).toContainText(TEXT.abroad[lang]);
    await expect(card.locator('[data-testid=selling-path] a[href^="https://www.dgft.gov.in"]')).toBeVisible();

    // company path names the three RBI-authorised platforms
    await card.locator('[data-buyer=company]').click();
    for (const href of ['https://www.rxil.in/', 'https://www.m1xchange.com/', 'https://www.invoicemart.com/']) {
      await expect(card.locator(`[data-testid=selling-path] a[href="${href}"]`)).toBeVisible();
    }

    // Listen button is there on every path
    await expect(card.locator('[data-testid=selling-path] button').first()).toBeVisible();

    // tick-list works and is kept in this tab only
    const ticks = card.locator('[data-testid=selling-ticks] input[type=checkbox]');
    await expect(ticks).toHaveCount(4);
    await ticks.nth(3).check();
    const saved = await page.evaluate(() => window.sessionStorage.getItem('udyamsetu.sellingTicks'));
    expect(saved).toContain('"sale":true');
    expect(await page.evaluate(() => window.localStorage.getItem('udyamsetu.sellingTicks'))).toBeNull();

    // no Aadhaar / PAN / phone input anywhere in the card
    await expect(card.locator('input:not([type=checkbox])')).toHaveCount(0);
    // no sideways scrolling on the phone
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({ path: `test-results/start-selling-${lang}.png`, fullPage: false });
    expect(errors).toEqual([]);
  });
}
