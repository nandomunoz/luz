// @ts-check
/**
 * The visit count of the published site (apps/site/analytics.js, owner decision L-04): Cloudflare's script loads on
 * luzds.com only, and only after the visitor agrees. The pages come from the dev server under the name of the
 * published site, and nothing leaves the machine: every other host is answered here.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

import { idle } from './helpers/settle.js';

const SITE = 'https://luzds.com';
const BEACON = 'https://static.cloudflareinsights.com/beacon.min.js';
const KEY = 'luz-consent';
const BAND = '#site-consent';
const PAGES = ['/', '/es/', '/ar/', '/catalog/', '/docs/', '/es/docs/components/button/'];

test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, 'needs JavaScript');

/** Serve luzds.com from the dev server; returns the requests to any other host. */
async function publish(page, baseURL) {
  const outside = [];
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === 'localhost' || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    if (url.origin === SITE) return route.fulfill({ response: await route.fetch({ url: baseURL + url.pathname + url.search }) });
    outside.push(url.href);
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  return outside;
}
const seed = (page, record) => page.addInitScript(([k, v]) => {
  if (!localStorage.getItem(k)) localStorage.setItem(k, v);
}, [KEY, JSON.stringify({ version: 1, expires: Date.now() + 864e5, ...record })]);
const beacons = (page) => page.locator('script[data-cf-beacon]');

for (const route of PAGES) {
  test(`${route}: asks first, loads nothing from outside, and counts only after a yes`, async ({ page, baseURL }) => {
    const outside = await publish(page, baseURL);
    await page.goto(SITE + route);
    // The first page of a cold dev server is slow to serve its modules
    await expect(page.locator(BAND)).toBeVisible({ timeout: 20_000 });
    expect(await page.evaluate(() => document.querySelector('.luz-skip-link')?.nextElementSibling?.localName)).toBe('luz-cookie-consent');
    await idle(page);
    expect(outside).toEqual([]);

    await page.click(`${BAND} button[value="all"]`);
    await expect(page.locator(`${BAND} [data-luz-consent-done]`)).toBeVisible();
    await expect(beacons(page)).toHaveCount(1);
    await expect.poll(() => outside).toEqual([BEACON]);
    expect(await beacons(page).evaluate((el) => ({ type: el.getAttribute('type'), data: JSON.parse(el.getAttribute('data-cf-beacon') ?? '') })))
      .toEqual({ type: 'module', data: { token: '6a9eb75eebac4a7d97f73a1abfb4344c' } });
  });
}

for (const route of ['/', '/docs/components/button/']) {
  for (const width of [640, 1000, 1280]) {
    test(`${route}: in a window ${width} px wide and 440 px tall the question is at the top of the page, over nothing`, async ({ page, baseURL }) => {
      await publish(page, baseURL);
      await page.setViewportSize({ width, height: 440 });
      await page.goto(SITE + route);
      await expect(page.locator(BAND)).toBeVisible();
      await expect(page.locator(BAND)).toBeInViewport();
      const [band, header] = await page.evaluate((s) => [s, '.site-header'].map((q) => document.querySelector(q)?.getBoundingClientRect().toJSON()), BAND);
      expect(band.top).toBe(0);
      expect(band.width).toBe(width);
      expect(header.top).toBeGreaterThanOrEqual(band.bottom - 1);
    });
  }
}

test('a no is kept: nothing loads, then or on the next page, and it is not asked again', async ({ page, baseURL }) => {
  const outside = await publish(page, baseURL);
  await page.goto(`${SITE}/`);
  await page.click(`${BAND} button[value="none"]`);
  await page.goto(`${SITE}/docs/`);
  await idle(page);
  await expect(page.locator(BAND)).toBeHidden();
  expect(outside).toEqual([]);
});

test('a stored yes counts without asking; withdrawn on the privacy page, the next page loads nothing', async ({ page, baseURL }) => {
  const outside = await publish(page, baseURL);
  await seed(page, { asked: ['analytics', 'youtube'], granted: ['analytics'] });
  await page.goto(`${SITE}/docs/privacy/`);
  await expect(beacons(page)).toHaveCount(1);
  await expect(page.locator('luz-cookie-consent')).toHaveCount(1);
  await page.click('[data-luz-consent-open]');
  await page.click('luz-cookie-consent button[value="none"]');
  await idle(page);
  outside.length = 0;
  await page.goto(`${SITE}/docs/`);
  await idle(page);
  expect(outside).toEqual([]);
});

test('an old answer about YouTube alone is not an answer about visits, and is kept', async ({ page, baseURL }) => {
  await publish(page, baseURL);
  await seed(page, { asked: ['youtube'], granted: ['youtube'] });
  await page.goto(`${SITE}/docs/`);
  await expect(page.locator(BAND)).toBeVisible();
  await page.click(`${BAND} button[value="none"]`);
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '').granted, KEY)).toEqual(['youtube']);
});

test('the answer to the example of the Cookie consent page is not an answer to the site', async ({ page, baseURL }) => {
  const outside = await publish(page, baseURL);
  await page.goto(`${SITE}/docs/catalog/cookie-consent/`);
  await page.locator('luz-cookie-consent button[value="all"]').first().click();
  await idle(page);
  expect(outside).toEqual([]);
});

test('on any other host (a fork, a preview, the dev server) nothing is asked and nothing loads, even with a yes stored', async ({ page, baseURL }) => {
  const outside = await publish(page, baseURL);
  await seed(page, { asked: ['analytics'], granted: ['analytics'] });
  await page.goto('/');
  await idle(page);
  await expect(page.locator(BAND)).toHaveCount(0);
  await expect(beacons(page)).toHaveCount(0);
  expect(outside).toEqual([]);
});

for (const route of ['/', '/ar/', '/docs/']) {
  for (const mode of ['light', 'dark', 'high-contrast']) {
    test(`${route} in ${mode}: axe finds nothing in the question, and nothing scrolls sideways at 320 px`, async ({ page, baseURL }) => {
      await publish(page, baseURL);
      await page.addInitScript((m) => localStorage.setItem('luz-theme', m), mode);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(SITE + route);
      await expect(page.locator(BAND)).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).include(BAND).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }
}
