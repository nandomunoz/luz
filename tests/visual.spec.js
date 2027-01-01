// @ts-check
/**
 * LUZ — visual regression of the component demos.
 * Every `[data-docs-specimen]` of a component page, and of the four pages that
 * came from core to catalog in F7 (navbar, sidebar, terminal, timeline, at
 * /docs/catalog/<slug>/) and of the four charts that came on 2026-11-03 (bar-list, column-chart,
 * stacked-bar, heat-map; their references keep the names `<slug>-<theme>`), in
 * light, dark and high contrast, compared with the PNG kept in `visual.spec.js-snapshots/`.
 *
 * Chromium on Linux only: text is drawn by the system's fonts (LUZ ships the
 * system stacks), so a snapshot is valid on the machine image that made it.
 * Other projects and systems skip. The tolerance is set in
 * playwright.config.js (expect.toHaveScreenshot).
 *
 * The player is left out: its video frame and its controls depend on media
 * loading. Site patterns are not covered yet.
 *
 * Update after an intended change:
 *   pnpm exec playwright test tests/visual.spec.js --project=chromium --update-snapshots
 * then look at the changed PNGs in the diff before you commit them.
 */
import { test, expect } from '@playwright/test';
import { site } from './helpers/docs-site.js';
import { idle } from './helpers/settle.js';

const THEMES = ['light', 'dark', 'high-contrast'];
const SKIP = new Set(['/docs/components/player/']);

/** Catalog's pages that were core's components (F7, then the four charts): they stay in the regression, with the same snapshot names. */
const MOVED = new Set(['/docs/catalog/navbar/', '/docs/catalog/sidebar/', '/docs/catalog/terminal/', '/docs/catalog/timeline/', '/docs/catalog/bar-list/', '/docs/catalog/column-chart/', '/docs/catalog/stacked-bar/', '/docs/catalog/heat-map/']);

const pages = site.pages
  .filter((p) => (p.meta.area === 'components' || MOVED.has(p.route)) && p.body.includes('data-docs-specimen') && !SKIP.has(p.route))
  .map((p) => p.route)
  .sort();

test.describe('visual regression of the component demos', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'snapshots are Chromium only');
  test.skip(process.platform !== 'linux', 'snapshots are made on Linux');

  for (const route of pages) {
    const slug = route.split('/').filter(Boolean).pop();
    for (const theme of THEMES) {
      test(`${slug} in ${theme}`, async ({ page }) => {
        await page.goto(route);
        await idle(page);
        await page.evaluate((t) => {
          document.documentElement.dataset.theme = t;
        }, theme);
        // The notice "Not on npm yet" comes and goes with the releases, and its height moves the demo by a part of a pixel
        await page.evaluate(() => document.querySelector('.docs-release')?.remove());
        await page.evaluate(() => document.fonts.ready);
        // Not the Try it preview: it is one button that a variant already covers, and it is hidden without JavaScript
        const specimens = page.locator('[data-docs-specimen]:not(.docs-try__preview)');
        const count = await specimens.count();
        for (let i = 0; i < count; i++) {
          await expect(specimens.nth(i)).toHaveScreenshot(`${slug}-${theme}${count > 1 ? `-${i + 1}` : ''}.png`);
        }
      });
    }
  }
});
