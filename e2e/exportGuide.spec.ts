import { test, expect, type Page } from '@playwright/test';

// Export card and How to start guide, three business kinds in three languages, on a 390x844 phone.
// tailoring = export MEDIUM, jewellery = export HIGH, restaurant = no export card.

type Lang = 'en' | 'hi' | 'mr';
const LANG = {
  en: { exact: 'English', city: 'Lucknow', budget: '10 lakh', owner: 'Women' },
  hi: { label: '(Hindi)', city: 'लखनऊ', budget: 'दस लाख', owner: 'महिला' },
  mr: { label: '(Marathi)', city: 'कोल्हापूर', budget: 'दहा लाख', owner: 'महिला' },
} as const;

const TITLES = {
  guide: { en: 'How to start', hi: 'शुरू कैसे करें', mr: 'सुरुवात कशी करावी' },
  export: { en: 'Export and growth', hi: 'निर्यात और विस्तार', mr: 'निर्यात आणि वाढ' },
  indicative: { en: 'Indicative, confirm with DIC/DGFT', hi: 'अंदाजित, DIC/DGFT से पुष्टि करें', mr: 'अंदाजित, DIC/DGFT कडे खात्री करा' },
  askDic: { en: 'Ask your DIC / check the official site', hi: 'अपने DIC से पूछें / आधिकारिक साइट देखें', mr: 'तुमच्या DIC ला विचारा / अधिकृत संकेतस्थळ पाहा' },
};

const KINDS = [
  {
    id: 'tailoring',
    export: true,
    idea: { en: 'I want to start a tailoring shop', hi: 'मुझे सिलाई का काम शुरू करना है', mr: 'मला शिवणकाम सुरू करायचे आहे' },
    step: { en: 'Learn pattern cutting properly', hi: 'पैटर्न कटिंग ठीक से सीखें', mr: 'पॅटर्न कटिंग नीट शिका' },
  },
  {
    id: 'jewellery',
    export: true,
    idea: { en: 'jewellery shop', hi: 'गहने की दुकान', mr: 'सोनार दुकान' },
    step: { en: 'Learn the craft or hire a skilled karigar', hi: 'कारीगरी सीखें या कुशल कारीगर रखें', mr: 'कारागिरी शिका किंवा कुशल कारागीर ठेवा' },
  },
  {
    id: 'restaurant',
    export: false,
    idea: { en: 'I want to open a restaurant', hi: 'मुझे रेस्टोरेंट खोलना है', mr: 'मला रेस्टॉरंट सुरू करायचे आहे' },
    step: { en: 'Choose your menu and location', hi: 'मेन्यू और जगह तय करें', mr: 'मेनू आणि जागा ठरवा' },
  },
] as const;

async function reachRoadmap(page: Page, lang: Lang, idea: string) {
  const L = LANG[lang];
  await page.goto('/');
  await page.locator('input[placeholder]').first().waitFor({ timeout: 60_000 });
  const btn = 'exact' in L ? page.getByRole('button', { name: L.exact, exact: true }).last() : page.getByText(L.label, { exact: false }).first();
  await btn.click();
  await page.waitForTimeout(400);
  const answers = [idea, L.city, L.budget, L.owner];
  for (let i = 0; i < 6; i++) {
    if ((await page.locator('[data-testid=start-guide]').count()) > 0) break;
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
  await expect(page.locator('[data-testid=start-guide]')).toBeAttached();
}

for (const kind of KINDS) {
  for (const lang of ['en', 'hi', 'mr'] as const) {
    test(`${kind.id} in ${lang}: How to start${kind.export ? ' and Export card' : ' only (no Export card)'}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await reachRoadmap(page, lang, kind.idea[lang]);

      // Collapsed by default: the home screen only grows by one or two short rows.
      const guide = page.locator('[data-testid=start-guide]');
      await expect(guide).toBeVisible();
      await expect(guide.locator('summary')).toContainText(TITLES.guide[lang]);
      expect(await guide.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
      const sectionBox = await page.locator('[data-testid=export-growth-section]').boundingBox();
      expect(sectionBox!.height).toBeLessThan(kind.export ? 180 : 100);

      await guide.locator('summary').click();
      await expect(guide).toContainText(kind.step[lang]);
      await expect(guide).toContainText(TITLES.indicative[lang]);
      await expect(guide.getByRole('button').first()).toBeVisible(); // Listen button

      const card = page.locator('[data-testid=export-card]');
      if (kind.export) {
        await expect(card).toBeVisible();
        await expect(card.locator('summary')).toContainText(TITLES.export[lang]);
        await card.locator('summary').click();
        await expect(card).toContainText(TITLES.indicative[lang]);
        await expect(card.getByRole('button').first()).toBeVisible();
        // RoDTEP shows no rate, only where to check.
        await expect(card.locator('[data-scheme-id=rodtep]')).toContainText('DGFT');
        await expect(card.locator('[data-scheme-id=rodtep]')).not.toContainText('%');
        // every scheme carries an official link
        const n = await card.locator('[data-scheme-id]').count();
        expect(n).toBeGreaterThan(2);
        expect(await card.locator('[data-scheme-id] a[href^="https://"]').count()).toBe(n);
      } else {
        await expect(card).toHaveCount(0);
        await expect(page.getByText(TITLES.export[lang], { exact: true })).toHaveCount(0);
      }

      // Nothing that has ended is ever shown.
      const body = await page.innerText('body');
      expect(body).not.toMatch(/Interest Equali[sz]ation|Market Access Initiative/);
      // No sideways scrolling on the phone.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      expect(errors).toEqual([]);
    });
  }
}
