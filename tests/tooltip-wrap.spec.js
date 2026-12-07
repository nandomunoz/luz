// @ts-check
/**
 * The tooltip wraps (analysis 2026-12-07, #261; WCAG 1.4.10 Reflow). A short tip stays on one line, as it always did; a long
 * one wraps to at most 40ch and never reaches past the viewport, at 320 px and when the text is enlarged. It is CSS only, so
 * it runs in chromium and in chromium-nojs.
 */
import { test, expect } from '@playwright/test';

const FIXTURE = '/tests/fixtures/tooltip-wrap.html';

/** Focus a trigger, wait for the tip to show, and read its box and the page's sideways overflow. */
async function show(page, id) {
  await page.locator(`#${id}`).focus();
  await page.waitForTimeout(300);
  return page.evaluate((i) => {
    const tip = document.getElementById(`tip-${i}`);
    const r = tip.getBoundingClientRect();
    const line = parseFloat(getComputedStyle(tip).lineHeight) || parseFloat(getComputedStyle(tip).fontSize) * 1.5;
    return { left: r.left, right: r.right, width: r.width, height: r.height, line, viewport: document.documentElement.clientWidth, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  }, id);
}

test.describe('the tooltip wraps', () => {
  for (const width of [320, 400]) {
    test(`at ${width} px a long tip wraps inside the viewport and does not widen the page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(FIXTURE);
      const tip = await show(page, 'long');
      expect(tip.left, 'starts inside the viewport').toBeGreaterThanOrEqual(0);
      expect(tip.right, 'ends inside the viewport').toBeLessThanOrEqual(tip.viewport);
      expect(tip.height, 'it wraps: more than one line').toBeGreaterThan(tip.line * 2);
      expect(tip.sideways, 'the page does not scroll sideways').toBeLessThanOrEqual(0);
    });
  }

  test('a long tip is at most 40ch wide on a wide screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(FIXTURE);
    const tip = await show(page, 'long');
    // 40ch in the tip's own font, plus its padding and border
    const max = await page.evaluate(() => {
      const tipEl = document.getElementById('tip-long');
      const cs = getComputedStyle(tipEl);
      const probe = document.createElement('span');
      probe.style.cssText = `position: absolute; visibility: hidden; font: ${cs.font}; width: 40ch`;
      document.body.append(probe);
      const ch = probe.getBoundingClientRect().width;
      probe.remove();
      const sides = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((sum, p) => sum + parseFloat(cs[p]), 0);
      return ch + sides;
    });
    expect(tip.width).toBeLessThanOrEqual(max + 1);
    expect(tip.height).toBeGreaterThan(tip.line * 2);
  });

  test('a short tip stays on one line', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(FIXTURE);
    const tip = await show(page, 'short');
    expect(tip.height).toBeLessThan(tip.line * 2);
  });
});
