// @ts-check
/**
 * .luz-btn--icon: a button whose only content is an icon (components/button.css). A square of the height of its size, named by real
 * text in a .u-sr-only span, in the five variants; `aria-pressed="true"` is a shape (a bar under the icon) and not only a color.
 * tests/fixtures/icon-button.html, no script: runs in 'chromium' and in 'chromium-nojs'.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MODES } from './helpers/design-tokens.js';

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'];

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/icon-button.html');
});

const boxOf = async (locator) => {
  const box = await locator.boundingBox();
  return [Math.round(box.width), Math.round(box.height)];
};
const bar = (locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el, '::after');
    return { content: s.content, line: `${s.borderBottomWidth} ${s.borderBottomStyle}`, color: s.borderBottomColor, text: getComputedStyle(el).color, width: parseFloat(s.width) };
  });

test('is a square of the height of its size: 36, 44 and 56 px, and a link is one too', async ({ page }) => {
  const sizes = page.locator('#sizes > *');
  expect(await boxOf(sizes.nth(0))).toEqual([36, 36]);
  expect(await boxOf(sizes.nth(1))).toEqual([44, 44]);
  expect(await boxOf(sizes.nth(2))).toEqual([56, 56]);
  expect(await boxOf(sizes.nth(3)), 'the link').toEqual([44, 44]);
});

for (const variant of VARIANTS) {
  test(`${variant}: every state keeps the square, and the icon is 16 px and in the middle`, async ({ page }) => {
    for (const button of await page.locator(`#${variant} > button`).all()) {
      expect(await boxOf(button)).toEqual([44, 44]);
      const off = await button.evaluate((el) => {
        const [b, i] = [el, el.querySelector('svg')].map((e) => e.getBoundingClientRect());
        return { size: i.width, x: i.x + i.width / 2 - (b.x + b.width / 2), y: i.y + i.height / 2 - (b.y + b.height / 2) };
      });
      expect(off.size).toBeCloseTo(16, 0);
      expect(Math.abs(off.x)).toBeLessThan(0.6);
      expect(Math.abs(off.y)).toBeLessThan(0.6);
    }
  });

  test(`${variant}: pressed is a bar in the color of the icon; not pressed has none`, async ({ page }) => {
    const on = await bar(page.locator(`#${variant} [aria-pressed="true"]`));
    expect(on.content).toBe('""');
    expect(on.line).toBe('2px solid');
    expect(on.color).toBe(on.text);
    expect(on.width).toBeGreaterThan(12);
    expect((await bar(page.locator(`#${variant} [aria-pressed="false"]`))).content).toBe('none');
  });
}

test('in forced colors the pressed button still has its bar', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const on = await bar(page.locator('#ghost [aria-pressed="true"]'));
  expect(on.line).toBe('2px solid');
  expect(on.color).not.toBe('rgba(0, 0, 0, 0)');
});

test('each button is named by its hidden text, and the keyboard reaches and shows it', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Pin on', exact: true })).toHaveCount(VARIANTS.length);
  const small = page.getByRole('button', { name: 'Small', exact: true });
  await page.locator('#danger [aria-pressed="true"]').focus();
  await page.keyboard.press('Tab');
  await expect(small, 'the disabled one is skipped').toBeFocused();
  expect(await small.evaluate((el) => `${getComputedStyle(el).outlineWidth} ${getComputedStyle(el).outlineStyle}`)).toBe('2px solid');
});

for (const mode of MODES) {
  test(`has no axe violation in ${mode}`, async ({ page, javaScriptEnabled }) => {
    test.skip(javaScriptEnabled === false, 'axe needs JavaScript');
    await page.evaluate((m) => { document.documentElement.dataset.theme = m; }, mode);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([]);
  });
}
