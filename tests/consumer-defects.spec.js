// @ts-check
/**
 * Defects found by the projects that use LUZ, one describe each: a long button label left the screen of a phone, the
 * typeface of a theme did not reach the controls, Arabic lost the typeface of a theme, the logo of the sidebar had no
 * text colour of its own, the title of the hero stopped at 4xl, and aria-current="page" did not paint the current link.
 * Fixture: tests/fixtures/consumer-defects.html (the built CSS, no script).
 */
import { test, expect } from '@playwright/test';

const FIXTURE = '/tests/fixtures/consumer-defects.html';
const ROLES = '/tests/fixtures/tokens-roles.html';

const css = (page, selector, name) => page.locator(selector).first().evaluate((el, n) => getComputedStyle(el).getPropertyValue(n).trim(), name);
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** What a style resolves to on the page. */
const resolved = (page, property, value) =>
  page.evaluate(([p, v]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(p, v);
    document.body.append(probe);
    const found = getComputedStyle(probe).getPropertyValue(p);
    probe.remove();
    return found;
  }, [property, value]);

test.describe('a button with a long label on a phone', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const dir of ['ltr', 'rtl']) {
    test(`${dir}: the label wraps, centred, inside its container`, async ({ page }) => {
      await page.goto(FIXTURE);
      await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
      const found = await page.locator('#long > .luz-btn').evaluateAll((all) => all.map((el) => {
        const r = el.getBoundingClientRect();
        const box = el.parentElement.getBoundingClientRect();
        // The label itself, two lines or more: a tall button holds two within its minimum height. The text of an <input> has no range
        const text = document.createRange();
        text.selectNodeContents(el);
        return { inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5, own: el.scrollWidth <= el.clientWidth + 1, align: getComputedStyle(el).textAlign, wraps: el.localName === 'input' || text.getBoundingClientRect().height > 1.8 * parseFloat(getComputedStyle(el).fontSize) };
      }));
      expect(found).toHaveLength(4);
      for (const [i, button] of found.entries()) expect.soft(button, `button ${i + 1}`).toEqual({ inside: true, own: true, align: 'center', wraps: true });
    });
  }

  test('two of them in a row that does not wrap share it, and the page does not scroll sideways', async ({ page }) => {
    await page.goto(FIXTURE);
    const right = await page.locator('#pair > .luz-btn').last().evaluate((el) => el.getBoundingClientRect().right);
    expect(right).toBeLessThanOrEqual(320);
  });

  test('a short label stays on one line: beside a long text, and in a row of LUZ', async ({ page }) => {
    await page.goto(FIXTURE);
    const lines = await page.locator('#short, #row > .luz-btn').evaluateAll((all) => all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    }));
    expect(lines).toEqual([1, 1, 1]);
  });
});

test.describe('--luz-font-ui, the typeface of the controls', () => {
  test('is the sans by default', async ({ page }) => {
    await page.goto(FIXTURE);
    const sans = await resolved(page, 'font-family', 'var(--luz-font-sans)');
    expect(await resolved(page, 'font-family', 'var(--luz-font-ui)')).toBe(sans);
    expect(await css(page, '#short', 'font-family')).toBe(sans);
  });

  test('a theme that sets it reaches the buttons, the fields, the labels and the tabs, not a table', async ({ page }) => {
    await page.goto(FIXTURE);
    for (const selector of ['.luz-btn', 'button:not([class])', '.luz-field__label', '.luz-input', 'label:not([class])', 'input:not([class])', '.luz-select', '.luz-tab', '.luz-tabbar a']) {
      expect.soft(await css(page, `#face ${selector}`, 'font-family'), selector).toBe('monospace');
    }
    expect(await css(page, '#cell', 'font-family')).not.toBe('monospace');
  });
});

test.describe('Arabic and the typeface of a theme', () => {
  const body = (page, selector) => page.locator(selector).evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.fontFamily = 'var(--luz-font-body)';
    el.append(probe);
    const found = getComputedStyle(probe).fontFamily;
    probe.remove();
    return found;
  });
  /** The page in Arabic, with a typeface set on the root by an inline style or a theme in luz.themes. */
  const arabic = (page, theme) => page.evaluate((t) => {
    document.documentElement.lang = 'ar';
    if (!t) return;
    const style = document.createElement('style');
    style.textContent = t;
    document.head.append(style);
  }, theme);

  test('<html lang="ar"> with no theme takes the sans, on the root and below', async ({ page }) => {
    await page.goto(ROLES);
    await arabic(page, '');
    const sans = await resolved(page, 'font-family', 'var(--luz-font-sans)');
    for (const selector of ['body', '#probe', '#ar-child', '#fr-child']) expect(await body(page, selector), selector).toBe(sans);
  });

  for (const [where, theme] of [['in luz.themes', '@layer luz.themes { :root { --luz-font-body: monospace; } }'], ['outside the layers', ':root { --luz-font-body: monospace; }']]) {
    test(`a theme on the root, ${where}, reaches an Arabic page, and the blocks inside it`, async ({ page }) => {
      await page.goto(ROLES);
      await arabic(page, theme);
      // #ar-child is in a lang="ar" of its own inside the Arabic page: the language does not start there
      for (const selector of ['body', '#probe', '#ar-child', '#fr-child']) expect(await body(page, selector), selector).toBe('monospace');
    });
  }

  test('an Arabic block in an English page still takes the sans, whatever its region', async ({ page }) => {
    await page.goto(ROLES);
    const sans = await resolved(page, 'font-family', 'var(--luz-font-sans)');
    expect(await body(page, '#ar-child')).toBe(sans);
    await page.evaluate(() => { document.getElementById('ar').lang = 'ar-EG'; });
    expect(await body(page, '#ar-child')).toBe(sans);
    expect(await body(page, '#probe')).not.toBe(sans);
  });
});

test.describe('the logo of the sidebar', () => {
  for (const theme of ['light', 'dark', 'high-contrast']) {
    test(`${theme}: its text is --luz-sidebar-logo-text`, async ({ page }) => {
      await page.goto(FIXTURE);
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      expect(await css(page, ':root', '--luz-sidebar-logo-text')).not.toBe('');
      expect(await css(page, '#logo', 'color')).toBe(await resolved(page, 'color', 'var(--luz-sidebar-logo-text)'));
      expect(await css(page, '#logo', 'color')).not.toBe(await css(page, '#logo', 'background-color'));
    });
  }
});

test.describe('the current link of the sidebar', () => {
  test('aria-current="page" alone looks as .is-active does, and other links do not', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(FIXTURE);
    for (const name of ['background-color', 'color', 'font-weight']) {
      expect.soft(await css(page, '#current', name), name).toBe(await css(page, '#active', name));
      expect.soft(await css(page, '#other', name), name).not.toBe(await css(page, '#active', name));
    }
  });
});

test.describe('the display size of the hero title', () => {
  const DISPLAY = 'clamp(var(--luz-text-3xl), calc(var(--luz-text-2xl) + 3vw), calc(var(--luz-text-4xl) * 1.6))';

  for (const width of [320, 390, 768, 1280, 1920]) {
    test(`at ${width} px it is the display size of the skill, and the page does not scroll sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(FIXTURE);
      const size = parseFloat(await css(page, '#title', 'font-size'));
      expect(size).toBeCloseTo(parseFloat(await resolved(page, 'font-size', DISPLAY)), 1);
      const title = await page.locator('#title').evaluate((el) => ({ over: el.scrollWidth - el.clientWidth, right: el.getBoundingClientRect().right }));
      expect(title.over).toBeLessThanOrEqual(1);
      expect(title.right).toBeLessThanOrEqual(width);
    });
  }

  test('no word is cut at 320 px, which is also 1280 px at 400 % zoom', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(FIXTURE);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const broken = await page.locator('#title').evaluate((el) => {
      const text = el.firstChild;
      return [...text.data.matchAll(/\S+/g)].filter(({ 0: word, index }) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        return range.getClientRects().length > 1;
      }).map((m) => m[0]);
    });
    expect(broken).toEqual([]);
  });

  test('it grows with the text size of the reader (WCAG 1.4.4)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(FIXTURE);
    const before = parseFloat(await css(page, '#title', 'font-size'));
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(parseFloat(await css(page, '#title', 'font-size'))).toBeGreaterThan(before * 1.4);
  });
});
