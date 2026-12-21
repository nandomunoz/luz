// @ts-check
/**
 * The sheen of oslo in a browser: the primary button (with its class and bare) and the sidebar of catalog draw a
 * gradient over their colour in light and dark, of both tones; high contrast and Vejer stay flat; hover changes
 * the colour under the sheen and keeps it. The tokens and their contrast: tests/oslo-sheen.test.js.
 */
import { test, expect } from '@playwright/test';
import { resolveThemeColor } from './helpers/design-tokens.js';

const URL = '/tests/fixtures/oslo-sheen.html';
const PARTS = { primary: '.luz-btn--primary', bare: 'button:not([class])', sidebar: '.luz-sidebar' };
const style = (locator, prop) => locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
/** #rrggbb as getComputedStyle writes it */
const rgbOf = (value) => {
  const h = value.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return 'rgb(' + [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(', ') + ')';
};

for (const [tone, data] of [['azul', null], ['granate', 'granate']]) {
  for (const mode of ['light', 'dark']) {
    test(tone + ', ' + mode + ': the primary button, the bare button and the sidebar draw a gradient over their colour', async ({ page }) => {
      await page.goto(URL);
      const section = page.locator('#' + tone + '-' + mode);
      for (const [part, selector] of Object.entries(PARTS)) expect(await style(section.locator(selector), 'background-image'), part).toMatch(/^linear-gradient\(/);
      expect(await style(section.locator(PARTS.primary), 'background-color')).toBe(rgbOf(resolveThemeColor('oslo', data, mode, '--luz-brand-fill')));
      expect(await style(section.locator(PARTS.sidebar), 'background-color')).toBe(rgbOf(resolveThemeColor('oslo', data, mode, '--luz-sidebar-bg')));
    });
  }

  test(tone + ', high contrast: flat, no gradient', async ({ page }) => {
    await page.goto(URL);
    const section = page.locator('#' + tone + '-high-contrast');
    for (const [part, selector] of Object.entries(PARTS)) expect(await style(section.locator(selector), 'background-image'), part).toBe('none');
  });
}

test('Vejer, the page with no theme: flat, no gradient', async ({ page }) => {
  await page.goto(URL);
  const section = page.locator('#vejer');
  for (const [part, selector] of Object.entries(PARTS)) expect(await style(section.locator(selector), 'background-image'), part).toBe('none');
});

test('hover changes the colour under the sheen and keeps the sheen', async ({ page }) => {
  await page.goto(URL);
  const button = page.locator('#azul-light ' + PARTS.primary);
  await button.hover();
  await expect.poll(() => style(button, 'background-color')).toBe(rgbOf(resolveThemeColor('oslo', null, 'light', '--luz-brand-fill-hover')));
  expect(await style(button, 'background-image')).toMatch(/^linear-gradient\(/);
});
