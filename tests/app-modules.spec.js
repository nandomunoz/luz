// @ts-check
/**
 * "LUZ in an app" says of each module whether it works for what a framework writes later, or has to be started. Each row
 * is tried here as an app does it: the page is empty when luz.js and catalog.js run, then the markup arrives.
 *
 * A row of "Works by itself" works with no call at all (an element, once its module is imported). One of "Start it after
 * each render" does nothing until its function is called, and works after. Fixture: tests/fixtures/app-modules.html.
 */
import { test, expect } from '@playwright/test';
import { ALONE, START, appTable, colorCode } from './helpers/app-modules.js';

const FIXTURE = '/tests/fixtures/app-modules.html';
const radio = (value) => `<label><input type="radio" name="mode" value="${value}"${value === 'auto' ? ' checked' : ''}>${value}</label>`;
const MODE = `<luz-theme-mode><fieldset><legend>Color mode</legend>${['auto', 'light', 'dark'].map(radio).join('')}</fieldset></luz-theme-mode>`;
const TIME = (attrs) => `<luz-theme-time${attrs}>${MODE}<fieldset><legend>Time of day</legend>
  <input type="radio" name="moment" aria-label="Morning" value="morning" data-from="07:00" data-theme="light" data-default>
  <input type="radio" name="moment" aria-label="Night" value="night" data-from="22:00" data-theme="dark" data-default></fieldset></luz-theme-time>`;

/**
 * markup: what the framework writes. start: the function to call, with the markup in `root`. works: what a visitor gets.
 * @type {Record<string, { markup: string, start?: string, works: (page: import('@playwright/test').Page) => Promise<boolean> }>}
 */
const ROWS = {
  '@luz-ds/core': {
    markup: '<button class="luz-copy-btn" type="button" data-copy="copied text">Copy</button>',
    works: async (page) => (await page.getByRole('button', { name: 'Copy' }).click(), says(page, '#luz-live-region', /./)),
  },
  '@luz-ds/core/clipboard': {
    markup: '<button class="luz-copy-btn" type="button" data-copy="copied text">Copy</button>',
    works: async (page) => (await page.getByRole('button', { name: 'Copy' }).click(), says(page, '#luz-live-region', /./)),
  },
  '@luz-ds/core/theme': {
    markup: '<div data-theme="brand"><button class="luz-theme-mode-btn" type="button" data-mode="dark">Dark</button></div>',
    works: async (page) => (await page.getByRole('button', { name: 'Dark' }).click(), page.evaluate(() => document.documentElement.dataset.theme === 'brand')),
  },
  '@luz-ds/core/theme-mode': { markup: MODE, works: (page) => page.getByRole('button', { name: 'Color mode: auto' }).isVisible() },
  '@luz-ds/core/toast': {
    markup: '<p>A view</p>',
    works: async (page) => {
      await page.evaluate(async () => {
        const { showToast } = await import(/** @type {string} */ ('/packages/core/dist/toast.js'));
        showToast('Draft saved.');
      });
      return says(page, '.luz-toast-region', /Draft saved/);
    },
  },
  '@luz-ds/core/modal': {
    markup: '<button type="button" commandfor="late" command="show-modal">Open</button><dialog id="late" aria-label="Late">Hello</dialog>',
    works: async (page) => (await page.getByRole('button', { name: 'Open' }).click(), page.getByRole('dialog').isVisible()),
  },
  '@luz-ds/core/highlight': {
    markup: '<pre class="luz-code-block" data-lang="css" tabindex="0"><code>a { color: red; }</code></pre>',
    start: 'initHighlight',
    works: async (page) => (await page.locator('pre [class^="tok-"]').count()) > 0 && page.locator('pre .luz-copy-btn').isVisible(),
  },
  '@luz-ds/core/player': {
    markup: `<div class="luz-player" data-type="audio" tabindex="-1"><audio class="luz-player-audio" controls></audio>
      <div class="luz-player-controls"><button class="luz-player-playpause" type="button" aria-label="Play"></button></div></div>`,
    start: 'initPlayers',
    works: (page) => page.locator('audio').evaluate((el) => !(/** @type {HTMLAudioElement} */ (el).controls)),
  },
  '@luz-ds/core/tabs': {
    markup: `<nav class="luz-tabs" aria-label="Project"><a class="luz-tab" href="#one">One</a><a class="luz-tab" href="#two">Two</a></nav>
      <div class="luz-tabpanel" id="one">First</div><div class="luz-tabpanel" id="two">Second</div>`,
    start: 'initTabs',
    works: async (page) => (await page.getByRole('tab').count()) === 2 && !(await page.getByText('Second').isVisible()),
  },
  '@luz-ds/core/table-sort': {
    markup: '<table><thead><tr><th scope="col" data-luz-sort>City</th></tr></thead><tbody><tr><td>Vejer</td></tr><tr><td>Conil</td></tr></tbody></table>',
    start: 'initTableSort',
    works: async (page) => {
      const button = page.getByRole('button', { name: 'City' });
      if (!(await button.count())) return false;
      await button.click();
      return (await page.locator('td').first().textContent()) === 'Conil';
    },
  },
  '@luz-ds/core/i18n': {
    markup: '<p lang="es" id="spanish">Hola</p>',
    start: 'loadLocales',
    works: (page) => page.evaluate(async () => {
      const { t } = await import(/** @type {string} */ ('/packages/core/dist/i18n.js'));
      const at = /** @type {Element} */ (document.getElementById('spanish'));
      return t('copy', at) !== t('copy', document.documentElement);
    }),
  },
  '@luz-ds/catalog/search': {
    markup: `<luz-search><a href="/a-z/" data-luz-search-fallback>Index</a><button type="button" data-luz-search-open hidden>Search</button>
      <dialog data-luz-search-src="/none.json" aria-label="Search"><form method="dialog"><input type="search" aria-label="Search for"><button>Close</button></form><p role="status"></p>
      <div data-luz-search-results><ul data-luz-search-list></ul></div></dialog></luz-search>`,
    works: (page) => page.locator('[data-luz-search-open]').isVisible(),
  },
  '@luz-ds/catalog/cookie-consent': {
    markup: `<luz-cookie-consent><section data-luz-consent aria-labelledby="ask" hidden><div data-luz-consent-ask><h2 id="ask">Cookies</h2>
      <form><button type="submit" value="all">Accept</button><button type="submit" value="none">Reject</button></form></div>
      <div data-luz-consent-done tabindex="-1" hidden><button type="button" data-luz-consent-close>Close</button></div></section></luz-cookie-consent>`,
    works: (page) => page.getByRole('button', { name: 'Reject' }).isVisible(),
  },
  '@luz-ds/catalog/theme-time': {
    markup: TIME(''),
    works: (page) => page.locator('luz-theme-time').evaluate((el) => typeof (/** @type {any} */ (el).hour) === 'number' && !!document.documentElement.dataset.moment),
  },
  '@luz-ds/catalog/theme-time-bar': {
    markup: TIME(' variant="bar"'),
    start: 'initThemeTimeBar',
    works: async (page) => (await page.getByRole('slider').count()) === 1,
  },
  '@luz-ds/catalog/timeline': {
    markup: `<luz-timeline role="group" aria-label="Releases"><ol class="luz-timeline">${[1, 2, 3].map((n) => `<li class="luz-timeline__item">
      <time class="luz-timeline__date" datetime="2025-0${n}">Month ${n}</time><p class="luz-timeline__title">Release ${n}</p></li>`).join('')}</ol></luz-timeline>`,
    works: async (page) => (await page.locator('luz-timeline button').count()) > 0,
  },
  '@luz-ds/catalog/embed': {
    markup: `<luz-embed src="https://player.example/embed/1"><a class="luz-embed__link" href="https://player.example/1"><span class="luz-embed__title">A talk</span></a>
      <div data-luz-embed-ask hidden><button type="button" value="once">Play</button><button type="button" value="cancel">Cancel</button></div></luz-embed>`,
    works: (page) => page.getByRole('button', { name: 'A talk' }).isVisible(),
  },
  '@luz-ds/catalog/chart': {
    markup: `<luz-chart type="line"><table><caption>Parcels</caption><thead><tr><th scope="col">Month</th><th scope="col">Cádiz</th></tr></thead>
      <tbody>${[3, 5, 4].map((n) => `<tr><th scope="row">M${n}</th><td><data value="${n}">${n}</data></td></tr>`).join('')}</tbody></table></luz-chart>`,
    works: async (page) => (await page.locator('luz-chart svg').count()) > 0,
  },
  '@luz-ds/catalog/sidebar': {
    markup: `<nav data-luz-spy aria-label="On this page"><a href="#far">Far</a></nav><div style="block-size: 200vh"></div><h2 id="far">Far</h2><div style="block-size: 200vh"></div>`,
    start: 'initSidebar',
    works: async (page) => {
      await page.getByRole('link', { name: 'Far' }).click();
      return says(page, 'a[aria-current="true"]', /Far/);
    },
  },
};

/** The text of `selector` matches within a second. */
async function says(page, selector, text) {
  return expect(page.locator(selector)).toHaveText(text, { timeout: 1000 }).then(() => true, () => false);
}

const file = (name) => `/packages/${name.split('/')[1]}/dist/${name.split('/')[2] ?? (name.endsWith('core') ? 'luz' : 'catalog')}.js`;
const write = (page, markup) => page.evaluate((html) => { /** @type {Element} */ (document.getElementById('app')).innerHTML = html; }, markup);

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(FIXTURE);
  // luz.js and catalog.js have run over an empty page, and the work they leave for an idle moment too
  await expect(page.locator('html')).toHaveAttribute('data-luz-js', '');
  await page.evaluate(() => new Promise((done) => window.requestIdleCallback(done)));
});

const table = appTable();

test('every row that says something works, or has to be started, is tried here', () => {
  expect(Object.keys(table).filter((name) => [ALONE, START].includes(table[name])).sort()).toEqual(Object.keys(ROWS).sort());
});

test('the code that keeps theme-color in step with the mode works as the page writes it', async ({ page }) => {
  await page.evaluate((html) => {
    document.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" content="#000000">');
    /** @type {Element} */ (document.getElementById('app')).innerHTML = html;
  }, MODE);
  await page.addScriptTag({ content: colorCode() });
  await page.evaluate((url) => import(url), file('@luz-ds/core/theme-mode'));
  const color = () => page.locator('meta[name="theme-color"]').getAttribute('content');
  const light = await color();
  expect(light).toMatch(/^#[0-9a-f]{6}$/i);
  await page.getByRole('button', { name: 'Color mode: auto' }).click();
  await page.getByRole('button', { name: 'Color mode: light' }).click();
  await expect.poll(color).not.toBe(light);
});

for (const [name, { markup, start, works }] of Object.entries(ROWS)) {
  test(`${name}: ${table[name]}`, async ({ page }) => {
    expect(table[name]).toBe(start ? START : ALONE);
    if (!start) {
      // An element needs its module, which catalog.js and luz.js load only for what was on the page
      if (/<luz-/.test(markup)) {
        await write(page, markup);
        expect(await works(page), 'before its module is imported').toBe(false);
        await page.evaluate((url) => import(url), file(name));
        await expect.poll(() => works(page), 'what was on the page').toBe(true);
        await write(page, '');
      }
      await write(page, markup);
      await expect.poll(() => works(page), 'what the framework writes later').toBe(true);
      return;
    }
    if (name.endsWith('theme-time-bar')) await page.evaluate((url) => import(url), file('@luz-ds/catalog/theme-time'));
    await page.evaluate((url) => import(url), file(name));
    await write(page, markup);
    expect(await works(page), 'before it is started').toBe(false);
    await page.evaluate(async ([url, fn]) => { await (await import(url))[fn](document.getElementById('app')); }, [file(name), start]);
    await expect.poll(() => works(page), 'after it is started').toBe(true);
  });
}
