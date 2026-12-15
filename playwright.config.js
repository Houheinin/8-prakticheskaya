import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: 'retain-on-failure',
  },
  workers: 1,
  webServer: {
    command: 'npm run dev',
    url: baseURL + '/api/meta',
    reuseExistingServer: false,
    timeout: 15000,
  },
});
