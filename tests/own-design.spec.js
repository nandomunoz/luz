// @ts-check
/**
 * LUZ under a design of your own (/docs/get-started/your-own-design/):
 *
 *   - a component stylesheet of core works after the tokens alone, with no
 *     base.css: its elements look as they do in luz.css, and no bare element
 *     is touched;
 *   - a bare figure has no frame and a heading has the text colour of its
 *     section;
 *   - the --luz-btn-* properties change the button, with today's look when
 *     none is set, and a pressed button does not move under reduced motion or
 *     in forced colors.
 *
 * Every page is written here and takes the published files of dist/.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const dist = (file) => readFileSync(new URL(`../packages/${file}`, import.meta.url), 'utf-8');
const TOKENS = dist('tokens/dist/luz-tokens.css');
const LUZ = dist('core/dist/luz.css');
const piece = (name) => dist(`core/dist/components/${name}.css`);

// The page of someone with a design of their own: it sets its text, as every site does. One face for all of it: the
// title of a card or of a dialog takes the face of the page's headings, which luz.css sets and a piece does not
const BODY = 'body { margin: 0; font: 1rem/1.6 var(--luz-font-heading); color: var(--luz-text-primary); background: var(--luz-surface-page); }';
const document = (styles, body, attrs = '') =>
  `<!doctype html><html lang="en"${attrs}><head><title>Own design</title>${styles.map((css) => `<style>${css}</style>`).join('')}</head><body>${body}</body></html>`;

// What makes a piece look right. Sizes are left out: they follow from these
const PROPS = [
  'display', 'box-sizing', 'position', 'z-index', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-bottom-style', 'border-bottom-color', 'border-top-left-radius', 'background-color', 'background-image', 'box-shadow',
  'color', 'font-family', 'font-size', 'font-weight', 'text-transform', 'text-align', 'cursor', 'list-style-type', 'border-collapse', 'max-width', 'min-height', 'opacity',
];

/** The values of PROPS for every element marked data-see. */
const look = (page) =>
  page.evaluate((props) => {
    const seen = {};
    for (const el of globalThis.document.querySelectorAll('[data-see]')) {
      const style = getComputedStyle(el);
      // A part with no class (a th, a dd) has the browser's box: its size comes from the component's own element. A radio has no text
      const read = el.matches('[class*="luz-"]') ? props : props.filter((p) => p !== 'box-sizing' && !(p === 'color' && el.matches('input')));
      seen[el.getAttribute('data-see')] = Object.fromEntries(read.map((p) => [p, style.getPropertyValue(p)]));
    }
    return seen;
  }, PROPS);

const PIECES = {
  button: '<a class="luz-btn luz-btn--primary luz-btn--block" href="#x" data-see="link">Save</a><p><button class="luz-btn luz-btn--secondary" data-see="button">Cancel</button></p><button class="luz-btn luz-btn--secondary luz-btn--icon" type="button" aria-label="Bold" aria-pressed="true" data-see="icon"><svg viewBox="0 0 16 16" aria-hidden="true"></svg></button>',
  card: '<article class="luz-card" data-see="card"><h3 class="luz-card__title" data-see="title">Plan</h3><p class="luz-card__body" data-see="body">Ten seats</p></article>',
  form: `<div class="luz-field" data-see="field"><label class="luz-field__label" for="a" data-see="label">Email</label><input class="luz-input" id="a" type="email" data-see="input"><p class="luz-field__helper" data-see="helper">Work</p></div>
    <input class="luz-input" type="date" aria-label="Day" data-see="date"><input class="luz-input" aria-label="Name" aria-invalid="true" data-see="invalid"><textarea class="luz-input luz-input--textarea" aria-label="Note" data-see="textarea"></textarea>
    <fieldset class="luz-fieldset" data-see="fieldset"><legend class="luz-legend" data-see="legend">Plan</legend><label class="luz-check-item" data-see="item"><input type="radio" name="p" checked data-see="radio"> <span>Free</span></label><label class="luz-check-item"><input type="checkbox" checked data-see="checkbox"> <span>All</span></label></fieldset>
    <output class="luz-output" data-see="output">3</output>`,
  select: '<select class="luz-select" aria-label="Size" data-see="select"><option>Small</option></select><select class="luz-select" aria-label="Sizes" multiple data-see="multiple"><option>Small</option></select>',
  table: '<table class="luz-table" data-see="table"><caption data-see="caption">Sales</caption><thead><tr><th scope="col" data-see="th">Month</th></tr></thead><tbody><tr><td data-see="td">May</td></tr><tr><td data-see="last">June</td></tr></tbody></table>',
  modal: '<dialog class="luz-modal" open data-see="modal" style="inline-size: 300px"><div class="luz-modal__header" data-see="header"><h2 class="luz-modal__title" data-see="title">Delete</h2></div><div class="luz-modal__body" data-see="body">Sure?</div><div class="luz-modal__footer" data-see="footer"><span>Yes</span></div></dialog>',
  code: '<pre class="luz-code-block" data-see="block"><code data-see="code">let a</code></pre><code class="luz-code-inline" data-see="inline">a</code>',
  accordion: '<div class="luz-accordion" data-see="accordion"><details open data-see="details"><summary data-see="summary">Price</summary>Free</details><details data-see="second"><summary>More</summary>No</details></div>',
  meta: '<dl class="luz-meta luz-meta--facts" data-see="facts"><div><dt data-see="dt">Where</dt><dd data-see="dd">Vejer</dd></div></dl>',
  dropdown: '<ul class="luz-dropdown__list" data-see="list"><li><button class="luz-dropdown__item" data-see="item">Edit</button></li></ul>',
  figure: '<figure class="luz-figure" data-see="figure"><div class="luz-figure__media" data-see="media">x</div><figcaption class="luz-figure__caption" data-see="caption">A map</figcaption></figure>',
  tooltip: '<span class="luz-tooltip" data-see="tooltip"><button>?</button><span class="luz-tooltip__text" role="tooltip" data-see="content">Help</span></span>',
  toast: `<div class="luz-toast-region" role="log" data-see="region"><div class="luz-toast" data-see="toast"><div class="luz-toast__content" data-see="content"><div class="luz-toast__kind" data-see="kind">Saved</div><div class="luz-toast__msg" data-see="msg">Draft saved.</div><button class="luz-toast__action" type="button" data-see="action">Undo</button></div>
    <button class="luz-toast__close" type="button" aria-label="Dismiss" data-see="close">×</button></div></div>`,
  'skip-link': '<a class="luz-skip-link" href="#x" data-see="skip">Skip</a>',
  'theme-mode': `<luz-theme-mode><fieldset class="luz-theme-mode__group" data-see="group"><legend class="luz-theme-mode__legend" data-see="legend">Color mode</legend>
    <label class="luz-theme-mode__option" data-see="option"><input class="luz-theme-mode__input" type="radio" name="luz-theme-mode" value="auto" checked> <span class="luz-theme-mode__label" data-see="label">Auto</span></label></fieldset></luz-theme-mode>`,
};

test.describe('tokens and the pieces you pick: no base.css', () => {
  // A dialog fades in: without the motion it is read as it stays
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

  for (const [name, markup] of Object.entries(PIECES)) {
    for (const mode of name === 'form' || name === 'select' ? ['light', 'dark'] : ['light']) {
      test(`components/${name}.css alone looks as it does in luz.css (${mode})`, async ({ page }) => {
        await page.setContent(document([TOKENS, LUZ, BODY], markup, ` data-theme="${mode}"`));
        const full = await look(page);
        await page.setContent(document([TOKENS, piece(name), BODY], markup, ` data-theme="${mode}"`));
        expect(Object.keys(full).length).toBeGreaterThan(0);
        expect(await look(page)).toEqual(full);
      });
    }
  }

  test('a field on a touch screen is never under 16px, so iOS does not zoom', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.setContent(document([TOKENS, piece('form'), BODY], PIECES.form));
    expect(await page.locator('#a').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  });

  for (const layer of ['alone', 'in luz.css']) {
    test(`a mixed checkbox draws a dash, and a pressed icon button its bar, with the --luz-btn-* set (${layer})`, async ({ page }) => {
      const styles = layer === 'alone' ? [TOKENS, piece('button'), piece('form')] : [TOKENS, LUZ];
      await page.setContent(document([...styles, ':root { --luz-btn-radius: 12px; --luz-btn-shadow: 0 4px 0 rgb(1, 2, 3); --luz-btn-press: 3px; }', BODY],
        `${PIECES.button}<label class="luz-check-item"><input type="checkbox" id="mixed"> <span>All</span></label>`));
      const mark = (selector) => page.locator(selector).evaluate((el) => {
        const s = getComputedStyle(el, '::after');
        return { content: s.content, position: s.position, width: parseFloat(s.width), height: s.height, line: s.borderBottomWidth, style: s.borderBottomStyle, turn: s.transform };
      });
      const bar = await mark('[data-see="icon"]');
      expect(bar).toMatchObject({ content: '""', position: 'absolute', line: '2px', style: 'solid' });
      expect(bar.width).toBeGreaterThan(10);
      const size = await page.locator('[data-see="icon"]').boundingBox();
      expect([size?.width, size?.height]).toEqual([44, 44]);
      await page.locator('#mixed').evaluate((el) => { el.indeterminate = true; });
      expect(await mark('#mixed')).toMatchObject({ content: '""', width: 8, line: '2px', turn: 'none' });
    });
  }

  for (const name of ['button', 'card']) {
    test(`the small theme template is dark in the dark mode over the tokens and components/${name}.css`, async ({ page }) => {
      const theme = dist('core/dist/themes/_template-small.css');
      const surface = async (styles) => {
        await page.setContent(document([...styles, theme, BODY], PIECES[name], ' data-theme="my-brand" data-mode="dark"'));
        return page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor);
      };
      const full = await surface([TOKENS, LUZ]);
      expect(full).toBe('rgb(28, 23, 18)');
      expect(await surface([TOKENS, piece(name)])).toBe(full);
    });
  }

  test('no piece styles a bare element: with all of them linked, the page is the browser\'s', async ({ page }) => {
    const bare = '<h1>Title</h1><p>Text <a href="#x">link</a> <code>x</code></p><ul><li>One</li></ul><button>Go</button><input aria-label="n"><select aria-label="s"><option>1</option></select><figure>f</figure><table><tr><th>a</th><td>b</td></tr></table><details open><summary>s</summary>t</details><pre>p</pre><fieldset><legend>l</legend></fieldset><output>1</output><dialog open><p>d</p></dialog>'
      .replace(/<([a-z]+\d?)/g, '<$1 data-see="$1"');
    const all = readdirSync(new URL('../packages/core/dist/components/', import.meta.url)).filter((f) => f.endsWith('.css') && !f.endsWith('.min.css'));
    await page.setContent(document([TOKENS, BODY], bare));
    const before = await look(page);
    await page.setContent(document([TOKENS, ...all.map((f) => piece(f.replace('.css', ''))), BODY], bare));
    expect(await look(page)).toEqual(before);
  });

  test('luz.conditional.css with no data-luz is every piece and no bare element', async ({ page }) => {
    const markup = `${PIECES.button}<h2 data-see="h2">Title</h2><p data-see="p">Text</p>`;
    await page.setContent(document([TOKENS, piece('button'), BODY], markup));
    const alone = await look(page);
    await page.setContent(document([TOKENS, dist('core/dist/luz.conditional.css'), BODY], markup));
    expect(await look(page)).toEqual(alone);
  });
});

test.describe('the bare elements leave the identity to the page', () => {
  test('a figure has no frame, and keeps its space; .luz-figure has one', async ({ page }) => {
    await page.setContent(document([TOKENS, LUZ], '<p>a</p><figure id="bare">x</figure><figure class="luz-figure" id="framed">x</figure>'));
    const of = (id) => page.locator(id).evaluate((el) => {
      const s = getComputedStyle(el);
      return { background: s.backgroundColor, padding: s.padding, radius: s.borderRadius, space: parseFloat(s.marginTop) };
    });
    const bare = await of('#bare');
    expect(bare).toMatchObject({ background: 'rgba(0, 0, 0, 0)', padding: '0px', radius: '0px' });
    expect(bare.space).toBeGreaterThan(0);
    const framed = await of('#framed');
    expect(framed.background).not.toBe(bare.background);
    expect(framed.padding).not.toBe('0px');
  });

  for (const mode of ['light', 'dark', 'high-contrast']) {
    test(`a heading has the colour of its section, and of the page when the section sets none (${mode})`, async ({ page }) => {
      const headings = [1, 2, 3, 4, 5, 6].map((n) => `<h${n}>Title</h${n}>`).join('');
      await page.setContent(document([TOKENS, LUZ], `<main>${headings}<p id="text" style="color: var(--luz-text-primary)">Text</p></main><section style="background: rgb(0, 40, 30); color: rgb(250, 251, 252)">${headings}</section>`, ` data-theme="${mode}"`));
      const colors = (scope) => page.locator(`${scope} :is(h1, h2, h3, h4, h5, h6)`).evaluateAll((list) => [...new Set(list.map((el) => getComputedStyle(el).color))]);
      expect(await colors('main')).toEqual([await page.locator('#text').evaluate((el) => getComputedStyle(el).color)]);
      expect(await colors('section')).toEqual(['rgb(250, 251, 252)']);
    });
  }
});

test.describe('the button takes the look of the page through --luz-btn-*', () => {
  const KNOBS = ':root { --luz-btn-radius: 12px; --luz-btn-weight: 700; --luz-btn-shadow: 0 4px 0 rgb(1, 2, 3); --luz-btn-shadow-active: 0 1px 0 rgb(1, 2, 3); --luz-btn-press: 3px; }';
  const markup = '<p style="padding: 2rem"><button class="luz-btn luz-btn--primary" type="button" id="class">Play</button> <button type="button" id="bare">Play</button> <button class="luz-btn luz-btn--primary" disabled id="off">Play</button></p>';
  const state = (page, id) => page.locator(id).evaluate((el) => {
    const s = getComputedStyle(el);
    return { radius: s.borderTopLeftRadius, weight: s.fontWeight, shadow: s.boxShadow, translate: s.translate };
  });
  const pressed = async (page, id) => {
    await page.locator(id).hover();
    await page.mouse.down();
    const value = await state(page, id);
    await page.mouse.up();
    return value;
  };

  for (const id of ['#class', '#bare']) {
    test(`${id}: with none set it looks and presses as before`, async ({ page }) => {
      await page.setContent(document([TOKENS, LUZ], markup));
      const rest = await state(page, id);
      expect(rest).toEqual({ radius: '4px', weight: '400', shadow: 'none', translate: 'none' });
      const down = await pressed(page, id);
      expect(down.shadow).toBe('none');
      expect(['none', '0px']).toContain(down.translate);
    });

    test(`${id}: corners, weight, a shadow at rest, and it sinks when pressed`, async ({ page }) => {
      await page.setContent(document([TOKENS, LUZ, KNOBS], markup));
      expect(await state(page, id)).toEqual({ radius: '12px', weight: '700', shadow: 'rgb(1, 2, 3) 0px 4px 0px 0px', translate: 'none' });
      expect(await pressed(page, id)).toMatchObject({ shadow: 'rgb(1, 2, 3) 0px 1px 0px 0px', translate: '0px 3px' });
    });

    test(`${id}: under reduced motion the shadow tells the press and nothing moves`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setContent(document([TOKENS, LUZ, KNOBS], markup));
      expect(await pressed(page, id)).toMatchObject({ shadow: 'rgb(1, 2, 3) 0px 1px 0px 0px', translate: 'none' });
    });

    test(`${id}: in forced colors nothing moves`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await page.setContent(document([TOKENS, LUZ, KNOBS], markup));
      expect((await pressed(page, id)).translate).toBe('none');
    });
  }

  test('a disabled button has no shadow: it does not look ready to press', async ({ page }) => {
    await page.setContent(document([TOKENS, LUZ, KNOBS], markup));
    expect((await state(page, '#off')).shadow).toBe('none');
  });
});
