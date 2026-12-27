import { defineConfig, devices } from '@playwright/test';
// Runs the production build on the real Pages runtime with a local database.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:8788',
    launchOptions: { executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] },
    trace: 'retain-on-failure',
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled' } },
  snapshotPathTemplate: 'tests/visual/{arg}{ext}',
  projects: [
    { name: 'desktop' },
    { name: 'phone', testMatch: /journey|design|quality|colours|motion|first-visit|guide-and-upload/, use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } },
    // Safari's engine, as on an iPhone. Runs in CI, where it can be installed.
    ...(process.env.WEBKIT ? [{ name: 'iphone', testMatch: /design|safety|colours|motion|first-visit|guide-and-upload/, use: { ...devices['iPhone 14'], launchOptions: {} } }] : []),
  ],
  webServer: [{
    // Stands in for OpenStreetMap, so place checks give the same answer everywhere.
    command: 'node tests/e2e/nominatim.mjs',
    url: 'http://127.0.0.1:8799/health',
    reuseExistingServer: !process.env.CI,
  }, {
    command: 'npm run db:local && npx wrangler pages dev --port 8788 --ip 127.0.0.1 --binding GOOGLE_CLIENT_ID=test-client GOOGLE_CLIENT_SECRET=test-secret NOMINATIM=http://127.0.0.1:8799',
    url: 'http://localhost:8788',
    reuseExistingServer: !process.env.CI,
    timeout: 90_000,
  }],
});
