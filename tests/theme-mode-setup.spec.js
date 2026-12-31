// @ts-check
/**
 * Setting up the color mode of a project: what every site had to write by hand.
 *
 *  - the first mode (`default-mode`, data-default-mode on the boot script) and
 *    the storage key (`storage-key`, data-storage-key);
 *  - a group with no Auto radio: the button shows the mode in use;
 *  - no jump and no flash of the radios between the boot script and the element,
 *    and nothing hidden that works when the element never comes;
 *  - the published boot script inlined, under a CSP with its hash.
 *
 * The pages are tests/fixtures/theme-mode-boot.html with its markup edited on
 * the way to the browser. No attribute at all: tests/theme-mode.spec.js and
 * tests/theme-mode-boot.spec.js.
 */
import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const PAGE = '/tests/fixtures/theme-mode-boot.html';
const BOOT_TAG = '<script src="/packages/core/dist/theme-boot.min.js"></script>';
const BUTTON = 'luz-theme-mode .luz-theme-mode__button';
const GROUP = 'luz-theme-mode .luz-theme-mode__group';
const CHUNK = '**/theme-mode.min.js';

test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, 'needs JavaScript');

/** Serve the fixture with these replacements, every one of which must apply. */
async function serve(page, edits, headers = {}) {
  await page.route(`**${PAGE}`, async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    for (const [from, to] of edits) {
      const next = body.replace(from, () => to);
      expect(next, `the fixture has ${from}`).not.toBe(body);
      body = next;
    }
    await route.fulfill({ response, body, headers: { ...response.headers(), ...headers } });
  });
}

const bootWith = (attributes) => [BOOT_TAG, BOOT_TAG.replace('<script', `<script ${attributes}`)];
const elementWith = (attributes) => ['<luz-theme-mode id="mode">', `<luz-theme-mode id="mode" ${attributes}>`];
const without = (value) => [new RegExp(`<label[^>]*><input[^>]*value="${value}"[\\s\\S]*?</label>`), ''];
const DARK = [bootWith('data-default-mode="dark"'), elementWith('default-mode="dark"')];

const mode = (page) => page.evaluate(() => document.documentElement.getAttribute('data-mode'));
const atParse = (page) => page.evaluate(() => window.__atParse?.mode);
const stored = (page, key = 'luz-theme') => page.evaluate((k) => localStorage.getItem(k), key);
const checked = (page) => page.evaluate(() => document.querySelector('luz-theme-mode input:checked')?.value);
const named = (page, name) => expect(page.locator(BUTTON)).toHaveAccessibleName(`Color mode: ${name}`);
/** The drawing in the button is the one of this radio's label. */
const showsIconOf = async (page, value) => {
  const [drawn, own] = await page.evaluate((v) => [
    document.querySelector('.luz-theme-mode__button svg')?.innerHTML,
    document.querySelector(`luz-theme-mode input[value="${v}"]`)?.closest('label')?.querySelector('svg')?.innerHTML,
  ], value);
  expect(drawn).toBeTruthy();
  expect(drawn).toBe(own);
};

test.describe('the first mode', () => {
  test('default-mode="dark": dark before any module, on the button and the radio, and not stored', async ({ page }) => {
    await serve(page, DARK);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    expect(await atParse(page), 'the boot script').toBe('dark');
    await named(page, 'Dark');
    await showsIconOf(page, 'dark');
    expect(await mode(page)).toBe('dark');
    expect(await checked(page)).toBe('dark');
    expect(await stored(page)).toBeNull();
    expect(await page.evaluate(() => { const el = document.querySelector('luz-theme-mode'); return [el.choice, el.mode]; })).toEqual(['dark', 'dark']);
  });

  test('works on the element alone, with no boot script', async ({ page }) => {
    await serve(page, [[BOOT_TAG, ''], elementWith('default-mode="dark"')]);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    await named(page, 'Dark');
    expect(await mode(page)).toBe('dark');
  });

  test('a visitor who asks the system for more contrast gets it, until they choose', async ({ page }) => {
    await serve(page, DARK);
    await page.emulateMedia({ colorScheme: 'dark', contrast: 'more' });
    await page.goto(PAGE);
    expect(await atParse(page)).toBe('high-contrast');
    await named(page, 'High contrast');
    expect(await mode(page)).toBe('high-contrast');
    await page.emulateMedia({ contrast: 'no-preference' });
    await expect.poll(() => mode(page)).toBe('dark');
    await named(page, 'Dark');
    await page.emulateMedia({ contrast: 'more' });
    await named(page, 'High contrast');
    // Chosen: dark stays dark
    await page.evaluate(() => { document.querySelector('luz-theme-mode').choice = 'dark'; });
    expect(await mode(page)).toBe('dark');
    expect(await stored(page)).toBe('dark');
    await page.reload();
    expect(await atParse(page)).toBe('dark');
    await named(page, 'Dark');
  });

  test('the color scheme of the system does not move it', async ({ page }) => {
    await serve(page, [bootWith('data-default-mode="light"'), elementWith('default-mode="light"')]);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(PAGE);
    await named(page, 'Light');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForTimeout(200);
    expect(await mode(page)).toBe('light');
  });

  test('Auto is then a choice: it is stored, follows the system and is kept by a reload', async ({ page }) => {
    await serve(page, DARK);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    await named(page, 'Dark');
    await page.locator(BUTTON).click();
    await named(page, 'High contrast');
    await page.locator(BUTTON).click();
    await named(page, 'Auto');
    expect(await mode(page)).toBe('light');
    expect(await stored(page)).toBe('auto');
    await page.reload();
    expect(await atParse(page)).toBe('light');
    await named(page, 'Auto');
  });

  test('a value that is not a mode is ignored', async ({ page }) => {
    await serve(page, [bootWith('data-default-mode="sepia"'), elementWith('default-mode="sepia"')]);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(PAGE);
    expect(await atParse(page)).toBe('dark');
    await named(page, 'Auto');
  });

  test('two elements: a choice reaches the other, also when it is the default it already shows', async ({ page }) => {
    await serve(page, [...DARK, ['<p><a href="#end"', '<luz-theme-mode id="two" default-mode="dark" inline><fieldset class="luz-theme-mode__group"><legend>Two</legend><label><input type="radio" name="two" value="dark">Dark</label><label><input type="radio" name="two" value="high-contrast">High contrast</label></fieldset></luz-theme-mode><p><a href="#end"']]);
    await page.emulateMedia({ contrast: 'more' });
    await page.goto(PAGE);
    await expect(page.locator('#two button')).toHaveAccessibleName('Two: High contrast');
    await page.evaluate(() => { document.querySelector('#mode').choice = 'dark'; });
    await expect(page.locator('#two button')).toHaveAccessibleName('Two: Dark');
    expect(await mode(page)).toBe('dark');
  });
});

test.describe('the storage key', () => {
  test('both read and write their own, and leave luz-theme alone', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('luz-theme', 'high-contrast'));
    await serve(page, [bootWith('data-storage-key="my-mode"'), elementWith('storage-key="my-mode"')]);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    expect(await atParse(page)).toBe('light');
    await named(page, 'Auto');
    await page.locator(BUTTON).click();
    await page.locator(BUTTON).click();
    await named(page, 'Dark');
    expect(await stored(page, 'my-mode')).toBe('dark');
    expect(await stored(page)).toBe('high-contrast');
    await page.reload();
    expect(await atParse(page)).toBe('dark');
    await named(page, 'Dark');
    await page.locator(BUTTON).click();
    await page.locator(BUTTON).click();
    await named(page, 'Auto');
    expect(await stored(page, 'my-mode'), 'Auto, with no default, is nothing stored').toBeNull();
  });
});

test.describe('no Auto radio', () => {
  const NO_AUTO = [without('auto')];

  test('the button and the radio say the mode in use, nothing is stored, and the system is followed', async ({ page }) => {
    await serve(page, NO_AUTO);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(PAGE);
    await named(page, 'Dark');
    await showsIconOf(page, 'dark');
    expect(await checked(page)).toBe('dark');
    expect(await stored(page)).toBeNull();
    await page.emulateMedia({ colorScheme: 'light' });
    await named(page, 'Light');
    await showsIconOf(page, 'light');
    expect(await mode(page)).toBe('light');
    expect(await checked(page)).toBe('light');
    expect(await stored(page)).toBeNull();
    await page.emulateMedia({ contrast: 'more' });
    await named(page, 'High contrast');
  });

  test('the first press goes to the next mode, stores it, and the system no longer moves it', async ({ page }) => {
    await serve(page, NO_AUTO);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(PAGE);
    await named(page, 'Light');
    await page.locator(BUTTON).click();
    await named(page, 'Dark');
    expect(await stored(page)).toBe('dark');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForTimeout(200);
    expect(await mode(page)).toBe('dark');
  });

  test('with light and dark only, high contrast asked by the system is applied and the button still has a name and an icon', async ({ page }) => {
    await serve(page, [...NO_AUTO, without('high-contrast')]);
    await page.emulateMedia({ colorScheme: 'light', contrast: 'more' });
    await page.goto(PAGE);
    await named(page, 'Light');
    await showsIconOf(page, 'light');
    expect(await mode(page)).toBe('high-contrast');
    await page.locator(BUTTON).click();
    await named(page, 'Dark');
    expect(await mode(page)).toBe('dark');
    await page.locator(BUTTON).click();
    await named(page, 'Light');
    expect(await mode(page)).toBe('light');
  });
});

test.describe('from the boot script to the element', () => {
  /** Where everything around the element is, to the tenth of a pixel. */
  const layout = (page) => page.evaluate(() => {
    const at = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((n) => Math.round(n * 10) / 10); };
    return Object.fromEntries([...document.querySelectorAll('h1, #slot, #after, [data-near]')].map((el, i) => [el.id || `${el.localName} ${i}`, at(el)]));
  });
  const SLOT = '<div id="slot">';
  const near = '<span data-near>Near</span>';

  for (const [name, edits] of [
    ['fixed', []],
    ['fixed, in a flex row with a gap', [[SLOT, `<div id="slot" style="display: flex; gap: 20px">${near}`]]],
    ['inline, alone', [elementWith('inline')]],
    ['inline, next to text', [elementWith('inline'), [SLOT, `<div id="slot">${near} `]]],
    ['inline, in a flex row with a gap', [elementWith('inline'), [SLOT, `<div id="slot" style="display: flex; align-items: center; gap: 20px">${near}`]]],
    ['inline, in a flex row that would shrink it', [elementWith('inline'), [SLOT, `<div id="slot" style="display: flex; inline-size: 60px">${near}`]]],
  ]) {
    test(`nothing moves and no radio flashes: ${name}`, async ({ page }) => {
      let release = () => {};
      const held = new Promise((resolve) => (release = () => resolve(undefined)));
      await page.route(CHUNK, async (route) => {
        await held;
        await route.continue();
      });
      await serve(page, edits);
      await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#after')).toBeVisible();
      await expect(page.locator(BUTTON)).toHaveCount(0);
      await expect(page.locator(GROUP)).toBeHidden();
      // A web font that arrives in between would move the text by itself
      await page.evaluate(async () => { await document.fonts.ready; });
      const before = await layout(page);
      release();
      await expect(page.locator(BUTTON)).toBeVisible();
      expect(await layout(page)).toEqual(before);
    });
  }

  test('with no boot script the radios show and work until the element comes', async ({ page }) => {
    await page.route(CHUNK, (route) => route.abort());
    await serve(page, [[BOOT_TAG, '']]);
    await page.goto(PAGE);
    await expect(page.locator(GROUP)).toBeVisible();
    await page.locator('.luz-theme-mode__option', { hasText: 'Dark' }).click();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--luz-surface-page').trim())).toBe('#1c1712');
  });
});

test.describe('the boot script, inline', () => {
  for (const file of ['theme-boot.min.js', 'theme-boot.js']) {
    test(`${file} runs as it is published, under a CSP with its hash, and reads its attributes`, async ({ page }) => {
      const code = readFileSync(`packages/core/dist/${file}`, 'utf-8').trim();
      const hash = createHash('sha256').update(code).digest('base64');
      await serve(
        page,
        [[BOOT_TAG, `<script data-default-mode="dark" data-storage-key="my-mode">${code}</script>`], [/<script>\s*\/\/ A classic script runs[\s\S]*?<\/script>/, '']],
        { 'content-security-policy': `script-src 'self' 'sha256-${hash}'` },
      );
      await page.route('**/luz.min.js', (route) => route.abort());
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(PAGE);
      expect(await mode(page)).toBe('dark');
      // Nothing of the script spilled into the page as text
      expect((await page.locator('body').innerText()).trim()).toMatch(/^Color mode/);
      await page.evaluate(() => localStorage.setItem('my-mode', 'light'));
      await page.reload();
      expect(await mode(page)).toBe('light');
    });
  }
});
