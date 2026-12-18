// @ts-check
/**
 * One chevron says that a control opens (DESIGN.md DR-18). The dropdown's button, the language switch's button, the summary of a
 * submenu and the picker of a select draw the tokens' chevron (--luz-icon-chevron) after their label: a mask painted with the text
 * colour, the size of the text, turned over while the list is open, with no border, glyph or SVG of its own. The floating lists
 * that open from them are built alike (DR-3): the double extra small step from the control, the same padding, a divider edge and
 * rows with the small radius. The accordion's chevron is in tests/accordion-chevron.spec.js.
 *
 * Facts, not pixels: every figure is what the token gives, read next to the element with a probe, never typed. The fixture has no
 * script (popovers and details open by themselves), so the spec needs none. Motion is reduced unless the test is about motion:
 * the duration tokens are 0 then, so a state is read where the change ends.
 */
import { test, expect } from '@playwright/test';
import { MODES } from './helpers/design-tokens.js';

const FIXTURE = '/tests/fixtures/chevron.html';

async function open(page, { mode = 'light', motion = false, width = 1280 } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: motion ? 'no-preference' : 'reduce' });
  await page.goto(FIXTURE);
  await page.evaluate((m) => (document.documentElement.dataset.theme = m), mode);
}

/** Computed values of `props` (kebab-case) of an element, or of one of its pseudo-elements. */
const read = (page, selector, props, pseudo = null) =>
  page.locator(selector).first().evaluate(
    (el, [list, p]) => {
      const cs = getComputedStyle(el, p);
      return Object.fromEntries(list.map((n) => [n, cs.getPropertyValue(n)]));
    },
    [props, pseudo],
  );

/** What `property: var(--token)` computes to, read on a probe: the figure a rule that reads the token must give. */
const tokenOf = (page, property, token) =>
  page.evaluate(
    ([prop, name]) => {
      const probe = document.createElement('span');
      probe.style.setProperty(prop, `var(${name})`);
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      document.body.append(probe);
      const v = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return v;
    },
    [property, token],
  );

const px = (text) => Number.parseFloat(text);
const rect = (page, selector) => page.locator(selector).first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
});
const anchored = (page) => page.evaluate(() => globalThis.CSS.supports('position-anchor', '--x') && globalThis.CSS.supports('inset-block-start', 'anchor(end)'));
const baseSelect = (page) => page.evaluate(() => globalThis.CSS.supports('appearance', 'base-select'));

/** The controls that open something: where the chevron is, how to open them, what makes them look open. */
const CONTROLS = [
  { name: "the dropdown's button", host: '#dd-btn', pseudo: '::after', opener: '#dd-btn', forced: 'ButtonText' },
  { name: "the language switch's button", host: '#ls-btn', pseudo: '::after', opener: '#ls-btn', forced: 'ButtonText' },
  { name: "the submenu's summary", host: '#sub-sum', pseudo: '::after', opener: '#sub-sum', forced: 'CanvasText' },
];

test.describe('the chevron of a control that opens', () => {
  for (const c of CONTROLS) {
    test(`${c.name} draws the token's chevron as a mask the size of its text, in its text colour, with no border of its own`, async ({ page }) => {
      await open(page);
      const chevron = await read(page, c.host, ['content', 'mask-image', 'width', 'height', 'background-color', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'transform'], c.pseudo);
      const host = await read(page, c.host, ['font-size', 'color']);
      expect(chevron.content, 'it exists').toMatch(/^["']{2}$/);
      expect(chevron['mask-image'], 'the token, as the mask').toBe(await tokenOf(page, 'mask-image', '--luz-icon-chevron'));
      expect(chevron['mask-image']).toContain('data:image/svg+xml');
      expect(px(chevron.width), 'one em wide').toBeCloseTo(px(host['font-size']), 1);
      expect(px(chevron.height), 'one em high').toBeCloseTo(px(host['font-size']), 1);
      expect(chevron['background-color'], 'painted with the text colour').toBe(host.color);
      for (const side of ['top', 'right', 'bottom', 'left']) expect(chevron[`border-${side}-width`], `no border to rotate into a corner (${side})`).toBe('0px');
      expect(chevron.transform, 'no rotated box').toBe('none');
    });

    test(`${c.name}: the chevron points down while closed and is turned over while open`, async ({ page }) => {
      await open(page);
      expect(['none', '0deg']).toContain((await read(page, c.host, ['rotate'], c.pseudo)).rotate);
      await page.locator(c.opener).click();
      expect((await read(page, c.host, ['rotate'], c.pseudo)).rotate).toBe('180deg');
      await page.locator(c.opener).click();
      expect(['none', '0deg'], 'and back when it closes').toContain((await read(page, c.host, ['rotate'], c.pseudo)).rotate);
    });

    test(`${c.name}: the turn takes the base duration with the standard easing`, async ({ page }) => {
      await open(page, { motion: true });
      const t = await read(page, c.host, ['transition-property', 'transition-duration', 'transition-timing-function'], c.pseudo);
      expect(t['transition-property']).toContain('rotate');
      expect(t['transition-duration']).toBe(await tokenOf(page, 'transition-duration', '--luz-duration-base'));
      expect(t['transition-timing-function']).toBe(await tokenOf(page, 'transition-timing-function', '--luz-easing-standard'));
    });

    test(`forced colors: ${c.name} keeps a chevron in the system colour ${c.forced}`, async ({ page }) => {
      await open(page);
      await page.emulateMedia({ forcedColors: 'active' });
      const chevron = await read(page, c.host, ['background-color', 'mask-image'], c.pseudo);
      const system = await page.evaluate((color) => {
        const probe = document.createElement('span');
        probe.style.color = color;
        document.body.append(probe);
        const v = getComputedStyle(probe).color;
        probe.remove();
        return v;
      }, c.forced);
      expect(chevron['background-color'], 'not transparent').not.toBe('rgba(0, 0, 0, 0)');
      expect(chevron['background-color']).toBe(system);
      expect(chevron['mask-image']).toContain('data:image/svg+xml');
    });
  }

  test('the select draws the token as its picker icon, and turns it over while the list is open', async ({ page }) => {
    await open(page);
    test.skip(!(await baseSelect(page)), 'the picker icon is the browser own, under appearance: base-select');
    const icon = await read(page, '#sel', ['content', 'mask-image', 'width', 'height', 'background-color'], '::picker-icon');
    const host = await read(page, '#sel', ['font-size', 'color']);
    expect(icon['mask-image']).toBe(await tokenOf(page, 'mask-image', '--luz-icon-chevron'));
    expect(px(icon.width)).toBeCloseTo(px(host['font-size']), 1);
    expect(px(icon.height)).toBeCloseTo(px(host['font-size']), 1);
    expect(icon['background-color'], 'painted with the text colour').toBe(host.color);
    await page.locator('#sel').click();
    await expect.poll(() => page.locator('#sel').evaluate((el) => el.matches(':open'))).toBe(true);
    expect((await read(page, '#sel', ['rotate'], '::picker-icon')).rotate).toBe('180deg');
  });

  test('an option of the select list under the pointer takes the hover surface', async ({ page }) => {
    await open(page);
    test.skip(!(await baseSelect(page)), 'the list is the browser own, under appearance: base-select');
    await page.locator('#sel').click();
    await expect.poll(() => page.locator('#sel').evaluate((el) => el.matches(':open'))).toBe(true);
    await page.locator('#sel option', { hasText: 'France' }).hover();
    expect((await read(page, '#sel option:nth-of-type(2)', ['background-color']))['background-color']).toBe(await tokenOf(page, 'background-color', '--luz-surface-hover'));
  });

  test('forced colors: the select keeps its picker icon in a system colour', async ({ page }) => {
    await open(page);
    test.skip(!(await baseSelect(page)), 'the picker icon is the browser own, under appearance: base-select');
    await page.emulateMedia({ forcedColors: 'active' });
    const icon = await read(page, '#sel', ['background-color', 'mask-image'], '::picker-icon');
    expect(icon['background-color']).not.toBe('rgba(0, 0, 0, 0)');
    expect(icon['mask-image']).toContain('data:image/svg+xml');
  });
});

test.describe('the header of the site', () => {
  // The tools of the header are icons (44 px, never wider than 48): the language button has no name and no chevron beside its globe.
  // A guard: it holds on the base too, where no button has a chevron; it fails if the chevron comes into the header's button
  for (const route of ['/', '/docs/']) {
    for (const width of [800, 1280]) {
      test(`at ${width} px the language button of ${route} stays an icon, at most 48 px wide`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(route);
        const button = page.locator('.site-header .luz-lang-switch__button');
        await expect(button).toBeVisible();
        const box = await button.boundingBox();
        expect(box?.width).toBeLessThanOrEqual(48);
        expect(box?.width).toBeGreaterThanOrEqual(44);
        const after = await button.evaluate((el) => {
          const cs = getComputedStyle(el, '::after');
          return { display: cs.display, width: cs.width };
        });
        expect(after.display === 'none' || after.width === 'auto' || Number.parseFloat(after.width) === 0, `no chevron beside the globe: ${JSON.stringify(after)}`).toBe(true);
      });
    }
  }
});

test.describe('the dropdown that the chevron belongs to', () => {
  for (const mode of MODES) {
    test(`while the list is open the button keeps the pressed surface, in ${mode}`, async ({ page }) => {
      await open(page, { mode });
      await page.locator('#dd-btn').click();
      await expect(page.locator('#dd-menu')).toBeVisible();
      const open_ = await read(page, '#dd-btn', ['background-color', 'color']);
      expect(open_['background-color']).toBe(await tokenOf(page, 'background-color', '--luz-surface-pressed'));
      expect(open_.color).toBe(await tokenOf(page, 'color', '--luz-text-primary'));
    });
  }

  test('the list has a divider edge, the double extra small padding and opens the double extra small step under its button', async ({ page }) => {
    await open(page);
    await page.locator('#dd-btn').click();
    const menu = await read(page, '#dd-menu', ['border-top-color', 'border-top-width', 'padding-top', 'padding-left', 'border-top-left-radius']);
    expect(menu['border-top-width']).toBe('1px');
    expect(menu['border-top-color']).toBe(await tokenOf(page, 'border-top-color', '--luz-divider'));
    expect(menu['padding-top']).toBe(await tokenOf(page, 'padding-top', '--luz-space-2xs'));
    expect(menu['padding-left']).toBe(await tokenOf(page, 'padding-top', '--luz-space-2xs'));
    expect(menu['border-top-left-radius']).toBe(await tokenOf(page, 'border-top-left-radius', '--luz-radius-md'));
    if (await anchored(page)) {
      const [button, list] = [await rect(page, '#dd-btn'), await rect(page, '#dd-menu')];
      expect(list.top - button.bottom).toBeCloseTo(px(await tokenOf(page, 'padding-top', '--luz-space-2xs')), 0);
    }
  });
});

test.describe('the submenu that the chevron belongs to', () => {
  test('its box opens the double extra small step under the button, with the double extra small padding and a divider edge', async ({ page }) => {
    await open(page);
    await page.locator('#sub-sum').click();
    await expect(page.locator('#sub-list')).toBeVisible();
    const box = await read(page, '#sub-list', ['padding-top', 'padding-right', 'padding-bottom', 'border-top-color', 'border-top-width', 'border-top-left-radius']);
    const step = await tokenOf(page, 'padding-top', '--luz-space-2xs');
    expect(box['padding-top']).toBe(step);
    expect(box['padding-right']).toBe(step);
    expect(box['padding-bottom']).toBe(step);
    expect(box['border-top-width']).toBe('1px');
    expect(box['border-top-color']).toBe(await tokenOf(page, 'border-top-color', '--luz-divider'));
    expect(box['border-top-left-radius']).toBe(await tokenOf(page, 'border-top-left-radius', '--luz-radius-md'));
    const [button, list] = [await rect(page, '#sub-sum'), await rect(page, '#sub-list')];
    expect(list.top - button.bottom).toBeCloseTo(px(step), 0);
  });

  test('its rows have the small radius and the small inline step, and take the hover surface', async ({ page }) => {
    await open(page);
    await page.locator('#sub-sum').click();
    await page.locator('#sub-link').hover();
    const row = await read(page, '#sub-link', ['border-top-left-radius', 'padding-left', 'padding-right', 'background-color']);
    expect(row['border-top-left-radius']).toBe(await tokenOf(page, 'border-top-left-radius', '--luz-radius-sm'));
    expect(row['padding-left']).toBe(await tokenOf(page, 'padding-top', '--luz-space-sm'));
    expect(row['padding-right']).toBe(await tokenOf(page, 'padding-top', '--luz-space-sm'));
    expect(row['background-color']).toBe(await tokenOf(page, 'background-color', '--luz-surface-hover'));
  });
});

test.describe('the language switch that the chevron belongs to', () => {
  test('its list has the double extra small padding and a divider edge, and its rows the small radius, not the medium one', async ({ page }) => {
    await open(page);
    await page.locator('#ls-btn').click();
    await expect(page.locator('#ls-menu')).toBeVisible();
    const menu = await read(page, '#ls-menu', ['padding-top', 'padding-left', 'border-top-color']);
    expect(menu['padding-top']).toBe(await tokenOf(page, 'padding-top', '--luz-space-2xs'));
    expect(menu['padding-left']).toBe(await tokenOf(page, 'padding-top', '--luz-space-2xs'));
    expect(menu['border-top-color']).toBe(await tokenOf(page, 'border-top-color', '--luz-divider'));
    const row = (await read(page, '#ls-es', ['border-top-left-radius']))['border-top-left-radius'];
    expect(row).toBe(await tokenOf(page, 'border-top-left-radius', '--luz-radius-sm'));
    expect(row).not.toBe(await tokenOf(page, 'border-top-left-radius', '--luz-radius-md'));
  });

  test('its list opens the double extra small step under the button where anchor positioning exists', async ({ page }) => {
    await open(page);
    test.skip(!(await anchored(page)), 'no anchor positioning: the list sits at --luz-lang-switch-top');
    await page.locator('#ls-btn').click();
    const [button, list] = [await rect(page, '#ls-btn'), await rect(page, '#ls-menu')];
    expect(list.top - button.bottom).toBeCloseTo(px(await tokenOf(page, 'padding-top', '--luz-space-2xs')), 0);
  });

  test('the chevron is the extra small step from the name: its own margin and the gap of the button', async ({ page }) => {
    await open(page);
    const gap = (await read(page, '#ls-btn', ['column-gap']))['column-gap'];
    const margin = (await read(page, '#ls-btn', ['margin-inline-start'], '::after'))['margin-inline-start'];
    expect(px(gap) + px(margin)).toBeCloseTo(px(await tokenOf(page, 'padding-top', '--luz-space-xs')), 1);
  });

  test('below 360 px the globe shows alone, as the name does: no chevron', async ({ page }) => {
    await open(page, { width: 320 });
    expect((await read(page, '#ls-btn', ['display'], '::after')).display).toBe('none');
  });
});
