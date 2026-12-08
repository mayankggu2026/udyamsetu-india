import { test, expect } from '@playwright/test';

const MR_SENTENCE = 'नमस्कार, मी कोल्हापूरची महिला उद्योजिका आहे. मला २५ लाख रुपयांच्या बजेटमध्ये पिठाची गिरणी आणि मसाला उद्योग सुरू करायचा आहे.';

test('a left-over idea is not shown on the first question screen', async ({ page }) => {
  await page.addInitScript((idea) => {
    window.sessionStorage.setItem(
      'udyamsetu_journey_v1',
      JSON.stringify({ step: 1, spokenIdea: idea, placeAnswered: true, budgetAnswered: true, ownerAssumed: false, scstBoth: false, alsoCategory: null, pickedKind: null })
    );
  }, MR_SENTENCE);
  await page.goto('/');
  await expect(page.getByText('Say your business idea').first()).toBeVisible();
  await expect(page.getByText('कोल्हापूरची महिला उद्योजिका')).toHaveCount(0);
});

test('the judge demo still shows its sentence on the first screen', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Demo for judges (60 seconds)').click();
  await expect(page.getByText('कोल्हापूरची महिला उद्योजिका').first()).toBeVisible({ timeout: 8000 });
});
