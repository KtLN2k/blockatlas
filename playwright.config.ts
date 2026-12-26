import { defineConfig } from '@playwright/test';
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
  webServer: {
    command: 'npm run db:local && npx wrangler pages dev --port 8788 --ip 127.0.0.1 --binding GOOGLE_CLIENT_ID=test-client GOOGLE_CLIENT_SECRET=test-secret',
    url: 'http://localhost:8788',
    reuseExistingServer: !process.env.CI,
    timeout: 90_000,
  },
});
