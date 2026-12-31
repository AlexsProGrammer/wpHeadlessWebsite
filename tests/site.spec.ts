import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SLUGS = [
  'ampersand-apostrophe', 'script-title', 'encoded-script-title', 'unknown-theme', 'javascript-link',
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
      await page.goto(`/projects/${slug}`);
      // The other themes are not just hidden: they are not part of the page.
      await expect(page.locator('.theme-wrapper')).toHaveCount(1);
      await expect(page.locator('.theme-wrapper:visible')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);
      const theme = await page.locator('.theme-wrapper').getAttribute('data-theme-id');
      await expect(page.locator('html')).toHaveAttribute('data-project-theme', theme!);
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

  const paths = ['/', '/projects', '/impressum', '/datenschutz', '/does-not-exist'];
  const english = ['/en/', '/en/projects', '/en/impressum', '/en/datenschutz', '/en/404/'];
  for (const path of [...paths, ...english, ...SLUGS.flatMap((slug) => [`/projects/${slug}`, `/en/projects/${slug}`])]) {
    test(path, async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      const width = await page.evaluate(() =>
        Math.max(window.innerWidth, document.documentElement.scrollWidth));
      expect(width).toBeLessThanOrEqual(390);
    });
  }
});

test.describe('stars on a phone', () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, contextOptions: { reducedMotion: 'reduce' } });

  /** The top 300 rows of the canvas, which a height change at the bottom must not touch. */
  const sky = (page: Page) => page.locator('#constellation-canvas').evaluate((c: HTMLCanvasElement) => {
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, 300).data;
    return data.reduce((hash, value) => (Math.imul(hash, 31) + value) | 0, 0);
  });

  test('stay in place when the address bar changes the height', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const before = await sky(page);

    await page.setViewportSize({ width: 390, height: 756 });
    await page.waitForTimeout(500);
    await expect.poll(() => page.locator('#constellation-canvas').evaluate((c) => c.clientHeight)).toBe(756);
    expect(await sky(page)).toBe(before);
  });
});

test.describe('images', () => {
  test('are resized at build time and served with the site', async ({ page }) => {
    for (const path of ['/', '/projects', '/projects/project-1']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const images = await page.locator('img[srcset]').evaluateAll((els) => els.map((el) => ({
        src: el.getAttribute('src')!, width: el.getAttribute('width'), height: el.getAttribute('height'),
      })));
      expect(images.length, path).toBeGreaterThan(0);
      for (const image of images) {
        expect(image.src, path).toMatch(/^\/_astro\//);
        expect(Number(image.width) * Number(image.height), path).toBeGreaterThan(0);
      }
    }
  });

  test('the main image of a project loads first, images in its text later', async ({ page }) => {
    await page.goto('/projects/project-1');
    await expect(page.locator('img[fetchpriority="high"]')).toHaveCount(1);
    await expect(page.locator('img[fetchpriority="high"]')).toHaveAttribute('loading', 'eager');
    await expect(page.locator('.theme-wrapper img[src$="/image.svg"]')).toHaveAttribute('loading', 'lazy');
  });

  for (const path of ['/', '/projects', '/projects/project-1']) {
    test(`the layout does not shift on ${path}`, async ({ page }) => {
      await page.addInitScript(() => {
        (window as any).__cls = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as any[]) {
            if (!entry.hadRecentInput) (window as any).__cls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      await settle(page);
      expect(await page.evaluate(() => (window as any).__cls)).toBeLessThan(0.1);
    });
  }
});

// Known findings. Remove `test.fail` in the plan that fixes each one.
test.describe('WordPress data', () => {
  test('a title containing </script> does not break the terminal', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('http://127.0.0.1:4602/', { waitUntil: 'networkidle' });
    expect(errors).toEqual([]);
  });

  test('special characters in titles are decoded', async ({ page }) => {
    const title = 'Tom & Jerry’s App – v2';
    await page.goto('/projects/ampersand-apostrophe');
    await expect(page).toHaveTitle(new RegExp(title));
    await expect(page.locator('h1:visible')).toContainText(title);
    await page.goto('/projects');
    await expect(page.locator('.block-title', { hasText: title })).toBeAttached();
    await page.goto('/');
    await expect(page.locator('.proj-title', { hasText: title })).toBeAttached();
  });

  test('a decoded "<" in a title is shown as text in the terminal', async ({ page }) => {
    await page.goto('http://127.0.0.1:4602/');
    const data = await page.locator('#terminal-data').textContent();
    expect(JSON.parse(data!).projects.map((p: { title: string }) => p.title))
      .toContain('Encoded </script> Title');
    const input = page.locator('#terminal-input');
    await input.fill('projects');
    await input.press('Enter');
    await expect(page.locator('#terminal-history')).toContainText('Encoded </script> Title');
  });

  test('scripts in project content are removed', async ({ page }) => {
    await page.goto('/projects/project-1');
    await expect(page.locator('.theme-wrapper [onerror]')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).__injected)).toBeUndefined();
  });

  test('javascript: links are dropped', async ({ page }) => {
    await page.goto('/projects/javascript-link');
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
  });
});

test.describe('legal pages show the same German text with and without JavaScript', () => {
  for (const path of ['/impressum', '/datenschutz']) {
    test(path, async ({ browser, baseURL }) => {
      const read = async (javaScriptEnabled: boolean) => {
        const context = await browser.newContext({ baseURL, javaScriptEnabled, locale: 'de-DE' });
        const page = await context.newPage();
        await page.goto(path, { waitUntil: 'networkidle' });
        const text = await page.locator('.legal-page').innerText();
        await context.close();
        return text;
      };
      const withoutScript = await read(false);
      expect(withoutScript).not.toMatch(/TMG|RStV/);
      expect(await read(true)).toBe(withoutScript);
    });
  }
});

test('the footer states facts about the build', async ({ page }) => {
  await page.goto('/impressum');
  const footer = page.locator('.status-bar');
  await expect(footer).toContainText(/\d{4}-\d{2}-\d{2}/);
  await expect(footer).not.toContainText(/0KB|14ms/);
});

test.describe('hero', () => {
  for (const [width, height] of [[1440, 900], [390, 700]]) {
    test(`message and buttons at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/', { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeInViewport();
      const copy = page.locator('#hero-copy');
      await expect(copy.getByRole('link')).toHaveCount(2);
      await expect(copy.locator('a[href^="mailto:"]')).toBeInViewport();

      // Scrolled past the first 10%, the text and its links are gone.
      await page.mouse.wheel(0, height * 0.6);
      await expect(copy).toBeHidden();
    });
  }
});

test.describe('metadata', () => {
  const meta = (page: Page, name: string) =>
    page.locator(`meta[name="${name}"], meta[property="${name}"]`).getAttribute('content');

  for (const path of ['/', '/projects/', '/impressum/', '/datenschutz/', '/en/', '/en/projects/', '/en/impressum/', '/en/datenschutz/']) {
    test(path, async ({ page }) => {
      await page.goto(path);
      const description = (await meta(page, 'description'))!;
      expect(description.length).toBeGreaterThanOrEqual(140);
      expect(description.length).toBeLessThanOrEqual(160);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://pro-grammer.dev${path}`);
      expect(await meta(page, 'og:image'))
        .toBe(`https://pro-grammer.dev/og-image${path.startsWith('/en/') ? '-en' : ''}.png`);
      await expect(page.locator('meta[name="generator"]')).toHaveCount(0);
    });
  }

  test('a project uses its own text and image', async ({ page }) => {
    await page.goto('/projects/project-1/');
    expect(await meta(page, 'og:description')).toBe('Short description of project 6.');
    expect(await meta(page, 'og:image')).toContain('/image.png');
  });

  test('the 404 page is not indexed', async ({ page }) => {
    await page.goto('/does-not-exist');
    expect(await meta(page, 'robots')).toBe('noindex');
  });
});

test.describe('discoverability', () => {
  test('the sitemap lists every project and robots.txt links to it', async ({ request }) => {
    expect(await (await request.get('/robots.txt')).text()).toContain('https://pro-grammer.dev/sitemap-index.xml');
    expect((await request.get('/sitemap-index.xml')).ok()).toBe(true);
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    for (const slug of SLUGS) expect(sitemap).toContain(`https://pro-grammer.dev/projects/${slug}/`);
    expect(sitemap).not.toContain('404');
  });

  const jsonLd = async (page: Page) =>
    JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);

  test('home and projects carry structured data', async ({ page }) => {
    await page.goto('/');
    expect((await jsonLd(page))['@type']).toBe('ProfessionalService');
    await page.goto('/projects/script-title');
    expect((await jsonLd(page)).name).toBe('Break Out');
    await page.goto('/projects/encoded-script-title');
    expect((await jsonLd(page)).name).toBe('Encoded </script> Title');
  });

  test('the bento section has a heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#leistungen h2')).toHaveCount(1);
  });
});

test('every linked icon and preview image exists', async ({ page, request }) => {
  await page.goto('/');
  const links = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')!));
  for (const path of [...links, '/og-image.png', '/og-image-en.png']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test('the bento tabs and arrows work with the keyboard', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const tab = (i: number) => page.locator(`#sb-cat-${i}`);
  await tab(0).focus();

  for (const [key, index] of [['ArrowRight', 1], ['End', 3], ['ArrowRight', 0], ['ArrowLeft', 3], ['Home', 0]] as const) {
    await page.keyboard.press(key);
    await expect(tab(index)).toBeFocused();
    await expect(tab(index)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#sb-bento-container')).toHaveAttribute('aria-labelledby', `sb-cat-${index}`);
    await settle(page);
  }

  await page.locator('#sb-arrow-right').press('Enter');
  await expect(tab(1)).toHaveAttribute('aria-selected', 'true');
});

test('the first Tab reaches the skip link, which moves focus to the content', async ({ page }) => {
  await page.goto('/impressum', { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await expect(page.locator('.skip-link')).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#inhalt')).toBeFocused();
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the hero is a still picture', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const capture = () => page.locator('#constellation-canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
    await page.mouse.move(400, 300);
    const first = await capture();
    await page.waitForTimeout(600);
    expect(await capture()).toBe(first);
    expect(first.length).toBeGreaterThan(20_000); // not blank
    // Lenis marks the root element while it runs.
    await expect(page.locator('html')).not.toHaveClass(/(^| )lenis( |$)/);
  });

  test('the bento still switches', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('#sb-cat-2').click();
    await expect(page.locator('#sb-bento-container')).toHaveClass(/layout-2/);
    await expect(page.locator('#sb-orbit-0 .topic-content[data-step="2"]')).toBeVisible();
  });

  test('project cards are in place without scrolling', async ({ page }) => {
    await page.goto('/projects', { waitUntil: 'networkidle' });
    for (const block of await page.locator('.tetris-block').all()) {
      await expect(block).toHaveCSS('opacity', '1');
      await expect(block).toHaveCSS('transform', 'none');
    }
  });

  test('nothing animates endlessly', async ({ page }) => {
    for (const path of ['/', '/projects/project-1']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      const endless = await page.evaluate(() => document.getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length);
      expect(endless, path).toBe(0);
    }
  });
});

test.describe('axe finds no contrast or name errors', () => {
  // Reduced motion shows everything at once, without half-faded elements.
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  const check = async (page: Page) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    return violations.flatMap((v) => v.nodes.map((n) => `${v.id} | ${n.target.join(' ')} | ${n.any[0]?.message ?? ''}`));
  };

  for (const path of ['/', '/projects', '/projects/project-1', '/en/', '/en/projects', '/en/projects/project-1']) {
    test(path, async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(await check(page)).toEqual([]);
    });
  }

  test('every bento tab', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const step of [1, 2, 3]) {
      await page.locator(`#sb-cat-${step}`).click();
      await settle(page);
      expect(await check(page), `tab ${step}`).toEqual([]);
    }
  });
});
