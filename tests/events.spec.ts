import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => sessionStorage.setItem('solarIntroPlayed', 'true'));
});

/** Everything an event adds to the page. */
const leftovers = '.flyby-lane, .event-sky, .event-bubble, .event-spark, .event-paper';

const command = async (page: Page, text: string) => {
  await page.locator('#terminal-input').fill(text);
  await page.locator('#terminal-input').press('Enter');
};

test.describe('every event starts with the test switch and cleans up', () => {
  for (const [id, selector] of [
    ['flyby', '.flyby-lane'],
    ['launch', '.flyby-lane--top .flyby-ship'],
    ['shooting', '.event-star'],
    ['satellite', '.event-satellite'],
    ['astronaut', '.event-bubble'],
    ['paper', '.event-paper'],
  ]) {
    test(id, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?event=${id}`);
      await expect(page.locator(selector).first()).toBeAttached();
      await expect(page.locator(leftovers)).toHaveCount(0, { timeout: 15_000 });
      expect(errors).toEqual([]);
    });
  }
});

test.describe('in German', () => {
  test.use({ locale: 'de-DE' });

  test('the greeting follows the time of day and the language', async ({ page }) => {
    await page.goto('/?hour=19');
    await expect(page.locator('#hero-greeting')).toContainText('Guten Abend');
    // The footer button sits below the hero.
    await page.locator('#lang-btn').click();
    await expect(page.locator('#hero-greeting')).toContainText('Good evening');
  });
});

test('a returning visitor is welcomed, a new one is not', async ({ page }) => {
  await page.goto('/');
  const history = page.locator('#terminal-history');
  await expect(history).toContainText('Email');
  await expect(history).not.toContainText('Commander');
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(history).toContainText('Commander');
});

test('the hidden commands answer', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await command(page, 'sudo hire alex');
  await expect(page.locator('#terminal-history a[href*="?subject="]')).toBeFocused();
  await command(page, 'launch');
  await expect(page.locator('.flyby-ship')).toBeAttached();
});

test('reaching the footer thanks the visitor once', async ({ page }) => {
  await page.goto('/impressum');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const status = page.locator('.status-nominal');
  await expect(status).toContainText('👋', { timeout: 10_000 });
  await expect(status).not.toContainText('👋', { timeout: 10_000 });
  await page.reload();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1000);
  await expect(page.locator('.flyby-lane')).toHaveCount(0);
});

test('no automatic event starts while the visitor types', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  // Long enough for a shooting star from the page load to be over.
  await page.waitForTimeout(4000);
  await page.locator('#terminal-input').pressSequentially('hel');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1500);
  await expect(page.locator('.flyby-lane')).toHaveCount(0);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves, the greetings stay', async ({ page }) => {
    await page.goto('/impressum');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('.status-nominal')).toContainText('👋');
    await expect(page.locator('.flyby-lane')).toHaveCount(0);
    await page.goto('/');
    await command(page, 'launch');
    await expect(page.locator('#hero-greeting')).not.toBeEmpty();
    await expect(page.locator('.flyby-lane')).toHaveCount(0);
  });
});
