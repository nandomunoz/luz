// @ts-check
/**
 * The chevron of .luz-accordion (DESIGN.md DR-18): every summary of the accordion, with no markup but its text, has the tokens'
 * chevron (--luz-icon-chevron) as its ::after, a mask painted with the text colour at the end of the row. Closed it points to the
 * inline end (to the end of the line: 90deg in right-to-left text, where it points left); open it points down. It replaces the
 * browser's marker, and the two glyphs of the old markup (.luz-accordion__end and .luz-accordion__down) are never shown. A bare
 * details has no class and keeps the browser's marker. It is all CSS, so the fixture has no script and the spec also runs with
 * JavaScript off.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MODES } from './helpers/design-tokens.js';
import { readRow } from './helpers/pixels.js';

const FIXTURE = '/tests/fixtures/accordion-chevron.html';

/** Open the fixture in a colour mode and a direction; motion is reduced so a state is read where the turn ends. */
async function open(page, { mode = 'light', dir = 'ltr', motion = false } = {}) {
  await page.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await page.goto(FIXTURE);
  await page.evaluate(([m, d]) => {
    document.documentElement.dataset.theme = m;
    document.documentElement.dir = d;
  }, [mode, dir]);
}

/** Computed values of `props` (kebab-case) for the element, or for one of its pseudo-elements. */
const read = (page, selector, props, pseudo = null) =>
  page.locator(selector).first().evaluate(
    (el, [list, p]) => {
      const cs = getComputedStyle(el, p);
      return Object.fromEntries(list.map((n) => [n, cs.getPropertyValue(n)]));
    },
    [props, pseudo],
  );

const value = async (page, selector, prop, pseudo = null) => (await read(page, selector, [prop], pseudo))[prop];
const px = (text) => Number.parseFloat(text);

/** What `property: var(--token)` computes to, read on a probe. */
const tokenOf = (page, property, token) =>
  page.evaluate(
    ([prop, name]) => {
      const probe = document.createElement('span');
      probe.style.setProperty(prop, `var(${name})`);
      probe.style.position = 'absolute';
      document.body.append(probe);
      const v = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return v;
    },
    [property, token],
  );

const turn = (page, selector) => value(page, selector, 'rotate', '::after');

test.describe('the chevron of an accordion summary', () => {
  test('a summary with only its text draws the token as a mask the size of its text, in its text colour, and loses the native marker', async ({ page }) => {
    await open(page);
    const chevron = await read(page, '#sum-1', ['content', 'mask-image', 'width', 'height', 'background-color', 'border-top-width', 'border-bottom-width', 'transform'], '::after');
    const summary = await read(page, '#sum-1', ['font-size', 'color', 'display', 'list-style-type', 'justify-content']);
    expect(chevron.content).toMatch(/^["']{2}$/);
    expect(chevron['mask-image']).toBe(await tokenOf(page, 'mask-image', '--luz-icon-chevron'));
    expect(chevron['mask-image']).toContain('data:image/svg+xml');
    expect(px(chevron.width)).toBeCloseTo(px(summary['font-size']), 1);
    expect(px(chevron.height)).toBeCloseTo(px(summary['font-size']), 1);
    expect(chevron['background-color'], 'painted with the text colour').toBe(summary.color);
    expect([chevron['border-top-width'], chevron['border-bottom-width']], 'no border turned into a chevron').toEqual(['0px', '0px']);
    expect(chevron.transform).toBe('none');
    expect(summary['list-style-type'], 'the native marker is gone').toBe('none');
    expect(summary.display).toBe('flex');
    expect(summary['justify-content'], 'text at the start of the row, chevron at its end').toBe('space-between');
  });

  test('closed it points to the end of the line (-90deg); open it points down (0deg); it goes back when the item closes', async ({ page }) => {
    await open(page);
    expect(await turn(page, '#sum-1')).toBe('-90deg');
    await page.locator('#sum-1').click();
    await expect(page.locator('#item-1')).toHaveAttribute('open', '');
    expect(['none', '0deg']).toContain(await turn(page, '#sum-1'));
    await page.locator('#sum-1').click();
    await expect(page.locator('#item-1')).not.toHaveAttribute('open', '');
    expect(await turn(page, '#sum-1')).toBe('-90deg');
  });

  test('right to left: closed it points to the end of the line, which is the left (90deg); open it points down', async ({ page }) => {
    await open(page, { dir: 'rtl' });
    expect(await turn(page, '#sum-1')).toBe('90deg');
    await page.locator('#sum-1').click();
    expect(['none', '0deg']).toContain(await turn(page, '#sum-1'));
  });

  for (const dir of ['ltr', 'rtl']) {
    test(`${dir}: the chevron is painted at the inline end of the row, closed and open`, async ({ page }) => {
      await open(page, { dir });
      for (const state of ['closed', 'open']) {
        if (state === 'open') await page.locator('#sum-1').click();
        const summary = page.locator('#sum-1');
        const geometry = await summary.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height, start: Number.parseFloat(cs.paddingLeft), end: Number.parseFloat(cs.paddingRight), em: Number.parseFloat(cs.fontSize) };
        });
        const png = await summary.screenshot();
        const row = await readRow(page, png, Math.floor(geometry.height / 2));
        // the strip of the end of the row, where the chevron is, and the same strip at the other end, where the text is
        const strip = dir === 'ltr' ? [Math.floor(geometry.width - geometry.end - geometry.em), Math.floor(geometry.width - geometry.end)] : [Math.ceil(geometry.start), Math.ceil(geometry.start + geometry.em)];
        const background = row[2];
        const ink = row.slice(strip[0], strip[1]).filter((p) => Math.abs(p[0] - background[0]) + Math.abs(p[1] - background[1]) + Math.abs(p[2] - background[2]) > 120);
        expect(ink.length, `${state}: ink at the end of the row`).toBeGreaterThan(0);
      }
    });
  }

  test('the chevron turns over the base duration with the standard easing', async ({ page }) => {
    await open(page, { motion: true });
    const t = await read(page, '#sum-1', ['transition-property', 'transition-duration', 'transition-timing-function'], '::after');
    expect(t['transition-property']).toContain('rotate');
    expect(t['transition-duration']).toBe(await tokenOf(page, 'transition-duration', '--luz-duration-base'));
    expect(t['transition-timing-function']).toBe(await tokenOf(page, 'transition-timing-function', '--luz-easing-standard'));
  });

  for (const mode of MODES) {
    test(`the chevron is painted in the colour of the summary, closed and open, in ${mode}`, async ({ page }) => {
      await open(page, { mode });
      expect(await value(page, '#sum-1', 'background-color', '::after')).toBe(await value(page, '#sum-1', 'color'));
      await page.locator('#sum-1').click();
      expect(await value(page, '#sum-1', 'background-color', '::after')).toBe(await value(page, '#sum-1', 'color'));
    });
  }

  test('a plain summary inside .luz-accordion gets the chevron too, with no markup for it', async ({ page }) => {
    await open(page);
    expect(await value(page, '#plain-sum', 'mask-image', '::after')).toBe(await tokenOf(page, 'mask-image', '--luz-icon-chevron'));
    expect(await value(page, '#plain-sum', 'list-style-type')).toBe('none');
    expect(await value(page, '#plain-sum', 'display')).toBe('flex');
    expect(await turn(page, '#plain-sum')).toBe('-90deg');
  });

  test('the two glyphs of the old markup are never shown, so a page written for them shows one chevron', async ({ page }) => {
    await open(page);
    for (const state of ['closed', 'open']) {
      if (state === 'open') await page.locator('#legacy-sum').click();
      expect(await value(page, '#legacy-sum .luz-accordion__end', 'display'), `${state}: the end glyph`).toBe('none');
      expect(await value(page, '#legacy-sum .luz-accordion__down', 'display'), `${state}: the down glyph`).toBe('none');
      expect(await value(page, '#legacy-sum', 'mask-image', '::after'), `${state}: the one chevron`).toBe(await tokenOf(page, 'mask-image', '--luz-icon-chevron'));
    }
  });

  test('forced colors: the chevron is CanvasText, not transparent', async ({ page }) => {
    await open(page);
    await page.emulateMedia({ forcedColors: 'active' });
    const chevron = await read(page, '#sum-1', ['background-color', 'mask-image'], '::after');
    const canvasText = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'CanvasText';
      document.body.append(probe);
      const v = getComputedStyle(probe).color;
      probe.remove();
      return v;
    });
    expect(chevron['background-color']).not.toBe('rgba(0, 0, 0, 0)');
    expect(chevron['background-color']).toBe(canvasText);
    expect(chevron['mask-image']).toContain('data:image/svg+xml');
  });

  for (const mode of MODES) {
    test(`axe finds no violation with the chevrons, and the old glyphs are not exposed, in ${mode}`, async ({ page }, testInfo) => {
      await open(page, { mode });
      const hidden = await page.locator('#acc-legacy svg').evaluateAll((els) => els.map((el) => [el.getAttribute('aria-hidden'), el.getAttribute('focusable')]));
      expect(hidden.length).toBe(2);
      for (const pair of hidden) expect(pair).toEqual(['true', 'false']);
      test.skip(testInfo.project.name === 'chromium-nojs', 'axe needs JavaScript');
      const { violations } = await new AxeBuilder({ page }).include('#page').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });
  }
});

test.describe('the chevron of a summary that wraps', () => {
  for (const dir of ['ltr', 'rtl']) {
    test(`${dir}, at 320 px: the chevron of a two-line summary is as large as that of a one-line one, closed and open`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await open(page, { dir });
      const measure = async (id) => ({
        summary: px(await value(page, `#${id}-sum`, 'height')),
        width: px(await value(page, `#${id}-sum`, 'width', '::after')),
        height: px(await value(page, `#${id}-sum`, 'height', '::after')),
      });
      for (const state of ['closed', 'open']) {
        if (state === 'open') {
          await page.locator('#short-sum').click();
          await page.locator('#long-sum').click();
        }
        const short = await measure('short');
        const long = await measure('long');
        expect(long.summary, `${state}: the long summary wraps onto more than one line`).toBeGreaterThan(short.summary * 1.5);
        expect(Math.abs(long.width - short.width), `${state}: width within 0.5 px`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(long.height - short.height), `${state}: height within 0.5 px`).toBeLessThanOrEqual(0.5);
        expect(long.width, `${state}: not shrunk to nothing`).toBeGreaterThan(8);
      }
    });
  }
});

test.describe('a bare details keeps the browser marker', () => {
  test('it is not a row, shows its native marker, closed and open, and has no chevron', async ({ page }) => {
    await open(page);
    for (const state of ['closed', 'open']) {
      if (state === 'open') await page.locator('#bare-sum').click();
      const css = await read(page, '#bare-sum', ['display', 'list-style-type']);
      expect.soft(css.display, `${state}`).toBe('list-item');
      expect.soft(css['list-style-type'], `${state} marker`).not.toBe('none');
      expect.soft(['none', 'normal'], `${state}: no ::after`).toContain(await value(page, '#bare-sum', 'content', '::after'));
    }
  });
});

test.describe('keyboard', () => {
  test('Tab reaches the summary, Enter and Space toggle it, the chevron turns with it and the focus ring stays on the summary', async ({ page }) => {
    await open(page);
    await page.keyboard.press('Tab');
    await expect(page.locator('#sum-1')).toBeFocused();
    const ring = await page.locator('#sum-1').evaluate((el) => {
      const cs = getComputedStyle(el);
      const probe = document.createElement('span');
      probe.style.color = 'var(--luz-focus-ring)';
      el.parentElement?.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor, expected };
    });
    expect(ring.style).toBe('solid');
    expect(ring.width).not.toBe('0px');
    expect(ring.color).toBe(ring.expected);

    await page.keyboard.press('Enter');
    await expect(page.locator('#item-1')).toHaveAttribute('open', '');
    expect(['none', '0deg']).toContain(await turn(page, '#sum-1'));
    await page.keyboard.press('Enter');
    await expect(page.locator('#item-1')).not.toHaveAttribute('open', '');
    expect(await turn(page, '#sum-1')).toBe('-90deg');
    await page.keyboard.press('Space');
    await expect(page.locator('#item-1')).toHaveAttribute('open', '');
    await expect(page.locator('#sum-1')).toBeFocused();
    expect(['none', '0deg']).toContain(await turn(page, '#sum-1'));
  });
});
