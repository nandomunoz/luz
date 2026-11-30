// @ts-check
/**
 * `.luz-tool` (`components/tool.css` of @luz-ds/catalog; .claude/crear-luz-ai/luz-ai-magic-informe.md, P3, 2026-11-30): the
 * layout of a page that is a tool, the settings and the result. A model wrote one narrow column with half a wide screen empty;
 * `o-split` in core was proposed, and core has no room left under its ceiling, so the layout is a pattern of catalog, with no
 * weight limit. Side by side when both fit, the result taking what is left and the settings about 18rem; one column below,
 * the settings first. Intrinsic: no media query, so it answers to the room it has. A wide table scrolls inside its wrapper,
 * never the page. No script: runs in `chromium` and `chromium-nojs`.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const FIXTURE = '/tests/fixtures/tool.html';
const box = (page, id) => page.locator(`#${id}`).evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const rem = (page) => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));

test.describe('tool', () => {
  test('on a wide screen the settings and the result sit side by side, the result taking what is left', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(FIXTURE);
    const s = await box(page, 'settings');
    const r = await box(page, 'result');
    expect(Math.abs(s.y - r.y)).toBeLessThan(1);
    expect(r.x).toBeGreaterThan(s.x + s.w);
    expect(r.w).toBeGreaterThan(s.w * 2);
    expect(s.w).toBeGreaterThanOrEqual(18 * (await rem(page)) - 1);
    expect(s.w).toBeLessThan(19 * (await rem(page)));
  });

  test('the columns are xl apart, and the rows lg apart once they stack', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(FIXTURE);
    const gaps = await page.locator('#tool').evaluate((el) => [getComputedStyle(el).rowGap, getComputedStyle(el).columnGap]);
    const step = (name) => page.evaluate((n) => { const p = document.createElement('div'); p.style.inlineSize = `var(${n})`; p.style.position = 'absolute'; document.body.append(p); const v = getComputedStyle(p).inlineSize; p.remove(); return v; }, name);
    expect(gaps).toEqual([await step('--luz-space-lg'), await step('--luz-space-xl')]);
  });

  for (const width of [390, 320]) {
    test(`at ${width}px it is one column, the settings first, and the page does not scroll sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(FIXTURE);
      const s = await box(page, 'settings');
      const r = await box(page, 'result');
      expect(r.y).toBeGreaterThanOrEqual(s.y + s.h);
      expect(Math.abs(r.w - s.w)).toBeLessThan(1);
      expect(await sideways(page)).toBe(0);
    });
  }

  test('a long id stays on one line and scrolls inside the table wrapper, never the page', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto(FIXTURE);
    const wrap = await page.locator('#wrap').evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(wrap.scroll).toBeGreaterThan(wrap.client);
    expect(await sideways(page)).toBe(0);
  });

  test('an unlayered reset that zeroes the minimum sizes changes nothing: at 390px it still stacks', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(FIXTURE);
    await page.addStyleTag({ content: 'main, section, div, form { min-width: 0; }' });
    const s = await box(page, 'settings');
    const r = await box(page, 'result');
    expect(r.y).toBeGreaterThanOrEqual(s.y + s.h);
    expect(Math.abs(r.w - s.w)).toBeLessThan(1);
  });

  test('has no axe violation', async ({ page }) => {
    await page.goto(FIXTURE);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
