// @ts-check
/**
 * A tooltip is never lost under the page or outside the window (/docs/components/tooltip/). It sits at the top
 * of the scale of layers (--luz-z-toast), so a sticky sidebar or bar beside its control does not paint over it; and where the
 * browser has anchor positioning it is centred on its control in a way the browser sees, so a control near the edge of the window
 * does not push half the tip off the screen. The page of the component is the specimen: its button sits next to the sidebar at
 * 1280 px and at the edge of the window on a phone. It is CSS only.
 */
import { test, expect } from '@playwright/test';

const ROUTE = '/docs/components/tooltip/';
const BUTTON = '.docs-demo__stage--tooltip .luz-tooltip button';
const TIP = '.docs-demo__stage--tooltip .luz-tooltip__text';

/** Show the tip of the demo and measure it: its box, what is painted at three points of its middle line, and its layer. */
async function show(page, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(ROUTE);
  await page.locator(BUTTON).focus();
  await expect(page.locator(TIP)).toBeVisible();
  // the fade is the fast duration: wait for the end of it
  await expect.poll(() => page.locator(TIP).evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  return page.locator(TIP).evaluate((tip) => {
    const r = tip.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const painted = [r.left + 2, r.left + r.width / 2, r.right - 2].map((x) => {
      const el = document.elementFromPoint(x, y);
      return { x, inTip: !!el && tip.contains(el), what: el ? `${el.tagName.toLowerCase()}.${el.className}` : 'nothing (outside the window)' };
    });
    return { left: r.left, right: r.right, viewport: document.documentElement.clientWidth, painted, zIndex: getComputedStyle(tip).zIndex };
  });
}

test.describe('the tooltip of the component page', () => {
  test('is on the top layer of the scale: its z-index is --luz-z-toast', async ({ page }) => {
    const tip = await show(page, 1280);
    const toast = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.position = 'absolute';
      probe.style.zIndex = 'var(--luz-z-toast)';
      document.body.append(probe);
      const z = getComputedStyle(probe).zIndex;
      probe.remove();
      return z;
    });
    expect(Number(toast), 'the token is a number').toBeGreaterThan(0);
    expect(tip.zIndex).toBe(toast);
  });

  for (const width of [1280, 768, 360]) {
    test(`at ${width} px its left edge is inside the window and nothing paints over it`, async ({ page }) => {
      const tip = await show(page, width);
      expect(tip.left, 'starts inside the window').toBeGreaterThanOrEqual(0);
      expect(tip.right, 'ends inside the window').toBeLessThanOrEqual(tip.viewport);
      for (const point of tip.painted) expect(point.inTip, `at x=${Math.round(point.x)} the page paints ${point.what}`).toBe(true);
    });
  }
});
