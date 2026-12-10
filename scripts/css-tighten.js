/**
 * LUZ Design System — the last pass over a minified stylesheet
 *
 * esbuild's minifier leaves some white space that CSS does not need. The
 * core build (scripts/build-core.js) runs tightenCss() on every .min.css it
 * writes, after esbuild.transform, to give those bytes back to the budget
 * (budgets.json, red line 17). Only these spaces go, and nothing else:
 *
 * - after the colon of a custom property, and after a comma in its value:
 *   "--luz-x: max(a, b)" is "--luz-x:max(a,b)". The space before a custom
 *   property's value is not part of it (CSS Variables, "leading and trailing
 *   white space is removed"), and a comma separates tokens on its own;
 * - around the * and the / of a declaration's value: calc(-1 * x),
 *   aspect-ratio: 16 / 9, grid-column: 1 / -1, content: "x" / "". A + or a -
 *   in calc() keeps its spaces, and a selector is never touched (".a * .b" is
 *   a descendant combinator);
 * - between @supports or @container and the "(" of its condition, and after a
 *   colon inside that condition, as esbuild already does for @media.
 *
 * A string or a comment is copied as it is. A small scanner of its own, no
 * dependency (red line 1). Input is esbuild's output: one line, no nesting.
 */

/** Index just past the string that starts at `i` (a quote). */
function skipString(css, i) {
  const quote = css[i];
  for (i++; i < css.length && css[i] !== quote; i++) if (css[i] === "\\") i++;
  return i + 1;
}

/** One prelude of an at-rule with a condition, its spaces tightened. */
function tightenCondition(prelude) {
  return prelude.replace(/^@(supports|container) \(/, "@$1(").replace(/\(([a-z-]+): /g, "($1:");
}

/** One declaration value ("max(a, b)", "calc(-1 * x)"), its spaces tightened. */
function tightenValue(value, custom) {
  let out = "";
  for (let i = 0; i < value.length; ) {
    const c = value[i];
    if (c === '"' || c === "'") {
      const end = skipString(value, i);
      out += value.slice(i, end);
      i = end;
    } else if (c === " " && (value[i + 1] === "*" || value[i + 1] === "/") && value[i + 2] === " ") {
      out += value[i + 1];
      i += 3;
    } else if (custom && c === "," && value[i + 1] === " ") {
      out += ",";
      i += 2;
    } else {
      out += c;
      i++;
    }
  }
  return custom ? out.replace(/^\s+/, "") : out;
}

/**
 * The minified stylesheet with the spaces above removed.
 * @param {string} css esbuild's minified output
 * @returns {string}
 */
export function tightenCss(css) {
  let out = "";
  // Each open block is "rules" (a stylesheet, @layer, @media, @supports,
  // @container, @keyframes) or "decls" (a style rule, a keyframe)
  const blocks = ["rules"];
  let i = 0;
  while (i < css.length) {
    const inDecls = blocks[blocks.length - 1] === "decls";
    if (css.startsWith("/*", i)) {
      const end = css.indexOf("*/", i + 2);
      const stop = end === -1 ? css.length : end + 2;
      out += css.slice(i, stop);
      i = stop;
      continue;
    }
    if (css[i] === "}") {
      blocks.pop();
      out += "}";
      i++;
      continue;
    }
    // Read up to the next { ; or } outside a string and a bracket
    let j = i;
    let depth = 0;
    while (j < css.length) {
      const c = css[j];
      if (c === '"' || c === "'") {
        j = skipString(css, j);
        continue;
      }
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (depth === 0 && (c === "{" || c === ";" || c === "}")) break;
      j++;
    }
    const piece = css.slice(i, j);
    const stop = css[j];
    if (inDecls && stop !== "{") {
      // A declaration: name, colon, value
      const colon = piece.indexOf(":");
      if (colon === -1) out += piece;
      else {
        const name = piece.slice(0, colon);
        out += `${name}:${tightenValue(piece.slice(colon + 1), name.trim().startsWith("--"))}`;
      }
      if (stop === ";") out += ";";
      i = stop === ";" ? j + 1 : j;
      continue;
    }
    if (stop === "{") {
      const atRule = piece.trimStart().startsWith("@");
      const opensRules = atRule && !/^@(font-face|page|property)\b/.test(piece.trimStart());
      out += (atRule ? tightenCondition(piece) : piece) + "{";
      blocks.push(opensRules ? "rules" : "decls");
      i = j + 1;
      continue;
    }
    // A statement (@layer a, b;) or the end of the input
    out += piece + (stop === ";" ? ";" : "");
    i = stop === ";" ? j + 1 : j;
  }
  return out;
}
