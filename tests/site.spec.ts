import { expect, test, type Page } from '@playwright/test';

const SLUGS = [
  'ampersand-apostrophe', 'script-title', 'unknown-theme', 'javascript-link',
  ...Array.from({ length: 8 }, (_, i) => `project-${i + 1}`),
];

test.beforeEach(async ({ context }) => {
  // The intro animation is not what these tests are about.
  await context.addInitScript(() => sessionStorage.setItem('solarIntroPlayed', 'true'));
});

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Waits until the smooth scroll and any tab transition have come to rest. */
async function settle(page: Page): Promise<void> {
  await page.waitForTimeout(1500);
}

test('home loads without console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('#sb-bento-container')).toBeAttached();
  expect(errors).toEqual([]);
});

test.describe('bento tabs keep the scroll position', () => {
  // A real window without viewport emulation: the scroll jump depends on it.
  test.use({ viewport: null });

  for (const [name, selector] of [
    ['category label', '#sb-category-row .cat-label'],
    ['step number', '#sb-step-indicator .step-num'],
  ]) {
    test(name, async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' });
      // Start at the second tab, so that every click changes something.
      for (const step of [1, 2, 3, 0]) {
        const tab = page.locator(selector).nth(step);
        await tab.scrollIntoViewIfNeeded();
        await settle(page);
        const before = await scrollY(page);
        expect(before).toBeGreaterThan(0);

        await tab.click();
        await settle(page);

        await expect(tab).toHaveClass(/--active/);
        expect(await scrollY(page)).toBe(before);
      }
    });
  }
});

test.describe('each project shows exactly one theme', () => {
  for (const slug of SLUGS) {
    test(slug, async ({ page }) => {
      test.fail(slug === 'unknown-theme', 'H2: fixed in plan 03');
      await page.goto(`/projects/${slug}`);
      await expect(page.locator('.theme-wrapper:visible')).toHaveCount(1);
    });
  }
});

test('an unknown URL shows the 404 page', async ({ page }) => {
  const response = await page.goto('/does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
});

test.describe('no page is wider than a 390 px screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  const DECOR_PATHS = ['/', '/projects', '/impressum', '/does-not-exist'];
  const paths = [...DECOR_PATHS, '/datenschutz'];
  for (const path of [...paths, ...SLUGS.map((slug) => `/projects/${slug}`)]) {
    test(path, async ({ page }) => {
      // Pages with cosmic decor are widened by its off-screen tooltips.
      test.fail(DECOR_PATHS.includes(path), 'M9: fixed in plan 07');
      await page.goto(path, { waitUntil: 'networkidle' });
      const width = await page.evaluate(() =>
        Math.max(window.innerWidth, document.documentElement.scrollWidth));
      expect(width).toBeLessThanOrEqual(390);
    });
  }
});

// Known findings. Remove `test.fail` in the plan that fixes each one.
test.describe('WordPress data', () => {
  test('a title containing </script> does not break the terminal', async ({ page }) => {
    test.fail(true, 'H1: fixed in plan 03');
    const errors = collectErrors(page);
    await page.goto('http://127.0.0.1:4602/', { waitUntil: 'networkidle' });
    expect(errors).toEqual([]);
  });

  test('special characters in titles are decoded', async ({ page }) => {
    test.fail(true, 'H4: fixed in plan 03');
    await page.goto('/projects/ampersand-apostrophe');
    await expect(page).toHaveTitle(/Tom & Jerry’s App – v2/);
  });

  test('javascript: links are dropped', async ({ page }) => {
    test.fail(true, 'M12: fixed in plan 03');
    await page.goto('/projects/javascript-link');
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
  });
});
