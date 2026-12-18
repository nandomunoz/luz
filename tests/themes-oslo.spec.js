// @ts-check
/**
 * The page of the theme oslo in the docs (/docs/themes/oslo/): six specimens, three modes for each of the two tones, each
 * naming its own theme, tone and mode, so each is oslo whatever the color mode of the page is. initSpecimenTheme() of
 * apps/docs/reference.js gives the other specimens of the docs the page's mode (they follow it), and leaves alone one that
 * names a theme of its own: a mode name is not a theme, a specimen with data-theme="dark" still follows.
 * The figures of the page are tests/docs-themes.test.js; with no script, tests/oslo-theme-nojs.spec.js.
 */
import { test, expect } from '@playwright/test';
import { resolveThemeColor } from './helpers/design-tokens.js';

test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, 'needs JavaScript');

const PAGE = '/docs/themes/oslo/';
const SPECIMEN = '[data-docs-specimen][data-theme="oslo"]';
const TOKENS = ['--luz-surface-page', '--luz-brand-fill', '--luz-sidebar-bg', '--luz-text-primary'];

const expected = (tone, mode, name) => resolveThemeColor('oslo', tone, mode, name).toLowerCase();
/** A colour as the browser spells a custom property on a zone: rgb(r, g, b) for a hex value, whichever way it was written. */
const spelled = (value) => {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)?.[1];
  if (!hex) return value;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return 'rgb(' + [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(', ') + ')';
};
const tokenOf = (el, name) => el.evaluate((node, n) => getComputedStyle(node).getPropertyValue(n).trim().toLowerCase(), name);

async function expectSpecimens(page) {
  const specimens = page.locator(SPECIMEN);
  await expect(specimens).toHaveCount(6);
  for (const el of await specimens.all()) {
    const tone = (await el.getAttribute('data-tone')) ?? 'azul';
    const mode = (await el.getAttribute('data-mode')) ?? 'light';
    for (const name of TOKENS) expect(spelled(await tokenOf(el, name)), tone + ' ' + mode + ' ' + name).toBe(spelled(expected(tone, mode, name)));
  }
}

test.describe('the specimens', () => {
  test('are six, and each has the colours of its own tone and mode', async ({ page }) => {
    await page.goto(PAGE);
    await expectSpecimens(page);
  });

  test('keep their own theme when the page changes its mode: the page in dark, in high contrast, and back', async ({ page }) => {
    await page.goto(PAGE);
    for (const mode of ['dark', 'high-contrast', 'light']) {
      await page.evaluate((m) => { document.documentElement.setAttribute('data-theme', m); document.documentElement.setAttribute('data-mode', m); }, mode);
      // initSpecimenTheme() runs on the change: give it the frame it needs
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      for (const el of await page.locator(SPECIMEN).all()) expect(await el.getAttribute('data-theme'), 'the page is ' + mode).toBe('oslo');
      await expectSpecimens(page);
    }
  });

  test('keep data-tone and data-mode too: the page changing its mode touches none of the six', async ({ page }) => {
    await page.goto(PAGE);
    const before = await page.locator(SPECIMEN).evaluateAll((els) => els.map((el) => el.getAttribute('data-tone') + '/' + el.getAttribute('data-mode')));
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const after = await page.locator(SPECIMEN).evaluateAll((els) => els.map((el) => el.getAttribute('data-tone') + '/' + el.getAttribute('data-mode')));
    expect(after).toEqual(before);
    expect(before).toEqual(['azul/light', 'azul/dark', 'azul/high-contrast', 'granate/light', 'granate/dark', 'granate/high-contrast']);
  });
});

test.describe('initSpecimenTheme', () => {
  test('still gives a specimen that names a mode the mode of the page, and leaves alone one that names a theme', async ({ page }) => {
    // Any page of the docs runs it: a specimen is one element with data-docs-specimen
    await page.goto('/docs/components/button/');
    await page.evaluate(() => {
      for (const [id, theme] of [['mode-specimen', 'light'], ['own-specimen', 'oslo']]) {
        const el = document.createElement('div');
        el.id = id;
        el.setAttribute('data-docs-specimen', '');
        el.setAttribute('data-theme', theme);
        document.body.append(el);
      }
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    // The one that names a mode follows the page
    await expect(page.locator('#mode-specimen')).toHaveAttribute('data-theme', 'dark');
    // The one that names a theme of its own keeps it
    await expect(page.locator('#own-specimen')).toHaveAttribute('data-theme', 'oslo');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'high-contrast'));
    await expect(page.locator('#mode-specimen')).toHaveAttribute('data-theme', 'high-contrast');
    await expect(page.locator('#own-specimen')).toHaveAttribute('data-theme', 'oslo');
  });

  test('on another page of the docs, a specimen follows the mode of the page as it always did', async ({ page }) => {
    await page.goto('/docs/components/button/');
    const specimen = page.locator('[data-docs-specimen]').first();
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await expect(specimen).toHaveAttribute('data-theme', 'dark');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await expect(specimen).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('the page', () => {
  test('is in Vejer with oslo.css linked: the page itself keeps the look of the docs, and only the specimens are oslo', async ({ page }) => {
    await page.goto(PAGE);
    const sheets = await page.evaluate(() => [...document.styleSheets].map((s) => s.href ?? ''));
    expect(sheets.some((href) => href.includes('/packages/tokens/dist/themes/oslo.css')), 'oslo.css is linked').toBe(true);
    const root = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--luz-surface-page').trim().toLowerCase());
    expect(spelled(root), 'the page is not in oslo').not.toBe(spelled(expected('azul', 'light', '--luz-surface-page')));
    expect(await page.locator('html').getAttribute('data-theme')).not.toBe('oslo');
  });
});
