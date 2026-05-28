import { test, expect, Page, Request } from '@playwright/test';

/** The five core pages plus their expected titles. */
const PAGES = [
  { path: '/index.html', title: 'Aqua-Rex | Electronic Physical Water Conditioner & Salt-Free Scale Control' },
  { path: '/residential.html', title: 'Residential Water Conditioner | Aqua-Rex for Homes' },
  { path: '/commercial.html', title: 'Commercial Water Conditioning | Aqua-Rex for Engineers & Contractors' },
  { path: '/pool.html', title: 'Swimming Pool Scale Control | Aqua-Rex for Pools & Spas' },
  { path: '/technical.html', title: 'Technical Library | Aqua-Rex Specs, Reports & Rep Resources' },
];

/** Ignore a missing favicon.ico (browsers auto-request it). */
function isIgnorableFailure(url: string): boolean {
  return /favicon\.ico(\?|$)/i.test(url);
}

test.describe('Page loads & titles', () => {
  for (const p of PAGES) {
    test(`${p.path} returns 200 and correct title`, async ({ page }) => {
      const resp = await page.goto(p.path, { waitUntil: 'load' });
      expect(resp, `no response for ${p.path}`).not.toBeNull();
      expect(resp!.status(), `status for ${p.path}`).toBe(200);
      await expect(page).toHaveTitle(p.title);
    });
  }
});

test.describe('No console errors or failed requests', () => {
  for (const p of PAGES) {
    test(`${p.path} is clean`, async ({ page }) => {
      const consoleErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => {
        consoleErrors.push(`pageerror: ${err.message}`);
      });
      page.on('requestfailed', (req: Request) => {
        if (!isIgnorableFailure(req.url())) {
          failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`);
        }
      });
      page.on('response', (resp) => {
        const url = resp.url();
        if (resp.status() >= 400 && !isIgnorableFailure(url)) {
          failedRequests.push(`${url} -> HTTP ${resp.status()}`);
        }
      });

      await page.goto(p.path, { waitUntil: 'networkidle' });

      expect(consoleErrors, `console errors on ${p.path}`).toEqual([]);
      expect(failedRequests, `failed requests on ${p.path}`).toEqual([]);
    });
  }
});

test.describe('Every image loads', () => {
  for (const p of PAGES) {
    test(`${p.path} images render`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'load' });
      // Wait for any lazy/async images to settle.
      await page.waitForLoadState('networkidle');

      const broken = await page.$$eval('img', (imgs) =>
        imgs
          .filter((img) => {
            const el = img as HTMLImageElement;
            return !el.complete || el.naturalWidth === 0;
          })
          .map((img) => (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src),
      );

      expect(broken, `broken images on ${p.path}`).toEqual([]);
    });
  }
});

test.describe('Top-nav navigation', () => {
  const links = [
    { name: 'Residential', dest: '/residential.html', title: 'Residential Water Conditioner | Aqua-Rex for Homes' },
    { name: 'Commercial', dest: '/commercial.html', title: 'Commercial Water Conditioning | Aqua-Rex for Engineers & Contractors' },
    { name: 'Swimming Pool', dest: '/pool.html', title: 'Swimming Pool Scale Control | Aqua-Rex for Pools & Spas' },
    { name: 'Technical Library', dest: '/technical.html', title: 'Technical Library | Aqua-Rex Specs, Reports & Rep Resources' },
  ];

  for (const l of links) {
    test(`nav "${l.name}" goes to ${l.dest}`, async ({ page }) => {
      await page.goto('/index.html', { waitUntil: 'load' });
      await page.locator('#menu a', { hasText: l.name }).click();
      await page.waitForLoadState('load');
      expect(new URL(page.url()).pathname).toBe(l.dest);
      await expect(page).toHaveTitle(l.title);
    });
  }
});

test.describe('Homepage comparison & proof gauge', () => {
  test('comparison section and gauge present, gauge reaches 83%', async ({ page }) => {
    await page.goto('/index.html', { waitUntil: 'load' });

    // "Vs. softeners" comparison section.
    const compare = page.locator('#compare');
    await expect(compare).toBeVisible();
    await expect(compare.locator('table')).toBeVisible();
    await expect(compare.locator('th.hl')).toHaveText('Aqua-Rex');

    // 83% proof gauge.
    const gauge = page.locator('#proof .gauge .pct');
    await expect(gauge).toBeAttached();

    // Scroll the proof section into view to trigger the animation.
    await page.locator('#proof').scrollIntoViewIfNeeded();

    // Gauge counts up to its target; wait for it to land on 83%.
    await expect(gauge).toContainText('83', { timeout: 5000 });
    await expect(gauge).toHaveText(/83\s*%/);
  });
});

test.describe('Mobile hamburger menu (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('burger toggles menu open and closed', async ({ page }) => {
    await page.goto('/index.html', { waitUntil: 'load' });

    const burger = page.locator('button#burger');
    const menu = page.locator('#menu');
    await expect(burger).toBeVisible();

    // Initially closed.
    await expect(menu).not.toHaveClass(/\bopen\b/);

    // Open.
    await burger.click();
    await expect(menu).toHaveClass(/\bopen\b/);

    // Close.
    await burger.click();
    await expect(menu).not.toHaveClass(/\bopen\b/);
  });
});

test.describe('Skip-to-content & single main', () => {
  for (const p of PAGES) {
    test(`${p.path} has a.skip -> #main and exactly one main#main`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'load' });

      const skip = page.locator('a.skip');
      await expect(skip).toHaveCount(1);
      await expect(skip).toHaveAttribute('href', '#main');

      await expect(page.locator('main#main')).toHaveCount(1);
    });
  }
});

test.describe('Footer contact details', () => {
  for (const p of PAGES) {
    test(`${p.path} footer shows phone & email`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'load' });
      const footer = page.locator('footer');
      await expect(footer).toContainText('1-702-304-2170');
      await expect(footer).toContainText('sales@aqua-rex.com');
      await expect(footer.locator('a[href="tel:+17023042170"]')).toHaveCount(1);
      await expect(footer.locator('a[href="mailto:sales@aqua-rex.com"]')).toHaveCount(1);
    });
  }
});

test.describe('404 handling', () => {
  test('404.html shows the not-found page', async ({ page }) => {
    await page.goto('/404.html', { waitUntil: 'load' });
    await expect(page).toHaveTitle('Page not found | Aqua-Rex');
    await expect(page.locator('main#main')).toHaveCount(1);
  });

  test('nonexistent path returns a non-200 status', async ({ page }) => {
    const resp = await page.goto('/this-page-does-not-exist-xyz.html', { waitUntil: 'load' });
    expect(resp).not.toBeNull();
    expect(resp!.status()).toBeGreaterThanOrEqual(400);
  });
});

test.describe('Video facades (lite-embed)', () => {
  const VIDEO_PAGES = [
    { path: '/index.html', count: 1 },
    { path: '/residential.html', count: 1 },
    { path: '/commercial.html', count: 1 },
    { path: '/pool.html', count: 1 },
    { path: '/technical.html', count: 2 },
  ];

  for (const p of VIDEO_PAGES) {
    test(`${p.path}: poster loads and click injects YouTube iframe`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'load' });

      const facades = page.locator('.ytlite');
      await expect(facades).toHaveCount(p.count);

      const first = facades.first();
      await expect(first).toHaveAttribute('role', 'button');

      // Poster image is local and actually rendered.
      const posterOk = await first
        .locator('img')
        .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
      expect(posterOk, `poster failed to load on ${p.path}`).toBe(true);

      // No iframe should exist until the user clicks (lazy by design).
      await expect(page.locator('iframe')).toHaveCount(0);

      // Clicking the facade injects the real YouTube player.
      await first.click();
      await expect(
        page.locator('iframe[src*="youtube-nocookie.com/embed"]').first(),
      ).toBeAttached({ timeout: 4000 });
    });
  }
});
