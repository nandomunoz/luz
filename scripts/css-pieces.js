/**
 * LUZ — what a component stylesheet of core carries so that it works alone.
 *
 * dist/components/<name>.css is linked after the tokens, with no base.css and
 * so with no style on a bare element (the level "tokens and the pieces you
 * pick" of /docs/get-started/your-own-design/). In luz.css three things reach
 * a component from outside its own file; pieceCss() copies them in front of
 * it, each in the layer it has in luz.css and with the same specificity, so a
 * page that also loads base.css or luz.css looks the same:
 *
 *   luz.settings  the custom properties of core the component reads
 *   luz.generic   the box of the reset (border-box, no margin, no padding),
 *                 on elements with a luz- class only
 *   luz.elements  the rules a component shares with its bare element
 *                 (`:where(select:not(…), .luz-select)`), without the element,
 *                 and those of an element it builds on (the details of an
 *                 accordion), for that element inside the component only;
 *                 and --luz-scheme, which tells a theme the color mode
 *
 * Everything is read from the sources: nothing here is a second copy.
 */
import { matching, splitTop } from "./css-scope.js";
import { LAYER_ORDER, inLayer } from "./luz-layers.js";

/** The classes that share a rule with a bare element, and the component each belongs to. */
const SHARED = {
  "luz-input": "form",
  "luz-fieldset": "form",
  "luz-legend": "form",
  "luz-select": "select",
  "luz-table": "table",
  "luz-modal": "modal",
  "luz-code-block": "code",
};

/**
 * The rules of a bare element a component builds on, turned into the
 * component's own: [the start of an item in :where(…), what it becomes].
 */
const ADOPTED = {
  accordion: [[/^details\b/, ".luz-accordion > details"], [/^summary\b/, ".luz-accordion > details > summary"]],
  form: [[/^output\b/, ".luz-output"]],
  modal: [[/^dialog(?= >)/, ".luz-modal"]],
};

/** The box of the reset on the pieces alone; luz.conditional.css has it too, for the ones outside a zone. */
export const BOX = `:where([class*="luz-"]),
:where([class*="luz-"])::before,
:where([class*="luz-"])::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}`;

const withoutComments = (css) => css.replace(/\/\*[^]*?\*\//g, "");

/** The rules and conditions of `css`, in order; no comment is left in it. */
function* blocks(css) {
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open === -1) return;
    const close = matching(css, open);
    yield { prelude: css.slice(i, open).trim(), body: css.slice(open + 1, close) };
    i = close + 1;
  }
}

/** `css` with each rule passed through `keep(selector, body)`: the text of the rule, or "" to drop it. */
function filterRules(css, keep) {
  let out = "";
  for (const { prelude, body } of blocks(css)) {
    if (/^@(media|supports|container)\b/.test(prelude)) {
      const inner = filterRules(body, keep);
      if (inner) out += `${prelude} {\n${inner}}\n`;
    } else if (!prelude.startsWith("@")) out += keep(prelude, body);
  }
  return out;
}

const declarations = (body) => body.split(";").map((d) => d.trim()).filter(Boolean);
const rule = (selector, list) => `${selector} {\n${list.map((d) => `  ${d};\n`).join("")}}\n`;
const reads = (css, property) => new RegExp(`var\\(\\s*${property}\\s*[,)]`).test(css);

/** The rules the component shares with bare elements, with only its own classes in the selector. */
function sharedRules(name, elements) {
  const own = (selector) => {
    if (!selector.startsWith(":where(")) return null;
    const end = matching(selector, 6);
    const items = splitTop(selector.slice(7, end)).flatMap((item) => {
      const block = item.match(/^\.(luz-[a-z-]+)/)?.[1];
      if (!block) return (ADOPTED[name] ?? []).filter(([start]) => start.test(item)).map(([start, own]) => item.replace(start, own));
      if (!(block in SHARED)) throw new Error(`.${block} shares a rule with a bare element: name its component in SHARED (scripts/css-pieces.js)`);
      return SHARED[block] === name ? [item] : [];
    });
    return items.length ? `:where(${items.join(", ")})${selector.slice(end + 1)}` : null;
  };
  const shared = filterRules(elements, (selector, body) => {
    const mine = splitTop(selector).map(own).filter(Boolean);
    return mine.length ? rule(mine.join(",\n"), declarations(body)) : "";
  });
  // The hook of the color mode (--luz-scheme), set by rules that set nothing else. In every piece: a theme reads it too
  // (themes/_template-small.css), to take the dark side of its values
  const hooks = filterRules(elements, (selector, body) => {
    const list = declarations(body);
    return list.every((d) => d.startsWith("--")) ? rule(selector, list) : "";
  });
  return hooks + shared;
}

/**
 * The published text of dist/components/<name>.css.
 * @param {string} name the file, with no extension
 * @param {string} css its source
 * @param {{ settings: string, elements: string }} core the sources of the two layers, imports inlined
 */
export function pieceCss(name, css, { settings, elements }) {
  const code = withoutComments(css);
  // Keyframes only: there is no element to prepare
  if (!code.includes(".luz-")) return LAYER_ORDER + inLayer("components", css);
  const shared = sharedRules(name, withoutComments(elements));
  const read = filterRules(withoutComments(settings), (selector, body) => {
    const list = declarations(body).filter((d) => reads(code + shared, d.split(":")[0].trim()));
    return list.length ? rule(selector, list) : "";
  });
  return (
    LAYER_ORDER +
    (read && inLayer("settings", read)) +
    inLayer("generic", BOX) +
    (shared && inLayer("elements", shared)) +
    inLayer("components", css)
  );
}
