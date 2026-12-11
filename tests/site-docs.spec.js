/**
 * LUZ Design System — Pattern docs guidance, catalog
 * Every block class that @luz-ds/catalog ships belongs to a pattern, and every pattern has its page in the
 * documentation, in the one area of patterns (/docs/catalog/<slug>/), with the same structure as a component page:
 * example, known issues, then the Code and Design tabs (PRINCIPLES.md red line 18 and strong rule SR-5).
 * Since F5b of .claude/plans/ai-and-catalog-only.md the 19 patterns of a landing page, a blog, an app and a
 * documentation site are files of catalog (`components/<block>.css`, classes `.luz-<block>`, F8: no kind of site in the name) beside the
 * six components with data of the site, and the areas of @luz-ds/landing, cms, app and docs (/docs/landing/,
 * /docs/cms/, /docs/app/, /docs/documentation/) are gone. The class list is read from catalog's source, so a new
 * class without a pattern fails.
 * Run with: pnpm test:ui
 */

import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gotoId, routeOf } from './helpers/docs-site.js';
import { blocksOfCss } from './helpers/css-blocks.js';

/** The pages that came from core in F7 keep the id of a component page, `c-<name>`; the patterns have `p-<name>`. */
const MOVED = new Set(['navbar', 'sidebar', 'terminal', 'timeline']);
const idOf = (pattern) => (MOVED.has(pattern) ? `c-${pattern}` : `p-${pattern}`);

const fromRepo = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

// One entry: catalog, whose docs area is /docs/catalog/. Each block (a `<luz-*>` tag, or a class of a pattern, read
// from the leftmost compound of each selector) maps to the id of its pattern page (p-<pattern>)
const PACKAGES = {
  catalog: {
    label: 'Catalog',
    // A page whose stylesheet has no class and no tag (page-transition.css is one at-rule): it is a page, and no block names it
    pagesWithoutBlock: ['page-transition'],
    patternOf: {
      // The six components with data of the site: each a `<luz-*>` tag that is the block (`.luz-<tag>__<part>`, D5)
      search: 'search',
      'cookie-consent': 'cookie-consent',
      'theme-time': 'theme-time',
      'lang-switch': 'lang-switch',
      submenu: 'submenu',
      announcement: 'announcement',
      faq: 'faq',
      // A row of links, each a logo and a name: a `<luz-showcase>` tag that is the block
      showcase: 'showcase',
      // Content that loops along one line, written twice: a `<luz-marquee>` tag that is the block, with no class
      marquee: 'marquee',
      // The facade of a player of another origin: a `<luz-embed>` tag that is the block, `.luz-embed__<part>`
      embed: 'embed',
      // A chart drawn from the author's own table: a `<luz-chart>` tag that is the block, `.luz-chart__<part>`
      chart: 'chart',
      // F8: the blocks are named for what they are, not for the kind of site that uses them. The glow and the main are the
      // page's own and have no page: they are on the section's. The bar of a landing page, the bar of a blog (--publication)
      // and the two footers are one page each; the masthead has a page of its own
      'site-header': 'site-header',
      masthead: 'masthead',
      hero: 'hero',
      'site-footer': 'site-footer',
      main: 'section',
      section: 'section',
      glow: 'section',
      // The links to a site's profiles and feeds: a block of its own (`.luz-social`, with `--icons`), and its own page
      social: 'social',
      stat: 'stat',
      // A blog or a newspaper. The contents of an article have a page of their own, `toc` (its CSS is in article.css)
      'article-header': 'article-header',
      article: 'toc',
      toc: 'toc',
      'page-header': 'page-header',
      // The layout of a list of posts: its own page, whose CSS is post-list.css
      'post-list': 'post-list',
      // An application: the bar and the dashboard; the sidebar is catalog's too since F7 (below)
      'app-bar': 'app-bar',
      dashboard: 'dashboard',
      // The four charts that came from core (2026-11-03): sheets of catalog, a page each with the id `p-<name>`
      'bar-list': 'bar-list',
      'column-chart': 'column-chart',
      'stacked-bar': 'stacked-bar',
      'heat-map': 'heat-map',
      // The ring (2026-11-04): a sheet of catalog, a page with the id `p-ring`
      ring: 'ring',
      // The tool (2026-11-30): the settings and the result of a page that is a tool, a page with the id `p-tool`
      tool: 'tool',
      // The segmented choice (2026-12-11) and the bottom tab bar: sheets of catalog, pages with the ids `p-choice` and `p-tabbar`
      choice: 'choice',
      tabbar: 'tabbar',
      // A documentation site. The layout is also `.luz-docs-nav` and `.luz-docs-main`
      'docs-layout': 'docs-layout',
      'docs-nav': 'docs-layout',
      'docs-main': 'docs-layout',
      'doc-header': 'doc-header',
      'page-rail': 'page-rail',
      example: 'example',
      'do-dont': 'do-dont',
      pager: 'pager',
      'page-footer': 'page-footer',
      // F7: the four that came from core, with the pages they had (docs-component id `c-<name>`, not `p-`). The drawer's button is the sidebar's
      navbar: 'navbar',
      sidebar: 'sidebar',
      'nav-toggle': 'sidebar',
      terminal: 'terminal',
      timeline: 'timeline',
    },
  },
};

/** Block names of catalog's classes: elements (__) and modifiers (--) are covered by their block, read from the leftmost compound of each selector. */
function blocksOf(name) {
  const dir = fromRepo(`packages/${name}/src/components`);
  const css = readdirSync(dir)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(`${dir}/${file}`, 'utf-8'))
    .join('\n');
  return [...blocksOfCss(css)].filter((block) => block.startsWith('luz-')).map((block) => block.slice('luz-'.length));
}

// Code tab, then Design tab; Known issues is above them (ia.md §6)
const sections = ['known-issues', 'how', 'keyboard', 'when', 'when-not', 'content'];

for (const [name, { label, patternOf, pagesWithoutBlock = [] }] of Object.entries(PACKAGES)) {
  const patterns = new Set([...Object.values(patternOf), ...pagesWithoutBlock]);
  const area = name;

  test.describe(`${label} docs`, () => {
    test(`every ${name} class belongs to a pattern`, () => {
      const blocks = blocksOf(name);
      expect(blocks.length, `packages/${name} has no <luz-*> block`).toBeGreaterThan(0);
      for (const block of blocks) expect(patternOf[block], `luz-${block} has no pattern in tests/site-docs.spec.js`).toBeTruthy();
    });

    test('catalog ships exactly its 46 blocks: the nine components of the site, the navbar, the sidebar with its drawer button, the terminal, the timeline, the four charts and the patterns of the four kinds of site', () => {
      expect(blocksOf('catalog').sort()).toEqual(Object.keys(patternOf).sort());
    });

    test('the Catalog gallery lists the 39 pattern pages and the class reference, in /docs/catalog/, and no page of an area that is gone', async ({ page }) => {
      await page.goto('/docs/catalog/');
      const cards = await page.locator('.docs-gallery a').evaluateAll((links) => links.map((link) => new URL(link.href).pathname));
      expect(cards.filter((href) => href.startsWith('/docs/catalog/')).sort()).toEqual(
        [...patterns].map((pattern) => routeOf(idOf(pattern))).concat('/docs/catalog/classes/').sort(),
      );
      expect(cards.filter((href) => /^\/docs\/(landing|cms|app|documentation)\//.test(href))).toEqual([]);
    });

    // One test per page: each has its own time, and a failure names the page
    for (const pattern of patterns) {
      test(`the ${name} pattern ${pattern} has its page: example, known issues, Code and Design`, async ({ page }) => {
        const route = await gotoId(page, idOf(pattern));
        expect(route, pattern).toMatch(new RegExp(`^/docs/${area}/[a-z-]+/$`));
        // A pattern is a page: its name is the h1, like a core component
        await expect(page.locator('h1.docs-title'), pattern).toHaveCount(1);
        await expect(page.getByRole('tablist', { name: /documentation$/ }).getByRole('tab'), pattern).toHaveText(['Code', 'Design']);
        for (const section of sections) {
          const heading = page.locator(`#${section}`);
          await expect(heading, `${pattern} ${section}`).toHaveCount(1);
          expect(await heading.evaluate((h) => h.tagName), `${pattern} ${section}`).toBe(section === 'known-issues' ? 'H2' : 'H3');
          // A heading with nothing under it is not documentation
          const text = await heading.evaluate((h) => h.nextElementSibling?.textContent.trim() ?? '');
          expect(text.length, `${pattern} ${section} is empty`).toBeGreaterThan(10);
        }
      });
    }

    test(`the ${label} area lists every pattern, in the sidebar and in its gallery`, async ({ page }) => {
      await page.goto(`/docs/${area}/`);
      const nav = await page.locator('.docs-nav a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      const cards = await page.locator('.docs-gallery a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      for (const pattern of patterns) {
        expect(nav, pattern).toContain(routeOf(idOf(pattern)));
        expect(cards, pattern).toContain(routeOf(idOf(pattern)));
      }
    });
  });
}
