import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'preview.spec.mjs',
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4329',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'node node_modules/astro/bin/astro.mjs preview --ignore-lock --outDir dist-fixtures --host 127.0.0.1 --port 4329',
    url: 'http://127.0.0.1:4329',
    reuseExistingServer: false,
  },
});
