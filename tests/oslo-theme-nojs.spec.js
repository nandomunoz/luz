// @ts-check
/**
 * The theme oslo with JavaScript off (PRINCIPLES.md: JavaScript only enhances). It is a stylesheet of custom properties,
 * so it needs no script at all: the tone is the data-tone of <html> (none: azul), the mode is data-mode or, with none, the
 * checked radio of <luz-theme-mode> (Auto, the first radio, is the light default). The values expected are read from
 * packages/tokens/src/themes/oslo.css by tests/helpers/design-tokens.js, never typed. With the script
 * (tests/oslo-theme.spec.js) the same page follows the mode the script writes.
 *
 * The file turns JavaScript off itself, so it runs the same in both projects.
 */
import { test, expect } from '@playwright/test';
import { MODES, resolveColor, resolveThemeColor, themeScope } from './helpers/design-tokens.js';

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });

const AZUL = '/tests/fixtures/theme-mode-oslo.html';
const GRANATE = '/tests/fixtures/theme-mode-oslo-granate.html';
const TOKENS = ['--luz-surface-page', '--luz-brand-fill', '--luz-text-primary', '--luz-sidebar-bg', '--luz-focus-ring'];

const token = (page, name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase(), name);
const expected = (tone, mode, name) => resolveThemeColor('oslo', tone, mode, name).toLowerCase();
const option = (page, name) => page.locator('.luz-theme-mode__option', { hasText: name });
const rgb = (hex) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return 'rgb(' + [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(', ') + ')';
};
/** A colour as the browser spells a custom property that holds one on a zone: rgb(r, g, b) for a hex value. */
const spelled = (value) => (value.startsWith('#') ? rgb(value) : value);
const RADIO = { light: 'Light', dark: 'Dark', 'high-contrast': 'High contrast' };

for (const [tone, url] of [['azul', AZUL], ['granate', GRANATE]]) {
  test.describe(tone + ' (' + (tone === 'azul' ? 'no data-tone' : 'data-tone="granate"') + ')', () => {
    test('is the light page of the theme with the radio of Auto checked: the tokens are oslo\'s, not Vejer\'s', async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'oslo');
      await expect(page.getByRole('radio', { name: 'Auto' })).toBeChecked();
      for (const name of TOKENS) expect(await token(page, name), tone + ' ' + name).toBe(expected(tone, 'light', name));
      expect(await token(page, '--luz-surface-page'), 'not Vejer\'s page').not.toBe(resolveColor('light', 'surface-page').toLowerCase());
    });

    test('changes the mode with CSS alone: the checked radio picks the block of the tone, in the three modes', async ({ page }) => {
      await page.goto(url);
      for (const mode of [...MODES, 'light']) {
        await option(page, RADIO[mode]).click();
        for (const name of TOKENS) expect(await token(page, name), tone + ' ' + mode + ' ' + name).toBe(expected(tone, mode, name));
      }
      await option(page, 'Dark').click();
      await option(page, 'Auto').click();
      expect(await token(page, '--luz-surface-page'), 'Auto again').toBe(expected(tone, 'light', '--luz-surface-page'));
    });

    test('draws a primary button and a card with the colours of the tone and the mode, with no script', async ({ page }) => {
      await page.goto(url);
      for (const mode of MODES) {
        await option(page, RADIO[mode]).click();
        const button = await page.locator('#primary').evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(button, tone + ' ' + mode + ' button').toBe(rgb(expected(tone, mode, '--luz-brand-fill')));
        const card = await page.locator('#card').evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(card, tone + ' ' + mode + ' card').toBe(rgb(expected(tone, mode, '--luz-surface')));
      }
    });
  });
}

test.describe('the two tones are told apart by the tone alone', () => {
  test('azul and granate have another action colour in every mode, and the same status colours', async ({ page }) => {
    const brand = {};
    for (const [tone, url] of [['azul', AZUL], ['granate', GRANATE]]) {
      await page.goto(url);
      for (const mode of MODES) {
        await option(page, RADIO[mode]).click();
        brand[tone + '/' + mode] = await token(page, '--luz-brand-fill');
        expect(await token(page, '--luz-color-success'), tone + ' ' + mode + ' success').toBe(expected(tone, mode, '--luz-color-success'));
      }
    }
    for (const mode of MODES) expect(brand['azul/' + mode], mode).not.toBe(brand['granate/' + mode]);
    expect(themeScope('oslo', 'granate', 'high-contrast')['--luz-surface-page'], 'high contrast is one page for both tones').toBe(themeScope('oslo', null, 'high-contrast')['--luz-surface-page']);
  });

  test('a data-tone azul written by hand is the page with none', async ({ page }) => {
    await page.goto(GRANATE);
    await page.evaluate(() => document.documentElement.setAttribute('data-tone', 'azul'));
    expect(await token(page, '--luz-brand-fill')).toBe(expected('azul', 'light', '--luz-brand-fill'));
    await page.evaluate(() => document.documentElement.removeAttribute('data-tone'));
    expect(await token(page, '--luz-brand-fill')).toBe(expected('azul', 'light', '--luz-brand-fill'));
  });
});

test.describe('the page of the theme in the docs, with no script', () => {
  test('shows each specimen in its own tone and mode, whatever the page is', async ({ page }) => {
    await page.goto('/docs/themes/oslo/');
    const specimens = page.locator('[data-docs-specimen][data-theme="oslo"]');
    await expect(specimens).toHaveCount(6);
    for (const el of await specimens.all()) {
      const tone = await el.getAttribute('data-tone');
      const mode = await el.getAttribute('data-mode');
      for (const name of ['--luz-surface-page', '--luz-brand-fill', '--luz-sidebar-bg']) {
        const value = await el.evaluate((node, n) => getComputedStyle(node).getPropertyValue(n).trim().toLowerCase(), name);
        expect(spelled(value), tone + ' ' + mode + ' ' + name).toBe(spelled(expected(tone ?? 'azul', mode ?? 'light', name)));
      }
    }
  });
});
