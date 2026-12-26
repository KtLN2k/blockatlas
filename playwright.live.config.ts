import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/live',
  workers: 1,
  retries: 2,
  timeout: 90_000,
  reporter: [['github'], ['list']],
  use: { baseURL: process.env.LIVE_URL || 'https://blockatlas-k5t.pages.dev', trace: 'retain-on-failure' },
  projects: [{ name: 'desktop', use: { channel: 'chrome' } }, { name: 'iphone', use: { ...devices['iPhone 14'] } }],
});
