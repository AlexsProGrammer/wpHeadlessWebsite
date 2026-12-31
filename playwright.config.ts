import { defineConfig } from '@playwright/test';

const MOCK = 'http://127.0.0.1:4555';

// Each site is built against the mock WordPress API and served statically.
// --ignore-lock keeps the preview server in the foreground, where Playwright can stop it.
const site = (name: string, port: number, apiPath: string) => ({
  command: `pnpm exec astro build --outDir dist-test/${name} && pnpm exec astro preview --outDir dist-test/${name} --host 127.0.0.1 --port ${port} --ignore-lock`,
  url: `http://127.0.0.1:${port}`,
  env: { PUBLIC_WP_API_URL: `${MOCK}${apiPath}`, PUBLIC_EVENT_SWITCH: '1' },
  reuseExistingServer: false,
  timeout: 120_000,
});

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4601',
    viewport: { width: 1440, height: 900 },
    // The language of the default pages. Another one shows the language hint.
    locale: 'de-DE',
    trace: 'retain-on-failure',
    // Window size for the tests that switch viewport emulation off.
    launchOptions: { args: ['--window-size=1440,900'] },
  },
  // Started one after another, so the mock is up before the first build.
  webServer: [
    { command: 'node tests/mock-wp.mjs', url: `${MOCK}/image.svg`, reuseExistingServer: false },
    site('default', 4601, '/wp-json/wp/v2'),
    site('hostile', 4602, '/hostile/wp-json/wp/v2'),
  ],
});
