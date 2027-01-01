// @ts-check
/**
 * @luz-ds/core/toast: showToast() and closeToast(), an opt-in module that luz.js does not load. tests/fixtures/toast.html imports
 * the built module and leaves its two functions on `window.toast`; the clock of the page is Playwright's, so no test waits.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MODES } from './helpers/design-tokens.js';

const REGION = '.luz-toast-region';
const toasts = (page) => page.locator('.luz-toast');
/** Shows a toast; an `action` counts its presses in window.pressed. */
const show = (page, message, options = {}) =>
  page.evaluate(([text, { action, ...rest }]) => {
    window.pressed ??= 0;
    window.last = window.toast.showToast(text, action ? { ...rest, action: { label: action, onClick: () => { window.pressed += 1; } } } : rest);
  }, [message, options]);

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.goto('/tests/fixtures/toast.html');
  await page.waitForFunction(() => window.toast);
  // From here time only passes when a test says so
  await page.clock.pauseAt(3_600_000);
});

test('importing it does nothing; the first toast comes into a polite region that was there before it (4.1.3)', async ({ page }) => {
  await expect(page.locator(REGION)).toHaveCount(0);
  await show(page, 'Draft saved.', { kind: 'Saved' });
  const region = page.locator(REGION);
  await expect(region).toHaveAttribute('role', 'status');
  await expect(region).toHaveAttribute('aria-atomic', 'false');
  expect(await region.evaluate((el) => [el.childElementCount, getComputedStyle(el).display, el.matches(':popover-open')]), 'empty, and not hidden').toEqual([0, 'flex', true]);
  await page.clock.runFor(100);
  await expect(toasts(page)).toHaveCount(1);
  await expect(page.locator('.luz-toast__kind')).toHaveText('Saved');
  await expect(page.locator('.luz-toast__msg')).toHaveText('Draft saved.');
  // The second one finds the region: no wait, no second region
  await show(page, 'Link copied.');
  await expect(toasts(page)).toHaveCount(2);
  await expect(page.locator(REGION)).toHaveCount(1);
  await expect(page.locator('.luz-toast__kind')).toHaveCount(1);
});

test('two at once on a page that had none both wait for the region, and keep their order', async ({ page }) => {
  await page.evaluate(() => { window.toast.showToast('One'); window.toast.showToast('Two'); });
  await expect(toasts(page)).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(page.locator('.luz-toast__msg')).toHaveText(['One', 'Two']);
});

test('the text is text, never HTML', async ({ page }) => {
  await show(page, '<img src=x onerror="window.bad=1">', { kind: '<b>K</b>', action: '<i>Go</i>' });
  await page.clock.runFor(100);
  await expect(page.locator('.luz-toast__msg')).toHaveText('<img src=x onerror="window.bad=1">');
  await expect(page.locator('.luz-toast :is(img, b, i)')).toHaveCount(0);
});

test('it goes after 6 seconds, and a shorter time is raised to 5', async ({ page }) => {
  await show(page, 'One');
  await page.clock.runFor(100);
  await show(page, 'Two', { duration: 10 });
  await page.clock.runFor(4900);
  await expect(toasts(page)).toHaveCount(2);
  await page.clock.runFor(200);
  await expect(toasts(page)).toHaveText([/One/]);
  await page.clock.runFor(1000);
  await expect(toasts(page)).toHaveCount(0);
});

test('a new toast does not give more time to the one before it', async ({ page }) => {
  await show(page, 'One');
  await page.clock.runFor(4100);
  await show(page, 'Two');
  await page.clock.runFor(2100);
  await expect(toasts(page)).toHaveText([/Two/]);
});

test('an error, a toast with an action and a duration of 0 stay', async ({ page }) => {
  await show(page, 'Not saved.', { kind: 'Error', error: true });
  await page.clock.runFor(100);
  await show(page, 'Archived.', { action: 'Undo' });
  await show(page, 'Stays.', { duration: 0 });
  await page.clock.runFor(120_000);
  await expect(toasts(page)).toHaveCount(3);
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await page.evaluate(() => window.pressed)).toBe(1);
  await expect(toasts(page), 'the action closes its toast').toHaveCount(2);
});

test('the clock stops while the pointer is on a toast (2.2.1)', async ({ page }) => {
  await show(page, 'One');
  await page.clock.runFor(100);
  await toasts(page).hover();
  await page.clock.runFor(60_000);
  await expect(toasts(page)).toHaveCount(1);
  await page.mouse.move(900, 10);
  await page.clock.runFor(5900);
  await expect(toasts(page), 'the whole time again').toHaveCount(1);
  await page.clock.runFor(200);
  await expect(toasts(page)).toHaveCount(0);
});

test('the clock stops while the focus is in a toast, also with the pointer gone', async ({ page }) => {
  await show(page, 'One');
  await page.clock.runFor(100);
  await toasts(page).hover();
  await page.locator('.luz-toast__close').focus();
  await page.mouse.move(900, 10);
  await page.clock.runFor(60_000);
  await expect(toasts(page)).toHaveCount(1);
  await page.locator('#before').focus();
  await page.clock.runFor(6100);
  await expect(toasts(page)).toHaveCount(0);
});

test('showing one does not move the focus; closing from inside gives it to the next toast, then back to where it was', async ({ page }) => {
  await page.locator('#before').focus();
  await show(page, 'One');
  await page.clock.runFor(100);
  await show(page, 'Two');
  await expect(page.locator('#before')).toBeFocused();
  const close = page.getByRole('button', { name: 'Dismiss notification' });
  await expect(close).toHaveCount(2);
  await close.first().focus();
  await page.keyboard.press('Enter');
  await expect(toasts(page)).toHaveText([/Two/]);
  await expect(close).toBeFocused();
  await page.keyboard.press('Space');
  await expect(toasts(page)).toHaveCount(0);
  await expect(page.locator('#before')).toBeFocused();
});

test('closeToast() from outside leaves the focus alone, also before the toast is placed', async ({ page }) => {
  await page.locator('#before').focus();
  await show(page, 'One');
  await page.evaluate(() => window.toast.closeToast(window.last));
  await page.clock.runFor(200);
  await expect(toasts(page)).toHaveCount(0);
  await show(page, 'Two', { error: true });
  await page.evaluate(() => window.toast.closeToast(window.last));
  await expect(toasts(page)).toHaveCount(0);
  await expect(page.locator('#before')).toBeFocused();
});

test('the close button is named in the language of the page, and by data-luz-label-dismiss', async ({ page }) => {
  await page.evaluate(() => { document.documentElement.lang = 'es'; });
  await show(page, 'Guardado.');
  await page.clock.runFor(100);
  await expect(page.locator('.luz-toast__close')).toHaveAttribute('aria-label', 'Cerrar el aviso');
  await page.evaluate(() => { document.body.setAttribute('data-luz-label-dismiss', 'Fermer'); });
  await show(page, 'Enregistré.');
  await expect(page.locator('.luz-toast__close').last()).toHaveAttribute('aria-label', 'Fermer');
});

test('with a modal open the toast is in it, so it can be read and pressed; when the dialog closes the page keeps it', async ({ page }) => {
  await page.locator('#open').click();
  await show(page, 'Saved.', { error: true });
  await page.clock.runFor(100);
  await expect(page.locator(`#dialog > ${REGION} > .luz-toast`)).toHaveCount(1);
  // On top of the backdrop, in the corner of the window and not of the dialog
  const top = await page.locator('.luz-toast__close').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el && r.x < window.innerWidth / 2 && r.bottom > window.innerHeight - 100;
  });
  expect(top).toBe(true);
  await page.locator('#leave').click();
  await page.clock.runFor(100);
  await expect(page.locator(`body > ${REGION} > .luz-toast`)).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(toasts(page)).toHaveCount(0);
});

test('several at once fit a 320 by 256 window: they scroll, nothing goes off the side, and the page under stays usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await show(page, 'One', { error: true });
  await page.clock.runFor(100);
  for (const text of ['Two', 'Three', 'Four', 'Five']) await show(page, text, { error: true });
  const box = await page.locator(REGION).evaluate((el) => ({
    top: el.getBoundingClientRect().top, right: el.getBoundingClientRect().right, scrolls: el.scrollHeight > el.clientHeight, atEnd: el.scrollTop > 0, side: document.documentElement.scrollWidth,
  }));
  expect(box).toEqual({ top: 0, right: 320, scrolls: true, atEnd: true, side: 320 });
  // An empty region takes no press
  await page.evaluate(() => { for (const el of document.querySelectorAll('.luz-toast')) window.toast.closeToast(el); });
  expect(await page.evaluate(() => document.elementFromPoint(8, window.innerHeight - 8)?.closest('.luz-toast-region'))).toBeNull();
});

test('it is in the start corner, on the right in a right-to-left page, and nothing moves', async ({ page }) => {
  await show(page, 'One', { error: true });
  await page.clock.runFor(100);
  const x = () => toasts(page).evaluate((el) => el.getBoundingClientRect().left + el.offsetWidth / 2 < window.innerWidth / 2);
  expect(await x()).toBe(true);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  expect(await x()).toBe(false);
  expect(await toasts(page).evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});

test('forced colors: the toast has an edge and its buttons a focus ring', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await show(page, 'One', { action: 'Undo' });
  await page.clock.runFor(100);
  expect(await toasts(page).evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');
  await page.locator('#open').focus();
  await page.keyboard.press('Tab');
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo, 'Tab reaches it after the page').toBeFocused();
  expect(await undo.evaluate((el) => `${getComputedStyle(el).outlineWidth} ${getComputedStyle(el).outlineStyle}`)).toBe('2px solid');
});

for (const mode of MODES) {
  test(`has no axe violation in ${mode}, and its buttons are 24 px at least`, async ({ page }) => {
    await page.evaluate((m) => { document.documentElement.dataset.theme = m; }, mode);
    await show(page, 'Archived.', { kind: 'Done', action: 'Undo' });
    await page.clock.runFor(100);
    for (const button of await page.locator('.luz-toast button').all()) {
      const box = await button.boundingBox();
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
    await page.clock.resume(); // axe needs its own timers; a toast with an action stays
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([]);
  });
}
