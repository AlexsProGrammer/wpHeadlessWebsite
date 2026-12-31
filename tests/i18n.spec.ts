import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => sessionStorage.setItem('solarIntroPlayed', 'true'));
});

const PAGES = ['/', '/projects/', '/projects/project-1/', '/impressum/', '/datenschutz/'];
const english = (path: string) => `/en${path}`;

/** Words and letters that only occur in the German interface texts. */
const GERMAN = /[äöüÄÖÜß]|\b(und|für|Zurück|Projekte|Leistungen|Über|Kontakt|Datenschutz|Impressum)\b/;

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const path of PAGES) {
    test(`${english(path)} is English and ${path} German`, async ({ page }) => {
      await page.goto(english(path));
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      // Proper names and the label of the German link are not translations.
      const text = await page.locator('body').evaluate((body) => {
        const copy = body.cloneNode(true) as HTMLElement;
        copy.querySelectorAll('script, style, [lang="de"]').forEach((el) => el.remove());
        return copy.textContent!.replaceAll('Werbeagentur Gerer', '');
      });
      expect(text).not.toMatch(GERMAN);
      await expect(page.locator('#lang-hint')).toBeHidden();

      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', 'de');
      await expect(page.locator('.skip-link')).toHaveText('Zum Inhalt springen');
    });
  }

  test('links on English pages stay English', async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(english(path));
      const hrefs = await page.locator('a[href^="/"]:not([data-set-lang])')
        .evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
      expect(hrefs.filter((href) => !href.startsWith('/en/')), path).toEqual([]);
    }
  });
});

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    test('the switch keeps the page and remembers the choice', async ({ page }) => {
      for (const path of PAGES) {
        await page.goto(path);
        await page.locator('#lang-btn').click();
        await expect(page).toHaveURL(english(path));
        expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('en');
        await page.locator('#lang-btn').click();
        await expect(page).toHaveURL(path);
        expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('de');
      }
    });
  });
}

test.describe('language hint', () => {
  test.use({ locale: 'en-US' });

  test('offers the other language without redirecting, until it is closed', async ({ page }) => {
    await page.goto('/projects/project-1/');
    await expect(page).toHaveURL('/projects/project-1/');
    const hint = page.locator('#lang-hint');
    await expect(hint.getByRole('link')).toHaveAttribute('href', '/en/projects/project-1/');
    await hint.getByRole('button').click();
    await expect(hint).toBeHidden();
    await page.reload();
    await expect(hint).toBeHidden();
  });

  test('is not shown on pages in the browser language', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('#lang-hint')).toBeHidden();
  });

  test('respects an earlier choice', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lang', 'de'));
    await page.goto('/');
    await expect(page.locator('#lang-hint')).toBeHidden();
  });
});

test('every page names both languages and itself', async ({ page }) => {
  for (const path of PAGES) {
    for (const current of [path, english(path)]) {
      await page.goto(current);
      for (const [hreflang, target] of [['de', path], ['en', english(path)], ['x-default', path]]) {
        await expect(page.locator(`link[hreflang="${hreflang}"][rel="alternate"]`))
          .toHaveAttribute('href', `https://pro-grammer.dev${target}`);
      }
    }
  }
});

test('the sitemap lists both languages', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  for (const path of PAGES) {
    expect(sitemap).toContain(`<loc>https://pro-grammer.dev${english(path)}</loc>`);
    expect(sitemap).toContain(`<loc>https://pro-grammer.dev${path}</loc>`);
  }
});

test('the 404 pages speak their language', async ({ page }) => {
  await page.goto('/en/404/');
  await expect(page.locator('.not-found')).toContainText('does not exist');
  // The page every host serves carries both.
  await page.goto('/does-not-exist');
  await expect(page.locator('.not-found')).toContainText('existiert nicht');
  await expect(page.locator('.not-found [lang="en"]')).toContainText('does not exist');
});

test('the terminal and the events answer in English', async ({ page }) => {
  await page.goto('/en/?hour=8', { waitUntil: 'networkidle' });
  await expect(page.locator('#hero-greeting')).toContainText('Good morning');
  await page.locator('#terminal-input').fill('projects');
  await page.locator('#terminal-input').press('Enter');
  await expect(page.locator('#terminal-history a[href="/en/projects"]')).toContainText('View all projects');
});
