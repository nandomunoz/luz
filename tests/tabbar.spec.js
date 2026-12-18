// @ts-check
/**
 * .luz-tabbar of @luz-ds/catalog (components/tabbar.css, a sheet that a page links after luz.css): the main sections of a site as a bar at
 * the bottom of a small screen, a nav of three to five links, each with an icon over its visible label. It is a second way to reach what the
 * header lists, so it shows where the navbar folds (768px and below) and is hidden above that. In a window tall enough (480px, 30rem) it
 * sticks to the bottom edge; in a shorter one it stays in the flow. It is the last child of the page.
 *
 * tests/fixtures/tabbar.html: tokens, core's luz.css and catalog's sheet, no script, five links, the first is the current one. Everything is
 * CSS and the browser, so it runs in 'chromium' and in 'chromium-nojs' (playwright.config.js: the spec is in the testMatch of
 * 'chromium-nojs'). Axe needs script and is skipped there.
 *
 * Every size, colour and layer is read from the computed style and compared with the token it must be (a probe resolves the token in the
 * page), never typed. The sizes the brief gives in pixels (a 44px target, a 24px icon, 768px and 480px) are the contract and are typed.
 */
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

import { MODES } from './helpers/design-tokens.js';
import { ratio, sideways, styleOf } from './helpers/chart-probes.js';

const FIXTURE = '/tests/fixtures/tabbar.html';
/** Sub-pixel rounding of a box. */
const EPS = 1.5;

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ width?: number, height?: number, dir?: string, mode?: string, textSize?: string }} [options]
 */
async function open(page, { width = 390, height = 800, dir = 'ltr', mode = '', textSize = '' } = {}) {
  // reduced motion: a colour is read where its transition ends
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width, height });
  await page.goto(FIXTURE);
  await page.evaluate(({ d, m, s }) => {
    document.documentElement.dir = d;
    if (m) document.documentElement.dataset.theme = m;
    if (s) document.documentElement.style.fontSize = s;
  }, { d: dir, m: mode, s: textSize });
  // a mode may fade its colours in: end the fade, so the colours are the mode's (a page with no script never gets a frame to wait on)
  if (mode) await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
}

const bar = (page) => page.locator('#bar');
const link = (page, n) => page.locator('#bar > a').nth(n - 1);

/** Computed values of props (kebab-case) for the element. */
const read = (locator, props) =>
  locator.evaluate((el, list) => {
    const cs = getComputedStyle(el);
    return Object.fromEntries(list.map((n) => [n, cs.getPropertyValue(n)]));
  }, props);

const px = (text) => Number.parseFloat(text);

/** What property: var(--token) computes to, read on a probe in the page (so it is in the mode of the page). */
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

/** What a CSS value (a system colour, say) computes to for property, on a probe that forced colors leave alone. */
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

/** The box of the bar, and the height and the scroll of the window. */
const geometry = (page) =>
  page.evaluate(() => {
    const r = document.getElementById('bar').getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, height: r.height, window: window.innerHeight, scrollY: window.scrollY, scrollMax: document.documentElement.scrollHeight - window.innerHeight };
  });

const scrollTo = (page, y) => page.evaluate((to) => window.scrollTo(0, to), y);

test.describe('tabbar: where it shows', () => {
  for (const width of [320, 390, 768]) {
    test('is a row of links at ' + width + 'px', async ({ page }) => {
      await open(page, { width });
      expect(await value(bar(page), 'display')).not.toBe('none');
      await expect(bar(page)).toBeVisible();
      const g = await geometry(page);
      expect(g.height).toBeGreaterThan(0);
      for (const n of [1, 2, 3, 4, 5]) await expect(link(page, n)).toBeVisible();
    });
  }

  for (const width of [769, 1280]) {
    test('is display:none at ' + width + 'px, where the navbar is a row of its own', async ({ page }) => {
      await open(page, { width });
      expect(await value(bar(page), 'display')).toBe('none');
      await expect(bar(page)).toBeHidden();
    });
  }

  test('is hidden on paper', async ({ page }) => {
    await open(page);
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    expect(await value(bar(page), 'display')).toBe('none');
  });
});

/** Computed value of one property. */
async function value(locator, prop) {
  return (await read(locator, [prop]))[prop];
}

test.describe('tabbar: the bottom edge', () => {
  for (const height of [480, 800]) {
    test('in a window ' + height + 'px high it is sticky, and its bottom edge is the bottom of the window wherever the page is scrolled', async ({ page }) => {
      await open(page, { height });
      expect(await value(bar(page), 'position')).toBe('sticky');
      const top = await geometry(page);
      expect(top.scrollMax, 'the page scrolls').toBeGreaterThan(500);
      for (const y of [0, 400, top.scrollMax]) {
        await scrollTo(page, y);
        const g = await geometry(page);
        expect(Math.abs(g.bottom - g.window), 'scrolled to ' + y).toBeLessThanOrEqual(EPS);
      }
    });
  }

  for (const height of [479, 320]) {
    test('in a window ' + height + 'px high it stays in the flow: static, and it leaves the window when the page scrolls', async ({ page }) => {
      await open(page, { height });
      expect(await value(bar(page), 'position')).toBe('static');
      await scrollTo(page, 400);
      const g = await geometry(page);
      expect(g.top, 'the bar is below the window until the end of the page').toBeGreaterThan(g.window);
      await scrollTo(page, g.scrollMax);
      const end = await geometry(page);
      expect(Math.abs(end.bottom - end.window), 'at the end of the page it is the last thing in it').toBeLessThanOrEqual(EPS);
    });
  }

  test('its layer is --luz-z-raised', async ({ page }) => {
    await open(page);
    expect(await value(bar(page), 'z-index')).toBe(await tokenOf(page, 'z-index', '--luz-z-raised'));
  });

  test('on a short page inside .o-page it rests on the bottom of the window', async ({ page }) => {
    await open(page);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.filler')) el.remove(); });
    const g = await geometry(page);
    expect(g.scrollMax, 'the page does not scroll').toBeLessThanOrEqual(0);
    expect(Math.abs(g.bottom - g.window)).toBeLessThanOrEqual(EPS);
    expect(g.height).toBeGreaterThan(40);
    expect(await value(bar(page), 'display')).not.toBe('none');
  });
});

test.describe('tabbar: it does not cover the page', () => {
  test('the root keeps what Tab reaches clear of the bar: a scroll padding of the bottom edge that is more than the bar is high', async ({ page }) => {
    await open(page);
    const { height } = await geometry(page);
    const padding = px(await value(page.locator('html'), 'scroll-padding-bottom'));
    expect(padding).toBeGreaterThan(height);
  });

  test('a link brought into view from below stops above the bar, not under it', async ({ page }) => {
    await open(page);
    await scrollTo(page, 0);
    await page.locator('#deep').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
    const [box, g] = await Promise.all([page.locator('#deep').boundingBox(), geometry(page)]);
    expect(/** @type {any} */ (box).y + /** @type {any} */ (box).height).toBeLessThanOrEqual(g.top);
  });

  test('the last link of the page, at the end of the page, is above the bar', async ({ page }) => {
    await open(page);
    const g = await geometry(page);
    await scrollTo(page, g.scrollMax);
    const [box, now] = await Promise.all([page.locator('#last').boundingBox(), geometry(page)]);
    expect(/** @type {any} */ (box).y + /** @type {any} */ (box).height).toBeLessThanOrEqual(now.top + EPS);
  });
});

test.describe('tabbar: the links', () => {
  test('each is 44px high at least, and they share the width of the bar', async ({ page }) => {
    await open(page);
    const boxes = await page.locator('#bar > a').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; }));
    expect(boxes).toHaveLength(5);
    for (const b of boxes) expect(b.h).toBeGreaterThanOrEqual(44);
    expect(Math.max(...boxes.map((b) => b.w)) - Math.min(...boxes.map((b) => b.w))).toBeLessThanOrEqual(1);
    const total = boxes.reduce((sum, b) => sum + b.w, 0);
    const width = await bar(page).evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.abs(total - width)).toBeLessThanOrEqual(EPS);
  });

  test('has a 24px icon over a visible label, both centred, the icon in the colour of the text', async ({ page }) => {
    await open(page);
    for (const n of [1, 2, 3, 4, 5]) {
      const parts = await link(page, n).evaluate((a) => {
        const svg = a.querySelector('svg');
        const s = svg.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(a);
        const text = [...range.getClientRects()].filter((r) => r.width > 0 && !(r.top >= s.top - 0.5 && r.bottom <= s.bottom + 0.5 && r.left >= s.left - 0.5 && r.right <= s.right + 0.5));
        const t = text.reduce((box, r) => ({ top: Math.min(box.top, r.top), bottom: Math.max(box.bottom, r.bottom), left: Math.min(box.left, r.left), right: Math.max(box.right, r.right) }), { top: Infinity, bottom: -Infinity, left: Infinity, right: -Infinity });
        const l = a.getBoundingClientRect();
        return {
          icon: { w: s.width, h: s.height, bottom: s.bottom, cx: (s.left + s.right) / 2 },
          label: { top: t.top, bottom: t.bottom, cx: (t.left + t.right) / 2, left: t.left, right: t.right, found: text.length },
          link: { cx: (l.left + l.right) / 2, left: l.left, right: l.right, top: l.top, bottom: l.bottom },
          hidden: svg.getAttribute('aria-hidden'),
          stroke: getComputedStyle(svg).stroke,
          color: getComputedStyle(a).color,
          fill: getComputedStyle(svg).fill,
          label_text: a.textContent.trim(),
        };
      });
      expect(parts.hidden).toBe('true');
      expect(parts.icon.w, 'icon width of ' + parts.label_text).toBeCloseTo(24, 0);
      expect(parts.icon.h, 'icon height of ' + parts.label_text).toBeCloseTo(24, 0);
      expect(parts.label.found, 'the label is drawn').toBeGreaterThan(0);
      expect(parts.label.top, 'the label is under the icon').toBeGreaterThanOrEqual(parts.icon.bottom - EPS);
      expect(Math.abs(parts.icon.cx - parts.link.cx), 'the icon is centred').toBeLessThanOrEqual(EPS);
      expect(Math.abs(parts.label.cx - parts.link.cx), 'the label is centred').toBeLessThanOrEqual(EPS);
      expect(parts.label.left, 'the label is inside its link').toBeGreaterThanOrEqual(parts.link.left - EPS);
      expect(parts.label.right).toBeLessThanOrEqual(parts.link.right + EPS);
      expect(parts.label.bottom).toBeLessThanOrEqual(parts.link.bottom + EPS);
      expect(parts.stroke, 'a line icon in the colour of the text').toBe(parts.color);
      expect(parts.fill, 'a line icon, with no fill').toBe('none');
    }
  });

  test('the bar is the surface with a 1px line above it, and the label is the small text', async ({ page }) => {
    await open(page);
    const s = await read(bar(page), ['background-color', 'border-top-width', 'border-top-style', 'border-top-color', 'font-size']);
    expect(s['background-color']).toBe(await tokenOf(page, 'background-color', '--luz-surface'));
    expect(s['border-top-width']).toBe('1px');
    expect(s['border-top-style']).toBe('solid');
    expect(s['border-top-color']).toBe(await tokenOf(page, 'border-top-color', '--luz-divider'));
    expect(await value(link(page, 2), 'font-size')).toBe(await tokenOf(page, 'font-size', '--luz-text-sm'));
  });

  test('hover steps a link to the hover surface and the primary text', async ({ page }) => {
    await open(page);
    const other = link(page, 3);
    const rest = await value(other, 'background-color');
    expect(rest).not.toBe(await tokenOf(page, 'background-color', '--luz-surface-hover'));
    await other.hover();
    await expect.poll(() => value(other, 'background-color')).toBe(await tokenOf(page, 'background-color', '--luz-surface-hover'));
    expect(await value(other, 'color')).toBe(await tokenOf(page, 'color', '--luz-text-primary'));
  });

  test('Tab goes through the five links in order', async ({ page }) => {
    await open(page);
    await link(page, 1).focus();
    for (const n of [2, 3, 4, 5]) {
      await page.keyboard.press('Tab');
      await expect(link(page, n)).toBeFocused();
    }
  });
});

test.describe('tabbar: the current link', () => {
  test('is heavier than the others and has an edge over the line of the bar; the others have none', async ({ page }) => {
    await open(page);
    expect(await value(link(page, 1), 'font-weight')).toBe('600');
    for (const n of [2, 3, 4, 5]) expect(await value(link(page, n), 'font-weight'), 'link ' + n).not.toBe('600');
    const edge = await styleOf(link(page, 1), ['content', 'display', 'position', 'width', 'height', 'background-color'], '::before');
    expect(edge.content, 'it draws something').not.toBe('none');
    expect(px(edge.height), 'a visible edge').toBeGreaterThan(0);
    expect(px(edge.width), 'it spans the link').toBeGreaterThan(0);
    expect(edge['background-color']).toBe(await tokenOf(page, 'background-color', '--luz-brand-primary'));
    for (const n of [2, 3, 4, 5]) expect((await styleOf(link(page, n), ['content'], '::before')).content, 'link ' + n).toBe('none');
  });

  test('the edge is as wide as its link, and sits on the line of the bar', async ({ page }) => {
    await open(page);
    const [edge, box, barBox] = await Promise.all([
      styleOf(link(page, 1), ['width', 'height'], '::before'),
      link(page, 1).boundingBox(),
      bar(page).boundingBox(),
    ]);
    expect(Math.abs(px(edge.width) - /** @type {any} */ (box).width)).toBeLessThanOrEqual(EPS);
    expect(/** @type {any} */ (box).y - /** @type {any} */ (barBox).y, 'the link starts at the top of the bar').toBeLessThanOrEqual(EPS + 1);
  });

  test('aria-current="false" is not the current link', async ({ page }) => {
    await open(page);
    await link(page, 2).evaluate((el) => el.setAttribute('aria-current', 'false'));
    expect(await value(link(page, 2), 'font-weight')).not.toBe('600');
    expect((await styleOf(link(page, 2), ['content'], '::before')).content).toBe('none');
  });

  for (const mode of MODES) {
    test(mode + ': the label, the current label and the edge meet their contrast over the bar', async ({ page }) => {
      await open(page, { mode });
      const surface = await tokenOf(page, 'background-color', '--luz-surface');
      expect(await value(bar(page), 'background-color')).toBe(surface);
      const label = rgb(await value(link(page, 2), 'color'));
      const current = rgb(await value(link(page, 1), 'color'));
      const edge = rgb((await styleOf(link(page, 1), ['background-color'], '::before'))['background-color']);
      expect(ratio(label, rgb(surface)), 'label').toBeGreaterThanOrEqual(4.5);
      expect(ratio(current, rgb(surface)), 'current label').toBeGreaterThanOrEqual(4.5);
      expect(ratio(edge, rgb(surface)), 'edge').toBeGreaterThanOrEqual(3);
    });
  }
});

test.describe('tabbar: focus', () => {
  test('the keyboard focus draws a 2px solid ring in the focus colour, with a negative offset so it is drawn inside the link', async ({ page }) => {
    await open(page);
    await page.keyboard.press('Tab');
    await link(page, 2).focus();
    await expect(link(page, 2)).toBeFocused();
    const ring = await read(link(page, 2), ['outline-style', 'outline-width', 'outline-color', 'outline-offset']);
    expect(ring['outline-style']).toBe('solid');
    expect(ring['outline-width']).toBe('2px');
    expect(ring['outline-color']).toBe(await tokenOf(page, 'outline-color', '--luz-focus-ring'));
    expect(px(ring['outline-offset']), 'inside the link').toBeLessThan(0);
    // the whole ring is in the window, even at its bottom edge
    const [box, g] = await Promise.all([link(page, 2).boundingBox(), geometry(page)]);
    expect(/** @type {any} */ (box).y + /** @type {any} */ (box).height + px(ring['outline-offset']) + px(ring['outline-width'])).toBeLessThanOrEqual(g.window + EPS);
  });
});

test.describe('tabbar: small screens and large text', () => {
  test('five links at 320px do not scroll the page sideways, and every label stays inside its link', async ({ page }) => {
    await open(page, { width: 320 });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await expectContained(page);
  });

  test('five links at 320px with the text at 130% do not scroll sideways, nothing is cut and the links grow', async ({ page }) => {
    await open(page, { width: 320, textSize: '130%' });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await expectContained(page);
    const heights = await page.locator('#bar > a').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(44);
  });
});

/** Every link inside the bar and the window, every label inside its link, the bar not wider than its box. */
async function expectContained(page) {
  const out = await page.evaluate(() => {
    const barEl = document.getElementById('bar');
    const b = barEl.getBoundingClientRect();
    const w = document.documentElement.clientWidth;
    const links = [...barEl.querySelectorAll(':scope > a')].map((a) => {
      const l = a.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(a);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      return { left: l.left, right: l.right, textLeft: Math.min(...rects.map((r) => r.left)), textRight: Math.max(...rects.map((r) => r.right)), scrollW: a.scrollWidth, clientW: a.clientWidth };
    });
    return { barLeft: b.left, barRight: b.right, w, barScroll: barEl.scrollWidth, barClient: barEl.clientWidth, links };
  });
  expect(out.barLeft).toBeGreaterThanOrEqual(-EPS);
  expect(out.barRight).toBeLessThanOrEqual(out.w + EPS);
  expect(out.barScroll).toBeLessThanOrEqual(out.barClient + 1);
  for (const l of out.links) {
    expect(l.left).toBeGreaterThanOrEqual(out.barLeft - EPS);
    expect(l.right).toBeLessThanOrEqual(out.barRight + EPS);
    expect(l.textLeft).toBeGreaterThanOrEqual(l.left - EPS);
    expect(l.textRight).toBeLessThanOrEqual(l.right + EPS);
    expect(l.scrollW, 'no label is cut').toBeLessThanOrEqual(l.clientW + 1);
  }
}

test.describe('tabbar: forced colors', () => {
  test('the edge of the current link is Highlight', async ({ page }) => {
    await open(page);
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const edge = await styleOf(link(page, 1), ['background-color', 'height', 'content'], '::before');
    expect(edge.content).not.toBe('none');
    expect(px(edge.height)).toBeGreaterThan(0);
    expect(edge['background-color']).toBe(await resolve(page, 'background-color', 'Highlight'));
  });
});

test.describe('tabbar: right to left', () => {
  test('the order is inverted, the edge follows the current link, nothing overflows at 320px and the ring still shows', async ({ page }) => {
    await open(page, { width: 320, dir: 'rtl' });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const [first, second, last] = await Promise.all([link(page, 1).boundingBox(), link(page, 2).boundingBox(), link(page, 5).boundingBox()]);
    expect(/** @type {any} */ (first).x, 'the first link is on the right').toBeGreaterThan(/** @type {any} */ (second).x);
    expect(/** @type {any} */ (last).x, 'the last is on the left').toBeLessThan(/** @type {any} */ (second).x);
    // the edge belongs to the current link wherever it is: move the mark to the last link, which is the one on the left
    await page.evaluate(() => {
      const links = document.querySelectorAll('#bar > a');
      links[0].removeAttribute('aria-current');
      links[4].setAttribute('aria-current', 'page');
    });
    const edge = await styleOf(link(page, 5), ['left', 'width', 'content'], '::before');
    expect(edge.content).not.toBe('none');
    expect(Math.abs(px(edge.width) - /** @type {any} */ (last).width)).toBeLessThanOrEqual(EPS);
    expect(Math.abs(px(edge.left)), 'it starts at the edge of the link').toBeLessThanOrEqual(EPS);
    expect((await styleOf(link(page, 1), ['content'], '::before')).content).toBe('none');
    await page.keyboard.press('Tab');
    await link(page, 3).focus();
    const ring = await read(link(page, 3), ['outline-style', 'outline-width']);
    expect([ring['outline-style'], ring['outline-width']]).toEqual(['solid', '2px']);
  });
});

test.describe('tabbar: axe', () => {
  for (const mode of MODES) {
    test('axe finds nothing serious in ' + mode, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'chromium-nojs', 'axe needs JavaScript');
      await open(page, { mode });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => v.id)).toEqual([]);
    });
  }
});

test.describe('tabbar: no script', () => {
  test('it needs none: the fixture has no script and links the sheet of catalog right after luz.css, and the bar is drawn', async ({ page }) => {
    const source = readFileSync(new URL('./fixtures/tabbar.html', import.meta.url), 'utf-8');
    expect(source).not.toMatch(/<script/i);
    expect(source, 'the viewport reaches under the home indicator, so the safe area is in play').toMatch(/viewport-fit=cover/);
    const links = [...source.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    expect(links.indexOf('/packages/catalog/dist/components/tabbar.css')).toBe(links.indexOf('/packages/core/dist/luz.css') + 1);
    await open(page);
    expect(await value(bar(page), 'position')).toBe('sticky');
    expect(await value(link(page, 1), 'font-weight')).toBe('600');
  });
});
