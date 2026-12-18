/**
 * LUZ stylelint plugin — DR-19 (DESIGN.md): a pixel is for a line.
 *
 * A size, a space or a distance is a token or a unit that follows the reader's text size (rem, em, ch). A pixel
 * literal is allowed where a line must stay a line: in a border, an outline (and its offset), a text-decoration or a
 * stroke, and anywhere when every pixel in the value is one or less (the clip of a visually hidden box, the pixel that
 * joins a border to its neighbour, `calc(var(--luz-radius-md) - 1px)`). Any other pixel is reported, unless
 * scripts/stylelint/px-allowed.js lists that declaration, in that file, with its reason (the sizes that are still
 * pixels, and no token yet), or the line carries `stylelint-disable-next-line luz/no-px-literal -- reason`.
 *
 * Where it applies is the config's: core's components, elements and objects, and catalog. The settings and the theme
 * template define the values and are not read. No dependency: a regular expression on the value of each declaration.
 */
import { relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import stylelint from "stylelint";
import { PX_ALLOWED } from "./px-allowed.js";

const ruleName = "luz/no-px-literal";
const messages = stylelint.utils.ruleMessages(ruleName, {
  rejected: (declaration) =>
    `Pixel literal in "${declaration}": a size is a token or a rem, a pixel is for a line (a border, an outline, one pixel or less; DR-19). If it is still a size with no token, list it with its reason in scripts/stylelint/px-allowed.js.`,
});

const root = fileURLToPath(new URL("../../", import.meta.url));

/** The properties that draw a line: a border and its widths (not its radius), an outline and its offset, a rule, a stroke. */
const LINE = /^(border|outline|column-rule)(-(?!.*radius).*)?$|^(text-decoration-thickness|text-underline-offset|stroke-width)$/;

/** True when a value has a pixel that is more than a hairline. */
export function hasSizePx(prop, value) {
  if (LINE.test(prop)) return false;
  return [...value.matchAll(/(-?\d*\.?\d+)px\b/g)].some((m) => Math.abs(parseFloat(m[1])) > 1);
}

const rule = (enabled, options) => (cssRoot, result) => {
  if (!enabled) return;
  const allow = options?.allow ?? PX_ALLOWED;
  cssRoot.walkDecls((decl) => {
    if (!hasSizePx(decl.prop, decl.value)) return;
    const declaration = `${decl.prop}: ${decl.value.replace(/\s+/g, " ").trim()}`;
    const file = decl.source?.input.file ? relative(root, decl.source.input.file).split(sep).join("/") : "";
    if ((allow[file] ?? []).some(([listed]) => listed === declaration)) return;
    stylelint.utils.report({ result, ruleName, node: decl, message: messages.rejected(declaration), word: decl.prop });
  });
};

rule.ruleName = ruleName;
rule.messages = messages;

export default stylelint.createPlugin(ruleName, rule);
