// @ts-check
/**
 * The page of Vejer in the docs (/docs/themes/vejer/): three specimens, one for each color mode, each naming its mode as
 * its theme and pinned with data-docs-pin. initSpecimenTheme() of apps/docs/reference.js gives the other specimens the
 * mode of the page (a mode name is not a theme, so they follow it); a pinned one keeps its own, so the page shows light,
 * dark and high contrast side by side whatever mode the reader has. The figures are tests/docs-themes.test.js.
 */
import { test, expect } from '@playwright/test';
import { MODES, resolveColor } from './helpers/design-tokens.js';

test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, 'needs JavaScript');

const PAGE = '/docs/themes/vejer/';
const SPECIMEN = '[data-docs-specimen][data-docs-pin]';
const TOKENS = ['surface-page', 'brand-fill', 'text-primary'];

const spelled = (value) => {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)?.[1];
  if (!hex) return value;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return 'rgb(' + [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(', ') + ')';
};

async function expectSpecimens(page) {
  const specimens = page.locator(SPECIMEN);
  await expect(specimens).toHaveCount(3);
  const modes = await specimens.evaluateAll((els) => els.map((el) => el.getAttribute('data-theme')));
  expect(modes).toEqual(MODES);
  for (const el of await specimens.all()) {
    const mode = /** @type {string} */ (await el.getAttribute('data-theme'));
    for (const name of TOKENS) {
      const got = await el.evaluate((node, n) => getComputedStyle(node).getPropertyValue('--luz-' + n).trim().toLowerCase(), name);
      expect(spelled(got), mode + ' ' + name).toBe(spelled(resolveColor(mode, name).toLowerCase()));
    }
  }
}

test.describe('the specimens', () => {
  test('are three, each with the colours of its own mode', async ({ page }) => {
    await page.goto(PAGE);
    await expectSpecimens(page);
  });

  test('keep their own mode when the page changes its own: dark, high contrast and back', async ({ page }) => {
    await page.goto(PAGE);
    for (const mode of ['dark', 'high-contrast', 'light']) {
      await page.evaluate((m) => { document.documentElement.setAttribute('data-theme', m); document.documentElement.setAttribute('data-mode', m); }, mode);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await expectSpecimens(page);
    }
  });

  test('a specimen of any other page still follows the page: the pin is only where the markup asks for it', async ({ page }) => {
    await page.goto('/docs/components/button/');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const themes = await page.locator('[data-docs-specimen]').evaluateAll((els) => els.map((el) => el.getAttribute('data-theme')));
    expect(themes.length).toBeGreaterThan(0);
    expect(new Set(themes)).toEqual(new Set(['dark']));
  });
});
