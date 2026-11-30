/**
 * LUZ check: the rules of design (.claude/crear-luz-ai/luz-ai-magic-informe.md, P9): what the markup of a page shows of its
 * design, as warnings. Each is a point of the done criteria of the luz skill that can be read without a browser.
 *
 *   design/primary-many   more than one primary action (.luz-btn--primary) in a page: at the second one
 *   design/sidebar-few    a .luz-sidebar with one to three links (.luz-sidebar__link): at the sidebar. With none, a
 *                         script or a template fills it, and nothing is said
 *   design/form-crowded   a form with more than seven controls a person fills in outside a fieldset or a details: at the form
 *
 * What is inert (the stage of a do and don't) is not judged, and neither is a template file: it is a part of a page, and
 * the page may hold the rest.
 */
import { finding } from "../report.js";
import { classAttribute, classTokens } from "./shared.js";

const NOT_FILLED = new Set(["hidden", "submit", "button", "reset", "image"]);

/** Does an ancestor of the record, up to (not past) `stop`, satisfy `test`? */
function under(record, test, stop = null) {
  for (let up = record.parent; up !== null && up !== stop; up = up.parent) if (test(up)) return up;
  return null;
}

const isControl = (record) => record.name === "select" || record.name === "textarea" || (record.name === "input" && !NOT_FILLED.has((record.attrs.get("type")?.value ?? "").trim().toLowerCase()));

/** The findings of the rules of design for one markup file. */
export function designRules(ctx) {
  const { file, records, template } = ctx;
  if (template) return [];
  const found = [];
  const tokensOf = new Map();
  const tokens = (record) => {
    if (!tokensOf.has(record)) {
      const attribute = classAttribute(record, false);
      tokensOf.set(record, attribute === undefined ? [] : classTokens(attribute.value, false));
    }
    return tokensOf.get(record);
  };
  const live = records.filter((record) => !record.inert);

  const primary = live.filter((record) => tokens(record).includes("luz-btn--primary"));
  if (primary.length > 1) {
    const second = primary[1];
    found.push(finding("design/primary-many", { file, line: second.line, column: second.column, vars: { count: String(primary.length) } }));
  }

  const sidebars = new Map(live.filter((record) => tokens(record).includes("luz-sidebar")).map((record) => [record, 0]));
  if (sidebars.size) {
    for (const record of live) {
      if (!tokens(record).includes("luz-sidebar__link")) continue;
      const sidebar = under(record, (up) => sidebars.has(up));
      if (sidebar) sidebars.set(sidebar, sidebars.get(sidebar) + 1);
    }
    for (const [sidebar, count] of sidebars) {
      if (count > 0 && count < 4) found.push(finding("design/sidebar-few", { file, line: sidebar.line, column: sidebar.column, vars: { count: String(count) } }));
    }
  }

  const forms = new Map();
  for (const record of live) {
    if (!isControl(record)) continue;
    const form = under(record, (up) => up.name === "form");
    if (!form || under(record, (up) => up.name === "fieldset" || up.name === "details", form)) continue;
    forms.set(form, (forms.get(form) ?? 0) + 1);
  }
  for (const [form, count] of forms) if (count > 7) found.push(finding("design/form-crowded", { file, line: form.line, column: form.column, vars: { count: String(count) } }));
  return found;
}
