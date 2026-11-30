/**
 * The rules of design of @luz-ds/check (.claude/crear-luz-ai/luz-ai-magic-informe.md, P9, 2026-11-30): what the HTML of a page
 * shows of its design, as warnings that never fail a run. A model wrote a page the checker passed with no finding and a person
 * found bad: seven buttons alike, a sidebar for three anchors, some forty checkboxes in one column. Three of those can be read
 * in the markup:
 *
 *   design/primary-many   more than one primary action (`.luz-btn--primary`) in a page: at the second one
 *   design/sidebar-few    a `.luz-sidebar` with one to three links (`.luz-sidebar__link`): at the sidebar
 *   design/form-crowded   a form with more than seven controls outside a fieldset or a details: at the form
 *
 * What is inert (the stage of a do and don't) is not judged, and neither is a template file, which is a part of a page.
 */
import { afterAll, describe, expect, it } from "vitest";
import { checkModule } from "./helpers/check-modules.js";
import { removeWorkspaces, where } from "./helpers/check-fixtures.js";
import { check, ofRule, page } from "./helpers/check-run.js";

const messages = await checkModule("messages");
afterAll(removeWorkspaces);

const DESIGN = (result) => ofRule(result, "design/");
const body = (...lines) => lines.map((line) => `  ${line}`).join("\n");
const field = (id) => `<label for="${id}">${id}</label><input id="${id}">`;

describe("design/primary-many", () => {
  it("warns at the second primary action of a page, with the count, and does not fail", () => {
    const html = page(body('<button class="luz-btn luz-btn--primary">Save</button>', '<a class="luz-btn luz-btn--primary" href="/x/">Go</a>', '<button class="luz-btn luz-btn--primary">Send</button>'));
    const result = check({ "index.html": html });
    const at = where(html, '<a class="luz-btn');
    expect(result.code).toBe(0);
    expect(DESIGN(result)).toHaveLength(1);
    expect(DESIGN(result)[0]).toMatchObject({ rule: "design/primary-many", severity: "warn", line: at.line, column: at.column });
    expect(DESIGN(result)[0].message).toBe(messages.message("design/primary-many", { count: "3" }));
    expect(DESIGN(result)[0].docs).toBe(messages.docsUrl("design/primary-many"));
  });

  it("leaves one primary action, the other variants, and a primary action under inert", () => {
    const html = page(body('<button class="luz-btn luz-btn--primary">Save</button>', '<button class="luz-btn luz-btn--secondary">Copy</button>', '<div inert><button class="luz-btn luz-btn--primary">Demo</button></div>'));
    expect(DESIGN(check({ "index.html": html }))).toEqual([]);
  });
});

describe("design/sidebar-few", () => {
  const sidebar = (n) => `<nav class="luz-sidebar" aria-label="Main">${'<a class="luz-sidebar__link" href="#a">A</a>'.repeat(n)}</nav>`;

  it("warns at a sidebar of one to three links", () => {
    const html = page(body(sidebar(3)));
    const found = DESIGN(check({ "index.html": html }));
    const at = where(html, '<nav class="luz-sidebar"');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rule: "design/sidebar-few", severity: "warn", line: at.line, column: at.column });
    expect(found[0].message).toBe(messages.message("design/sidebar-few", { count: "3" }));
  });

  it("leaves a sidebar of four links, and one with none, whose links a script or a template fills", () => {
    expect(DESIGN(check({ "index.html": page(body(sidebar(4))) }))).toEqual([]);
    expect(DESIGN(check({ "index.html": page(body(sidebar(0))) }))).toEqual([]);
  });
});

describe("design/form-crowded", () => {
  it("warns at a form of more than seven controls outside a fieldset or a details", () => {
    const html = page(body(`<form>${["a", "b", "c", "d", "e", "f", "g", "h"].map(field).join("")}<button>Send</button></form>`));
    const found = DESIGN(check({ "index.html": html }));
    const at = where(html, "<form>");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rule: "design/form-crowded", severity: "warn", line: at.line, column: at.column });
    expect(found[0].message).toBe(messages.message("design/form-crowded", { count: "8" }));
  });

  it("counts only what a person fills in, and leaves what a fieldset or a details holds", () => {
    const hidden = '<input type="hidden" name="t"><input type="submit"><input type="button" value="x"><input type="reset">';
    const grouped = `<form><fieldset><legend>All</legend>${["a", "b", "c", "d", "e", "f", "g", "h"].map(field).join("")}</fieldset></form>`;
    const folded = `<form>${["a", "b", "c", "d"].map(field).join("")}<details><summary>More</summary>${["e", "f", "g", "h"].map(field).join("")}</details></form>`;
    const seven = `<form>${["a", "b", "c", "d", "e", "f"].map(field).join("")}<select id="s"></select>${hidden}</form>`;
    for (const html of [grouped, folded, seven]) expect(DESIGN(check({ "index.html": page(body(html)) })), html.slice(0, 40)).toEqual([]);
  });
});

describe("the words and the docs", () => {
  it("are three warnings of messages.js, each with its docs on the rules table of Working with AI", () => {
    for (const rule of ["design/primary-many", "design/sidebar-few", "design/form-crowded"]) {
      expect(messages.MESSAGES[rule].severity, rule).toBe("warn");
      expect(messages.docsUrl(rule), rule).toBe(`${messages.SITE_URL}docs/ai/#rules`);
    }
  });
});
