// @ts-check
/**
 * The submenu of the site header (@luz-ds/catalog, <luz-submenu>, a CSS-only
 * tag: .claude/plans/specs/f3-package-model.md section 2.2, step 8): a native
 * <details name> in the header's list of links, wrapped in a tag that no
 * script defines and that has no classes inside it. On the page of
 * tests/fixtures/site-top.html, under a banner and the cookie band, so the
 * header is not at the top of the window. Runs in `chromium` and
 * `chromium-nojs`: the pattern has no script, and works the same in both.
 *
 * O1 (accessibility requirements): the accessibility tree of the links is the
 * one that `<details class="luz-site-submenu">` gave before the rename. The
 * two snapshots below were taken from that markup, at 1280 px.
 */
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

import { readRow } from './helpers/pixels.js';

const FIXTURE = '/tests/fixtures/site-top.html';

/** Open the fixture at `width`, in `dir`. */
async function open(page, width, dir = 'ltr') {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(FIXTURE);
  if (dir === 'rtl') await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
}

/** Add a rule. addStyleTag needs script, and this spec also runs without it. */
const style = (page, css) => page.evaluate((text) => document.head.append(Object.assign(document.createElement('style'), { textContent: text })), css);

const box = (page, selector) => page.evaluate((s) => {
  const r = document.querySelector(s).getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
}, selector);

const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const focused = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent.trim());

/** The expanded state Chromium gives assistive technology, from its accessibility tree. */
async function expanded(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  await cdp.detach();
  return nodes[0].properties?.find((p) => p.name === 'expanded')?.value.value;
}

/** The tree of `nav[aria-label=Main]` as `details.luz-site-submenu` rendered it, closed. */
const NAV_CLOSED = `
- /children: equal
- navigation "Main":
  - list:
    - listitem:
      - link "Home":
        - /url: "#top"
    - listitem:
      - group: Wines
    - listitem:
      - link "Visits":
        - /url: "#visits"
    - listitem:
      - group: About us
`;

/** The same with the first submenu open. */
const NAV_WINES_OPEN = `
- /children: equal
- navigation "Main":
  - list:
    - listitem:
      - link "Home":
        - /url: "#top"
    - listitem:
      - group:
        - text: Wines
        - list:
          - listitem:
            - link "Red wines":
              - /url: "#red"
          - listitem:
            - link "White wines":
              - /url: "#white"
          - listitem:
            - link "Sweet wines":
              - /url: "#sweet"
    - listitem:
      - link "Visits":
        - /url: "#visits"
    - listitem:
      - group: About us
`;

test.describe('site submenu', () => {
  test('is <luz-submenu> around a native details: no class on any part, the old class gone, display: contents', async ({ page }) => {
    await open(page, 1280);
    const shape = await page.evaluate(() => ({
      hosts: [...document.querySelectorAll('luz-submenu')].map((host) => ({
        child: [...host.children].map((c) => c.localName),
        parentIs: host.parentElement.localName,
        details: host.firstElementChild.hasAttribute('name'),
        classes: [host, ...host.querySelectorAll('*')].filter((el) => el.hasAttribute('class')).length,
        display: getComputedStyle(host).display,
      })),
      oldClass: document.querySelectorAll('[class*="luz-site-submenu"]').length,
    }));
    expect(shape).toEqual({
      hosts: [
        { child: ['details'], parentIs: 'li', details: true, classes: 0, display: 'contents' },
        { child: ['details'], parentIs: 'li', details: true, classes: 0, display: 'contents' },
      ],
      oldClass: 0,
    });
  });

  test('O1: the accessibility tree of the links is what the classed details gave, closed and open', async ({ page }) => {
    await open(page, 1280);
    await expect(page.locator('#site-nav')).toMatchAriaSnapshot(NAV_CLOSED);
    await page.click('#wines-button');
    await expect(page.locator('#site-nav')).toMatchAriaSnapshot(NAV_WINES_OPEN);
  });

  test('the tag adds no role and no name: the button is the summary, the links are in a list', async ({ page }) => {
    await open(page, 1280);
    const added = await page.locator('luz-submenu').evaluateAll((hosts) => hosts.map((h) => h.getAttributeNames()));
    expect(added).toEqual([[], []]);
  });

  for (const theme of ['light', 'dark', 'high-contrast']) {
    test(`axe finds nothing serious with a submenu open, in ${theme}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'chromium-nojs', 'axe needs JavaScript');
      await open(page, 1280);
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      await page.click('#wines-button');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => v.id)).toEqual([]);
    });
  }

  test('wide: Tab skips a closed submenu; Enter opens it, its links come next, and the state is exposed', async ({ page, browserName }) => {
    // The exposed state is read from the Chromium accessibility tree (DevTools protocol); the rest runs everywhere
    const cdp = browserName === 'chromium';
    await open(page, 1280);
    await page.focus('#brand');
    const order = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      order.push(await focused(page));
    }
    expect(order).toEqual(['Home', 'wines-button', 'Visits', 'about-button', 'login']);
    if (cdp) expect(await expanded(page, '#wines-button')).toBe(false);

    await page.focus('#wines-button');
    await page.keyboard.press('Enter');
    await expect(page.locator('#wines > ul')).toBeVisible();
    if (cdp) expect(await expanded(page, '#wines-button')).toBe(true);
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('Red wines');

    // Enter on the button again closes it, and focus stays there
    await page.focus('#wines-button');
    await page.keyboard.press('Enter');
    await expect(page.locator('#wines > ul')).toBeHidden();
    expect(await focused(page)).toBe('wines-button');
    if (cdp) expect(await expanded(page, '#wines-button')).toBe(false);
  });

  test('wide: a box under its button, over the page, which does not move; hovering opens nothing', async ({ page }) => {
    await open(page, 1280);
    await page.hover('#wines-button');
    await expect(page.locator('#wines > ul')).toBeHidden();

    const before = await box(page, 'h1');
    await page.click('#wines-button');
    const button = await box(page, '#wines-button');
    const list = await box(page, '#wines > ul');
    expect(list.top).toBeGreaterThanOrEqual(button.bottom - 1);
    // Starts a gutter before the button, so the link text lines up with it
    expect(Math.abs(list.left + 16 - button.left)).toBeLessThanOrEqual(1);
    expect(await page.locator('#wines > ul').evaluate((ul) => getComputedStyle(ul).position)).toBe('absolute');
    expect(await box(page, 'h1')).toEqual(before);
  });

  test('wide: opening one closes the other (details name)', async ({ page }) => {
    await open(page, 1280);
    await page.click('#wines-button');
    await page.click('#about-button');
    await expect(page.locator('#about > ul')).toBeVisible();
    await expect(page.locator('#wines > ul')).toBeHidden();
  });

  test('wide: the last item opens toward the start, and stays in the window, in both directions', async ({ page }) => {
    for (const dir of ['ltr', 'rtl']) {
      await open(page, 1280, dir);
      await page.click('#about-button');
      const button = await box(page, '#about-button');
      const list = await box(page, '#about > ul');
      if (dir === 'ltr') expect(Math.abs(list.right - 16 - button.right), dir).toBeLessThanOrEqual(1);
      else expect(Math.abs(list.left + 16 - button.left), dir).toBeLessThanOrEqual(1);
      expect(list.left, dir).toBeGreaterThanOrEqual(0);
      expect(list.right, dir).toBeLessThanOrEqual(1280);
      expect(await sideways(page), dir).toBeLessThanOrEqual(0);
    }
  });

  test('narrow: inside the header panel the links are in the flow, under their button; Escape closes the panel and returns focus to the menu button', async ({ page }) => {
    await open(page, 600);
    await page.click('#toggle');
    await expect(page.locator('#site-nav')).toBeVisible();
    // The panel opens under the header, not at the top of the window: a notice and the banner are above it
    const header = await box(page, '#hdr');
    expect(Math.abs((await box(page, '#site-nav')).top - header.bottom)).toBeLessThanOrEqual(1);

    await page.click('#wines-button');
    expect(await page.locator('#wines > ul').evaluate((ul) => getComputedStyle(ul).position)).toBe('static');
    const button = await box(page, '#wines-button');
    const list = await box(page, '#wines > ul');
    const visits = await box(page, '#site-nav > ul > li:nth-child(3) > a');
    expect(list.top).toBeGreaterThanOrEqual(button.bottom - 1);
    expect((await box(page, '#wines > ul a')).left, 'indented').toBeGreaterThan(button.left);
    expect(visits.top, 'the next link moves down').toBeGreaterThanOrEqual(list.bottom - 1);

    await page.focus('#wines > ul a');
    await page.keyboard.press('Escape');
    await expect(page.locator('#site-nav')).toBeHidden();
    expect(await focused(page)).toBe('toggle');
  });

  test('320 px and 200 % text: nothing scrolls sideways, closed or open, in the panel and in the row', async ({ page }) => {
    await open(page, 320);
    await style(page, 'html { font-size: 200% }');
    await page.click('#toggle');
    await page.click('#wines-button');
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const beyond = await page.evaluate(() => [...document.querySelectorAll('#site-nav *')].filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).length);
    expect(beyond).toBe(0);

    await open(page, 769);
    await style(page, 'html { font-size: 200% }');
    await page.click('#about-button');
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const list = await box(page, '#about > ul');
    expect(list.left).toBeGreaterThanOrEqual(0);
    expect(list.right).toBeLessThanOrEqual(769);
  });

  test('the chevron is decoration: no text in the button but its label', async ({ page }) => {
    await open(page, 1280);
    expect(await page.locator('#wines-button').evaluate((s) => getComputedStyle(s, '::after').content)).toBe('""');
    await expect(page.locator('#wines-button')).toHaveText('Wines');
  });
});

/*
 * A link with a description: <a><strong>Title</strong> <span>One line</span></a> (the second child may be a <small>). tests/fixtures/
 * submenu-description.html is a header with three submenus: Wines (links with a description, with the navbar's class), About us and
 * Visits (links with none, without and with the class). It is CSS only, so it runs in both projects; axe needs script and is skipped
 * without it. Every size and colour is read from the computed style and compared with the token it must be, resolved on a probe in
 * the page; the 44px of a target and the 600 of core's strong come from the page (--luz-control-lg, a bare <strong>), never typed.
 */
const DESCRIBED = '/tests/fixtures/submenu-description.html';

async function openDescribed(page, width, dir = 'ltr') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width, height: 900 });
  await page.goto(DESCRIBED);
  if (dir === 'rtl') await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
}

/** What `property: var(token)` computes to, read on a probe in the page. */
const tokenOf = (page, property, token) => page.evaluate(([prop, name]) => {
  const probe = document.createElement('span');
  probe.style.setProperty(prop, 'var(' + name + ')');
  document.body.append(probe);
  const value = getComputedStyle(probe).getPropertyValue(prop);
  probe.remove();
  return value;
}, [property, token]);

/** Boxes, and the computed values of a link and its two parts (the title is the strong, the description the span or small after it). */
const parts = (page, link) => page.evaluate((selector) => {
  const a = document.querySelector(selector);
  const title = a.querySelector(':scope > strong');
  const note = a.querySelector(':scope > strong + :is(span, small)');
  const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
  const style = (el, names) => Object.fromEntries(names.map((n) => [n, getComputedStyle(el).getPropertyValue(n)]));
  const names = ['font-size', 'font-weight', 'color', 'text-decoration-line'];
  return {
    link: { ...rect(a), ...style(a, ['padding-left', 'padding-right', 'min-block-size', 'text-decoration-line']) },
    title: { ...rect(title), ...style(title, names) },
    note: { ...rect(note), ...style(note, names) },
  };
}, link);

const DESCRIBED_LINKS = ['#d-red', '#d-white', '#d-sweet'];

test.describe('site submenu: a link with a description', () => {
  for (const [width, where] of [[1280, 'in the box from 769px'], [600, 'in the header menu at 768px and below']]) {
    test(`${where}: the title is over the description, and the link is a target 44px high at least`, async ({ page }) => {
      await openDescribed(page, width);
      if (width < 769) await page.click('#toggle');
      await page.click('#tools-button');
      const target = Number.parseFloat(await tokenOf(page, 'block-size', '--luz-control-lg'));
      for (const link of DESCRIBED_LINKS) {
        const { title, note, link: box } = await parts(page, link);
        expect(note.height, `${link} shows its description`).toBeGreaterThan(0);
        expect(note.top, `${link}: the description starts under the title`).toBeGreaterThanOrEqual(title.bottom - 1);
        expect(box.height, `${link} is a target`).toBeGreaterThanOrEqual(target - 0.5);
        expect(note.bottom, `${link}: both lines are inside the link`).toBeLessThanOrEqual(box.bottom + 0.5);
        expect(title.top, link).toBeGreaterThanOrEqual(box.top - 0.5);
      }
    });
  }

  for (const dir of ['ltr', 'rtl']) {
    test(`both lines start at the start of the link, whichever is wider, in ${dir}`, async ({ page }) => {
      await openDescribed(page, 1280, dir);
      await page.click('#tools-button');
      for (const link of DESCRIBED_LINKS) {
        const { title, note, link: box } = await parts(page, link);
        if (dir === 'ltr') {
          const start = box.left + Number.parseFloat(box['padding-left']);
          expect(Math.abs(title.left - start), `${link} title`).toBeLessThanOrEqual(1);
          expect(Math.abs(note.left - start), `${link} description`).toBeLessThanOrEqual(1);
        } else {
          const start = box.right - Number.parseFloat(box['padding-right']);
          expect(Math.abs(title.right - start), `${link} title`).toBeLessThanOrEqual(1);
          expect(Math.abs(note.right - start), `${link} description`).toBeLessThanOrEqual(1);
        }
      }
    });
  }

  test('the title keeps core\'s semibold; the description is a step smaller, lighter and in the secondary colour', async ({ page }) => {
    await openDescribed(page, 1280);
    await page.click('#tools-button');
    const bare = await page.locator('#bare').evaluate((el) => getComputedStyle(el).fontWeight);
    const small = await tokenOf(page, 'font-size', '--luz-text-sm');
    const secondary = await tokenOf(page, 'color', '--luz-text-secondary');
    for (const link of ['#d-red', '#d-white']) {
      const { title, note } = await parts(page, link);
      expect(title['font-weight'], `${link} title`).toBe(bare);
      expect(Number(note['font-weight']), `${link} description is lighter`).toBeLessThan(Number(title['font-weight']));
      expect(note['font-size'], `${link} description`).toBe(small);
      expect(Number.parseFloat(note['font-size']), `${link} description is smaller`).toBeLessThan(Number.parseFloat(title['font-size']));
      expect(note.color, `${link} description`).toBe(secondary);
    }
  });

  test('wide: every link of the box is as wide as the box inside its padding, with a description or not', async ({ page }) => {
    for (const dir of ['ltr', 'rtl']) {
      await openDescribed(page, 1280, dir);
      for (const group of ['tools', 'about', 'visits']) {
        await page.click(`#${group}-button`);
        const rows = await page.evaluate((id) => {
          const ul = document.querySelector('#' + id + ' > ul');
          const cs = getComputedStyle(ul);
          const inner = { left: ul.getBoundingClientRect().left + Number.parseFloat(cs.borderLeftWidth) + Number.parseFloat(cs.paddingLeft), right: ul.getBoundingClientRect().right - Number.parseFloat(cs.borderRightWidth) - Number.parseFloat(cs.paddingRight) };
          return [...ul.querySelectorAll('a')].map((a) => { const r = a.getBoundingClientRect(); return { name: a.textContent.trim().split(/\s+/).slice(0, 2).join(' '), left: r.left, right: r.right, inner }; });
        }, group);
        expect(rows.length, group).toBeGreaterThan(1);
        for (const row of rows) {
          expect(Math.abs(row.left - row.inner.left), `${dir} ${group} ${row.name}: starts at the box's inner edge`).toBeLessThanOrEqual(1);
          expect(Math.abs(row.right - row.inner.right), `${dir} ${group} ${row.name}: ends at the box's inner edge`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test('the current link is underlined under both of its lines', async ({ page }) => {
    await openDescribed(page, 1280);
    await page.click('#tools-button');
    const link = page.locator('#d-sweet');
    expect(await link.evaluate((a) => getComputedStyle(a).textDecorationLine)).toContain('underline');
    const { title, note, link: box } = await parts(page, '#d-sweet');
    const png = await link.screenshot();
    // A row of the image across a part where nearly every pixel differs from the background is its underline (the text of the
    // fixture has no descender, so the line is not broken)
    for (const [name, part] of [['title', title], ['description', note]]) {
      let best = 0;
      for (let y = Math.max(0, Math.floor(part.top - box.top)); y < Math.min(box.bottom - box.top, Math.ceil(part.bottom - box.top)); y++) {
        const row = await readRow(page, png, y);
        const from = Math.max(0, Math.floor(part.left - box.left));
        const to = Math.min(row.length, Math.ceil(part.right - box.left));
        const [br, bg, bb] = row[0];
        const inked = row.slice(from, to).filter(([r, g, b]) => Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb) > 90).length;
        best = Math.max(best, inked / Math.max(1, to - from));
      }
      expect(best, `the underline runs under the ${name}`).toBeGreaterThan(0.9);
    }
  });

  test('the name of the link is its title and its description, read together with a space between', async ({ page }) => {
    await openDescribed(page, 1280);
    await page.click('#tools-button');
    await expect(page.getByRole('link', { name: 'Red wines Oak-aged, from Tempranillo and Garnacha', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'White wines Young and fresh, from Verdejo', exact: true })).toBeVisible();
  });

  for (const theme of ['light', 'dark', 'high-contrast']) {
    test(`axe finds nothing serious with a submenu of described links open, in ${theme}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'chromium-nojs', 'axe needs JavaScript');
      await openDescribed(page, 1280);
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      await page.click('#tools-button');
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => v.id)).toEqual([]);
    });
  }

  test('320 px and 200 % text: the descriptions wrap and nothing scrolls sideways, in the menu and in the box', async ({ page }) => {
    await openDescribed(page, 320);
    await style(page, 'html { font-size: 200% }');
    await page.click('#toggle');
    await page.click('#tools-button');
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const beyond = await page.evaluate(() => [...document.querySelectorAll('#site-nav *')].filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).length);
    expect(beyond).toBe(0);

    await openDescribed(page, 1280);
    await style(page, 'html { font-size: 200% }');
    await page.click('#tools-button');
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    const list = await box(page, '#tools > ul');
    expect(list.left).toBeGreaterThanOrEqual(0);
    expect(list.right).toBeLessThanOrEqual(1280);
  });
});
