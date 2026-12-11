// @ts-check
/**
 * The theme oslo with JavaScript: <luz-theme-mode> and the boot script of core write data-mode on <html> and leave the
 * theme (data-theme="oslo") and the tone (data-tone) the page names, so the page keeps its look and changes its mode.
 * The values are read from packages/tokens/src/themes/oslo.css by tests/helpers/design-tokens.js. Without the script:
 * tests/oslo-theme-nojs.spec.js. The docs page of the theme: tests/themes-oslo.spec.js.
 */
import { test, expect } from '@playwright/test';
import { resolveThemeColor } from './helpers/design-tokens.js';

test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, 'needs JavaScript');

const FIXTURES = { azul: '/tests/fixtures/theme-mode-oslo.html', granate: '/tests/fixtures/theme-mode-oslo-granate.html' };
const BUTTON = 'luz-theme-mode .luz-theme-mode__button';
const KEY = 'luz-theme';
const TOKENS = ['--luz-surface-page', '--luz-brand-fill', '--luz-text-primary', '--luz-sidebar-bg'];

const attr = (page, name) => page.evaluate((n) => document.documentElement.getAttribute(n), name);
const token = (page, name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase(), name);
const expected = (tone, mode, name) => resolveThemeColor('oslo', tone, mode, name).toLowerCase();

async function expectLook(page, tone, mode) {
  await expect.poll(() => attr(page, 'data-mode'), tone + ' ' + mode).toBe(mode);
  expect(await attr(page, 'data-theme'), 'the theme is the page\'s, not the mode\'s').toBe('oslo');
  expect(await attr(page, 'data-tone'), 'the tone is the page\'s').toBe(tone === 'azul' ? null : tone);
  for (const name of TOKENS) expect(await token(page, name), tone + ' ' + mode + ' ' + name).toBe(expected(tone, mode, name));
}

for (const [tone, url] of Object.entries(FIXTURES)) {
  test.describe(tone, () => {
    test('the button steps through Auto, light, dark and high contrast, and the page keeps oslo and its tone', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light', contrast: 'no-preference' });
      await page.goto(url);
      await expect(page.locator(BUTTON)).toBeVisible();
      await expectLook(page, tone, 'light');
      // Auto > light > dark > high contrast
      await page.locator(BUTTON).click();
      await expectLook(page, tone, 'light');
      await page.locator(BUTTON).click();
      await expectLook(page, tone, 'dark');
      await page.locator(BUTTON).click();
      await expectLook(page, tone, 'high-contrast');
      expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('high-contrast');
    });

    test('Auto follows the system: a dark system is the dark page of the tone, before any click', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark', contrast: 'no-preference' });
      await page.goto(url);
      await expectLook(page, tone, 'dark');
    });

    test('Auto follows the contrast the system asks for: more contrast is the high contrast of the theme', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light', contrast: 'more' });
      await page.goto(url);
      await expectLook(page, tone, 'high-contrast');
    });

    test('the boot script paints the mode that was stored, on the first load, and keeps the theme and the tone', async ({ page }) => {
      await page.addInitScript((k) => localStorage.setItem(k, 'dark'), KEY);
      await page.goto(url);
      await expectLook(page, tone, 'dark');
      await page.reload();
      await expectLook(page, tone, 'dark');
    });
  });
}
