import { defineConfig } from '@playwright/test';
import preview from './playwright.config.mjs';

export default defineConfig({
  ...preview,
  testMatch: 'site.spec.mjs',
  grep: /site migration/,
  use: { ...preview.use, baseURL: 'http://127.0.0.1:4330' },
  webServer: {
    command: 'node node_modules/astro/bin/astro.mjs preview --ignore-lock --host 127.0.0.1 --port 4330',
    url: 'http://127.0.0.1:4330',
    reuseExistingServer: false,
  },
});
