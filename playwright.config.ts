import { defineConfig } from '@playwright/test';

// Runs the built app the way Docker does (no keys) and drives it like a phone user.
export default defineConfig({
  testDir: './e2e',
  timeout: 150_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3100',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    launchOptions: process.env.E2E_CHROME_PATH ? { executablePath: process.env.E2E_CHROME_PATH } : {},
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npx vite build && PORT=3100 NODE_ENV=production npx tsx server.ts',
        url: 'http://localhost:3100/api/health',
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
