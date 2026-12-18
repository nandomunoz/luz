// @ts-check
/**
 * `.luz-choice` of @luz-ds/catalog (components/choice.css, a sheet that a page links after luz.css): one option out of a few, drawn as a row of
 * chips. The group is a fieldset with its name in a legend; each option is a label that holds a native radio and, right after it,
 * a span with the text. The radio is the control (the browser owns the state, the arrow keys and the form value) and the span is the
 * box that is seen, so the selected option is `input:checked + span`, with no script and no ARIA. The row wraps instead of scrolling.
 *
 * tests/fixtures/choice.html: tokens, core's luz.css and catalog's sheet, no script. Everything is CSS and the browser, so it runs in
 * `chromium` and in `chromium-nojs` (playwright.config.js: the spec is in the `testMatch` of `chromium-nojs`). Axe needs script and is skipped there.
 *
 * Every size, colour and weight is read from the computed style and compared with the token it must be (a probe resolves the
 * token in the page), never typed.
 */
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

import { MODES } from './helpers/design-tokens.js';
import { ratio, sideways } from './helpers/chart-probes.js';

const FIXTURE = '/tests/fixtures/choice.html';
/** Sub-pixel rounding of a box. */
const EPS = 1.5;

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ width?: number, dir?: string, mode?: string }} [options]
 */
async function open(page, { width = 1280, dir = 'ltr', mode = '' } = {}) {
  // reduced motion: a colour is read where its transition ends
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width, height: 900 });
  await page.goto(FIXTURE);
  await page.evaluate(({ d, m }) => {
    document.documentElement.dir = d;
    if (m) document.documentElement.dataset.theme = m;
  }, { d: dir, m: mode });
  // a mode may fade its colours in: end the fade, so the colours are the mode's (a page with no script never gets a frame to wait on)
  if (mode) await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
}

/** The label, the radio and the span of the nth option (1-based) of a group. */
const option = (page, group, n) => {
  const label = page.locator('#' + group + ' > label').nth(n - 1);
  return { label, input: label.locator('input'), span: label.locator('input + span') };
};

/** Computed values of `props` (kebab-case) for the element. */
const read = (locator, props) =>
  locator.evaluate((el, list) => {
    const cs = getComputedStyle(el);
    return Object.fromEntries(list.map((n) => [n, cs.getPropertyValue(n)]));
  }, props);

const value = async (locator, prop) => (await read(locator, [prop]))[prop];
const px = (text) => Number.parseFloat(text);

/** What `property: var(--token)` computes to, read on a probe inside the first group (so it is in the mode of the page). */
const tokenOf = (page, property, token) =>
  page.evaluate(
    ([prop, name]) => {
      const probe = document.createElement('span');
      probe.style.setProperty(prop, 'var(' + name + ')');
      probe.style.position = 'absolute';
      probe.style.forcedColorAdjust = 'none';
      document.body.append(probe);
      const v = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return v;
    },
    [property, token],
  );

/** What a CSS value (a system colour, say) computes to for `property`, on a probe that forced colors leave alone. */
const resolve = (page, property, css) =>
  page.evaluate(
    ([prop, v]) => {
      const probe = document.createElement('span');
      probe.style.setProperty(prop, v);
      probe.style.forcedColorAdjust = 'none';
      document.body.append(probe);
      const out = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return out;
    },
    [property, css],
  );

const rgb = (text) => /** @type {number[]} */ (text.match(/[\d.]+/g)).slice(0, 3).map(Number);

test.describe('choice: the row', () => {
  test('is a wrapping flex row with the xs gap, no border and no padding', async ({ page }) => {
    await open(page);
    const row = await read(page.locator('#appearance'), ['display', 'flex-wrap', 'row-gap', 'column-gap', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left']);
    const gap = await tokenOf(page, 'row-gap', '--luz-space-xs');
    expect(row.display).toBe('flex');
    expect(row['flex-wrap']).toBe('wrap');
    expect(row['row-gap']).toBe(gap);
    expect(row['column-gap']).toBe(gap);
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(row['border-' + side + '-width'], 'border ' + side).toBe('0px');
      expect(row['padding-' + side], 'padding ' + side).toBe('0px');
    }
  });

  test('six long options at 320 px wrap onto more rows and never scroll the page sideways', async ({ page }) => {
    await open(page, { width: 320 });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const rects = await page.locator('#topics > label').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: Math.round(r.top) }; }));
    expect(rects).toHaveLength(6);
    for (const r of rects) {
      expect(r.left).toBeGreaterThanOrEqual(-EPS);
      expect(r.right).toBeLessThanOrEqual(320 + EPS);
    }
    expect(new Set(rects.map((r) => r.top)).size, 'the options sit on more than one row').toBeGreaterThan(1);
  });
});

test.describe('choice: the radio is the control', () => {
  test('is in the page, see through, lies over its label and is neither display:none nor visibility:hidden', async ({ page }) => {
    await open(page);
    for (const n of [1, 2, 3]) {
      const { label, input } = option(page, 'appearance', n);
      const style = await read(input, ['opacity', 'position', 'display', 'visibility']);
      expect(style.opacity).toBe('0');
      expect(style.position).toBe('absolute');
      expect(style.display).not.toBe('none');
      expect(style.visibility).not.toBe('hidden');
      const [l, i] = await Promise.all([label.boundingBox(), input.boundingBox()]);
      expect(l && i, 'both have a box').toBeTruthy();
      expect(Math.abs(/** @type {any} */ (i).x - /** @type {any} */ (l).x)).toBeLessThanOrEqual(EPS);
      expect(Math.abs(/** @type {any} */ (i).y - /** @type {any} */ (l).y)).toBeLessThanOrEqual(EPS);
      expect(Math.abs(/** @type {any} */ (i).width - /** @type {any} */ (l).width)).toBeLessThanOrEqual(EPS);
      expect(Math.abs(/** @type {any} */ (i).height - /** @type {any} */ (l).height)).toBeLessThanOrEqual(EPS);
    }
  });

  test('Tab reaches the selected option, the arrows move the selection and skip a disabled one', async ({ page }) => {
    await open(page);
    await page.keyboard.press('Tab');
    await expect(option(page, 'appearance', 1).input).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(option(page, 'appearance', 2).input).toBeChecked();
    await expect(option(page, 'appearance', 1).input).not.toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(option(page, 'appearance', 1).input, 'the disabled third option is skipped').toBeChecked();
    await expect(option(page, 'appearance', 3).input).not.toBeChecked();
  });

  test('a click on the label of an option checks it (the radio is what is hit)', async ({ page }) => {
    await open(page);
    await option(page, 'appearance', 2).label.click();
    await expect(option(page, 'appearance', 2).input).toBeChecked();
    await expect(option(page, 'appearance', 1).input).not.toBeChecked();
    const hit = await option(page, 'appearance', 1).span.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.tagName;
    });
    expect(hit, 'the radio is on top of the box').toBe('INPUT');
  });
});

test.describe('choice: the box', () => {
  test('has the control height at least, a medium radius, a 1px input border, the md text, the padding and the weight', async ({ page }) => {
    await open(page);
    const { span } = option(page, 'appearance', 2);
    const s = await read(span, ['min-block-size', 'border-top-left-radius', 'border-bottom-right-radius', 'border-top-width', 'border-bottom-width', 'border-left-width', 'border-right-width', 'border-top-style', 'border-top-color', 'font-size', 'font-weight', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right']);
    expect(s['min-block-size']).toBe(await tokenOf(page, 'min-block-size', '--luz-control-lg'));
    expect(s['border-top-left-radius']).toBe(await tokenOf(page, 'border-top-left-radius', '--luz-radius-md'));
    expect(s['border-bottom-right-radius']).toBe(await tokenOf(page, 'border-bottom-right-radius', '--luz-radius-md'));
    for (const side of ['top', 'bottom', 'left', 'right']) expect(s['border-' + side + '-width']).toBe('1px');
    expect(s['border-top-style']).toBe('solid');
    expect(s['border-top-color']).toBe(await tokenOf(page, 'border-top-color', '--luz-input-border'));
    expect(s['font-size']).toBe(await tokenOf(page, 'font-size', '--luz-text-md'));
    expect(s['font-weight']).toBe('500');
    const block = await tokenOf(page, 'padding-top', '--luz-space-2xs');
    const inline = await tokenOf(page, 'padding-left', '--luz-space-md');
    expect([s['padding-top'], s['padding-bottom']]).toEqual([block, block]);
    expect([s['padding-left'], s['padding-right']]).toEqual([inline, inline]);
    const box = await span.boundingBox();
    expect(/** @type {any} */ (box).height).toBeGreaterThanOrEqual(px(s['min-block-size']) - 0.5);
  });

  for (const mode of MODES) {
    test(mode + ': the selected option is the brand fill with its text, heavier than the others, and readable', async ({ page }) => {
      await open(page, { mode });
      const checked = option(page, 'appearance', 1).span;
      const other = option(page, 'appearance', 2).span;
      const c = await read(checked, ['background-color', 'color', 'font-weight']);
      expect(c['background-color']).toBe(await tokenOf(page, 'background-color', '--luz-brand-fill'));
      expect(c.color).toBe(await tokenOf(page, 'color', '--luz-text-on-fill'));
      expect(c['font-weight']).toBe('600');
      expect(await value(other, 'font-weight'), 'not told by colour alone').toBe('500');
      expect(ratio(rgb(c.color), rgb(c['background-color']))).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('hover steps an unchecked option to the hover surface, keeps the selected one on the brand fill and leaves a disabled one alone', async ({ page }) => {
    await open(page);
    const unchecked = option(page, 'appearance', 2);
    const checked = option(page, 'appearance', 1);
    const disabled = option(page, 'appearance', 3);
    const rest = await value(unchecked.span, 'background-color');
    const restDisabled = await value(disabled.span, 'background-color');
    expect(rest).not.toBe(await tokenOf(page, 'background-color', '--luz-surface-hover'));

    await unchecked.label.hover();
    await expect.poll(() => value(unchecked.span, 'background-color')).toBe(await tokenOf(page, 'background-color', '--luz-surface-hover'));

    await checked.label.hover();
    await expect.poll(() => value(checked.span, 'background-color')).toBe(await tokenOf(page, 'background-color', '--luz-brand-fill'));
    expect(await value(unchecked.span, 'background-color'), 'it goes back when the pointer leaves').toBe(rest);

    await disabled.label.hover();
    expect(await value(disabled.span, 'background-color')).toBe(restDisabled);
  });

  test('the keyboard focus draws a 2px focus ring, offset 2px, round the box; a mouse click draws none', async ({ page }) => {
    await open(page);
    await page.keyboard.press('Tab');
    const span = option(page, 'appearance', 1).span;
    const ring = await read(span, ['outline-style', 'outline-width', 'outline-color', 'outline-offset']);
    expect(ring['outline-style']).toBe('solid');
    expect(ring['outline-width']).toBe('2px');
    expect(ring['outline-offset']).toBe('2px');
    expect(ring['outline-color']).toBe(await tokenOf(page, 'outline-color', '--luz-focus-ring'));

    await option(page, 'appearance', 2).label.click();
    await expect(option(page, 'appearance', 2).input).toBeFocused();
    const clicked = await read(option(page, 'appearance', 2).span, ['outline-style', 'outline-width']);
    expect(clicked['outline-style'] === 'none' || clicked['outline-width'] === '0px', 'no ring on a click').toBe(true);
  });

  test('a disabled option has a dashed edge and the disabled text colour, and the pointer over it gets the not-allowed cursor', async ({ page }) => {
    await open(page);
    const { input, span } = option(page, 'appearance', 3);
    const s = await read(span, ['border-top-style', 'border-top-color', 'color']);
    expect(s['border-top-style']).toBe('dashed');
    expect(s.color).toBe(await tokenOf(page, 'color', '--luz-text-disabled'));
    expect(s['border-top-color']).toBe(await tokenOf(page, 'border-top-color', '--luz-text-disabled'));
    expect(await value(input, 'cursor')).toBe('not-allowed');
    const hit = await span.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return top ? getComputedStyle(top).cursor : '';
    });
    expect(hit, 'the cursor under the pointer').toBe('not-allowed');
  });

  test('a disabled fieldset disables every option in it', async ({ page }) => {
    await open(page);
    for (const n of [1, 2]) {
      const { input, span } = option(page, 'locked', n);
      await expect(input).toBeDisabled();
      expect(await value(span, 'border-top-style'), 'option ' + n).toBe('dashed');
      expect(await value(span, 'color'), 'option ' + n).toBe(await tokenOf(page, 'color', '--luz-text-disabled'));
    }
  });

  test('a selected and disabled option takes the strong surface and keeps its weight', async ({ page }) => {
    await open(page);
    for (const [group, n] of /** @type {[string, number][]} */ ([['mixed', 1], ['locked', 1]])) {
      const s = await read(option(page, group, n).span, ['background-color', 'font-weight']);
      expect(s['background-color'], group).toBe(await tokenOf(page, 'background-color', '--luz-surface-strong'));
      expect(s['font-weight'], group).toBe('600');
    }
  });
});

test.describe('choice: --full', () => {
  test('gives three options the same width at 1280 px, filling the row', async ({ page }) => {
    await open(page);
    const widths = await page.locator('#density > label').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
    expect(widths).toHaveLength(3);
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
    const row = await page.locator('#density').evaluate((el) => ({ width: el.getBoundingClientRect().width, gap: Number.parseFloat(getComputedStyle(el).columnGap) }));
    expect(widths.reduce((a, b) => a + b, 0) + 2 * row.gap).toBeCloseTo(row.width, 0);
  });

  test('at 320 px wide words wrap the row, two and then one, and no word is broken', async ({ page }) => {
    await open(page, { width: 320 });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const rects = await page.locator('#wide > label').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), left: r.left, right: r.right }; }));
    expect(rects[1].top, 'two on the first row').toBe(rects[0].top);
    expect(rects[2].top, 'one on the next').toBeGreaterThan(rects[0].top);
    for (const r of rects) expect(r.right).toBeLessThanOrEqual(320 + EPS);
    const lines = await page.locator('#wide > label > span').evaluateAll((els) => els.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    }));
    expect(lines, 'each word on one line').toEqual([1, 1, 1]);
  });
});

test.describe('choice: forced colors', () => {
  test('the selected option is Highlight with HighlightText and a disabled one is GrayText', async ({ page }) => {
    await open(page);
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const c = await read(option(page, 'appearance', 1).span, ['background-color', 'color']);
    expect(c['background-color']).toBe(await resolve(page, 'background-color', 'Highlight'));
    expect(c.color).toBe(await resolve(page, 'color', 'HighlightText'));
    const d = await read(option(page, 'appearance', 3).span, ['color']);
    expect(d.color).toBe(await resolve(page, 'color', 'GrayText'));
  });
});

test.describe('choice: print', () => {
  test('the selected option has a 2px edge and no fill on paper', async ({ page }) => {
    await open(page);
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    const s = await read(option(page, 'appearance', 1).span, ['border-top-width', 'border-left-width', 'border-top-style', 'background-color', 'background-image']);
    expect(s['border-top-width']).toBe('2px');
    expect(s['border-left-width']).toBe('2px');
    expect(s['border-top-style']).toBe('solid');
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['background-image']).toBe('none');
  });
});

test.describe('choice: right to left', () => {
  test('the order is inverted, nothing overflows at 320 px and the ring and the selection still work', async ({ page }) => {
    await open(page, { width: 320, dir: 'rtl' });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const [first, second] = await Promise.all([option(page, 'appearance', 1).label.boundingBox(), option(page, 'appearance', 2).label.boundingBox()]);
    expect(/** @type {any} */ (first).x, 'the first option is on the right').toBeGreaterThan(/** @type {any} */ (second).x);
    await page.keyboard.press('Tab');
    const ring = await read(option(page, 'appearance', 1).span, ['outline-style', 'outline-width', 'outline-offset']);
    expect([ring['outline-style'], ring['outline-width'], ring['outline-offset']]).toEqual(['solid', '2px', '2px']);
    await option(page, 'appearance', 2).label.click();
    await expect(option(page, 'appearance', 2).input).toBeChecked();
  });
});

test.describe('choice: axe', () => {
  for (const mode of MODES) {
    test('axe finds nothing serious in ' + mode, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'chromium-nojs', 'axe needs JavaScript');
      await open(page, { mode });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => v.id)).toEqual([]);
    });
  }
});

test.describe('choice: no script', () => {
  test('it needs none: the fixture has no script and links the sheet of catalog right after luz.css, and the selected option is drawn', async ({ page }) => {
    const source = readFileSync(new URL('./fixtures/choice.html', import.meta.url), 'utf-8');
    expect(source).not.toMatch(/<script/i);
    const links = [...source.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    expect(links.indexOf('/packages/catalog/dist/components/choice.css')).toBe(links.indexOf('/packages/core/dist/luz.css') + 1);
    await open(page);
    expect(await value(option(page, 'appearance', 1).span, 'background-color')).toBe(await tokenOf(page, 'background-color', '--luz-brand-fill'));
  });
});
