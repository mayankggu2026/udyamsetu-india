import { test, expect } from '@playwright/test';

test('typed 4-question journey gives the 5 cards', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  await page.getByText('Or type here').click();
  for (const answer of ['I want to start a tailoring business', 'Lucknow', '10 lakh', 'Mahila']) {
    const box = page.locator('input[type=text], input:not([type]), textarea').first();
    await box.fill(answer);
    await box.press('Enter');
    await page.waitForTimeout(700);
  }
  await expect(page.getByText('Uttar Pradesh').first()).toBeVisible();
  for (const title of ['Your Udyam steps', 'Licences needed', 'Subsidy you may get', 'Loan and project report', 'Nearest office to visit']) {
    await expect(page.getByText(title).first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('judge demo ends with the advisor saying No to double subsidy', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Demo for judges').click();
  await expect(page.getByText('टप्पा 1 / 7')).toBeVisible();
  // The scripted run takes about a minute; wait for it to finish, then check the final answer.
  await expect(page.getByText('परीक्षक डेमो (मराठी आवाज)')).toBeHidden({ timeout: 100_000 });
  await expect(page.getByText('नाही').first()).toBeVisible();
});

test('another visitor cannot read expert tickets or phone numbers', async ({ request }) => {
  const created = await request.post('/api/expert/tickets', {
    data: { ownerId: 'e2e-owner', phone: '9000000000', topic: 'loan' },
  });
  expect(created.status()).toBe(201);
  const { ticket } = await created.json();
  const list = await request.get('/api/expert/tickets?role=expert');
  expect((await list.json()).tickets).toEqual([]);
  const msgs = await request.get(`/api/expert/tickets/${ticket.id}/messages?ownerId=someone-else`);
  expect(msgs.status()).toBe(403);
  const patch = await request.patch(`/api/expert/tickets/${ticket.id}`, { data: { status: 'resolved' } });
  expect(patch.status()).toBe(403);
});

test('health check works with no keys', async ({ request }) => {
  const r = await request.get('/api/health');
  expect(await r.json()).toEqual({ ok: true, aiConfigured: false });
});
