// @ts-check
/**
 * The mixed state of a checkbox (`:indeterminate`), which only a script can set: with .luz-check-item it is the filled box with a dash,
 * never the check mark, also when the box is ticked underneath; the bare checkbox keeps the browser's own dash. In every mode, in
 * forced colors and on paper. A radio of a group with no answer also matches :indeterminate, and must not change.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MODES } from './helpers/design-tokens.js';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/fixtures/checkbox-mixed.html');
  await expect(page.locator('#mixed')).toHaveJSProperty('indeterminate', true);
});

const look = (page, id) =>
  page.locator(`#${id}`).evaluate((el) => {
    const [box, mark] = [getComputedStyle(el), getComputedStyle(el, '::after')];
    return {
      fill: box.backgroundColor, edge: box.borderTopColor,
      content: mark.content, glyph: `${mark.width} ${mark.height} ${mark.borderRightWidth} ${mark.borderBottomWidth} ${mark.transform}`, ink: mark.borderBottomColor,
    };
  });
const DASH = '8px 2px 0px 2px none';

for (const mode of MODES) {
  test(`${mode}: mixed is a filled box with a dash, not a check mark, and axe finds nothing`, async ({ page }) => {
    await page.evaluate((m) => { document.documentElement.dataset.theme = m; }, mode);
    const [off, on, mixed, both] = [await look(page, 'off'), await look(page, 'on'), await look(page, 'mixed'), await look(page, 'mixed-on')];
    expect(off.content).toBe('none');
    expect(mixed.glyph).toBe(DASH);
    expect(on.glyph).not.toBe(DASH);
    expect(both).toEqual(mixed);
    expect(mixed.fill).toBe(on.fill);
    expect(mixed.ink).toBe(on.ink);
    expect(mixed.ink).not.toBe(mixed.fill);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
}

test('the dash is in the middle of the box', async ({ page }) => {
  const at = await page.locator('#mixed').evaluate((el) => {
    const s = getComputedStyle(el, '::after');
    return { x: parseFloat(s.left) + parseFloat(s.width) / 2, y: parseFloat(s.top) + 1, w: el.clientWidth / 2, h: el.clientHeight / 2 };
  });
  expect(at.x).toBeCloseTo(at.w, 1);
  expect(at.y).toBeCloseTo(at.h, 1);
});

test('a radio of a group with no answer is not drawn as mixed', async ({ page }) => {
  expect(await page.locator('#radio').evaluate((el) => el.matches(':indeterminate'))).toBe(true);
  const radio = await look(page, 'radio');
  expect(radio.content).toBe('none');
  expect(radio.fill).toBe((await look(page, 'off')).fill);
});

test('forced colors: system colors, and the dash stays apart from the fill', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const mixed = await look(page, 'mixed');
  expect(mixed.glyph).toBe(DASH);
  expect(mixed.fill).toBe((await look(page, 'on')).fill);
  expect(mixed.ink).not.toBe(mixed.fill);
});

test('on paper the box keeps its edge, so a dash is read as a box', async ({ page }) => {
  await page.emulateMedia({ media: 'print' });
  for (const id of ['on', 'mixed']) {
    const { fill, edge, ink } = await look(page, id);
    expect(edge, `${id}: the edge`).not.toBe(fill);
    expect(ink, `${id}: the mark`).not.toBe(fill);
  }
});

test('the bare checkbox draws its own: off, on and mixed are three pictures', async ({ page }) => {
  const shots = [];
  for (const id of ['bare-off', 'bare-on', 'bare-mixed']) shots.push((await page.locator(`#${id}`).screenshot()).toString('base64'));
  expect(new Set(shots).size).toBe(3);
});

test('Space on a mixed box ticks it, and it is announced as mixed before', async ({ page }) => {
  const box = page.locator('#mixed');
  await expect(page.locator('main')).toMatchAriaSnapshot('- checkbox "Mixed" [checked=mixed]');
  await box.focus();
  await page.keyboard.press('Space');
  await expect(box).toHaveJSProperty('indeterminate', false);
  await expect(box).toBeChecked();
});
