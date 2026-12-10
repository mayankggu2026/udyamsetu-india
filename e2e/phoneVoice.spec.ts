import { test, expect } from '@playwright/test';

// An Android-like phone whose speech recogniser misbehaves the way real phones do:
// round 1 ends at once with "no-speech" (mic not ready), round 2 hears the words but
// reports low confidence. The app must still accept the answer, with no error shown.
test.use({
  isMobile: true,
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
});

test('phone voice: a quick first-round failure and a low-confidence guess still give an answer', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__recStarts = 0;
    class FakeSR {
      lang = '';
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        const n = (w.__recStarts = (w.__recStarts as number) + 1);
        setTimeout(() => {
          if (n === 1) {
            this.onerror?.({ error: 'no-speech' });
            this.onend?.();
          } else {
            this.onresult?.({
              resultIndex: 0,
              results: [Object.assign([{ transcript: 'silai ka kaam shuru karna hai', confidence: 0.31 }], { isFinal: true })],
            });
            this.onend?.();
          }
        }, n === 1 ? 150 : 900);
      }
      stop() {}
      abort() {}
    }
    w.SpeechRecognition = FakeSR;
    w.webkitSpeechRecognition = FakeSR;
  });

  await page.goto('/');
  await page.locator('button[aria-pressed]').first().click();
  // The app asks question 2 (the place) once it has accepted the spoken idea.
  await expect(page.getByText('Which district and state will you start in?').first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Could not hear clearly')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Record<string, number>).__recStarts)).toBe(2);
});
