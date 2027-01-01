/**
 * LUZ — what `luz-tokens check-contrast` says beyond the numbers of check.js:
 * the token to change in a pair that fails, the values that are LUZ's own
 * because the file left them, and the colours under a name LUZ does not have.
 * A module of its own so that luz-check, which has its own words, does not
 * carry it.
 */
import { parseColor } from "./contrast.js";

/** Whether a value follows from another token of the theme; a primitive (--luz-blue-70) is a value of its own. */
export const isDerived = (value) => /var\(\s*--(?!luz-[a-z]+-\d+\s*[,)])/.test(value);

const PRIMITIVE = /^--luz-[a-z]+-\d+$/;

/** Unknown names reported: past these the file is not a theme, and each one is compared with every token. */
const MAX_UNKNOWN = 20;

/** The smallest number of single-letter changes between two names, or 4 when there are more than 3. */
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 4;
  let row = [...b, ""].map((_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return Math.min(4, row[b.length]);
}

/** @param {{ file: string, rules: object[] }[]} sources as analyze() takes them: LUZ's tokens first */
export function explainer(sources) {
  const known = new Set(sources[0]?.rules.flatMap((rule) => rule.declarations.map((d) => d.name)));
  const unknown = new Map();
  // LUZ's own values in a pair that fails: the token to set is one the file does not name
  const inheritedOf = (tokens, resolve, origin) =>
    [...new Set(tokens)].filter((t) => origin[t]?.file === "tokens" && (!PRIMITIVE.test(t) || t.startsWith("--luz-chart-"))).map((t) => ({ token: t, value: resolve(t).value }));
  // What to change in a pair that fails: the colours the file writes that its foreground follows from, or the
  // foreground itself; and for a file with a page of its own, the surface it left as LUZ has it
  const changeOf = ({ front, tokens }, values, origin) => {
    const mine = (t) => origin[t] && origin[t].file !== "tokens";
    const own = [...new Set(front)].filter((t) => mine(t) && !isDerived(values[t]));
    const back = tokens.slice(front.length).filter((t) => !PRIMITIVE.test(t));
    if (own.length && mine("--luz-surface-page") && !back.some(mine)) return [back[back.length - 1]];
    return own.length ? own : [front[0]];
  };
  return {
    unknown,
    failure: (result, { values, origin, resolve }) => ({ change: changeOf(result, values, origin), inherited: inheritedOf(result.tokens, resolve, origin) }),
    target({ origin, resolve }) {
      // A colour under a name LUZ does not have is read by nothing, unless a component has it: a typo, or a token of another version
      for (const [name, { file, line }] of Object.entries(origin)) {
        if (unknown.size === MAX_UNKNOWN) break;
        if (file === "tokens" || !name.startsWith("--luz-") || known.has(name) || unknown.has(name)) continue;
        try {
          parseColor(resolve(name).value);
        } catch {
          continue;
        }
        const near = [...known].map((k) => [distance(name, k), k]).sort((a, b) => a[0] - b[0])[0];
        unknown.set(name, { token: name, file, line, closest: near && near[0] < 4 ? near[1] : null });
      }
    },
  };
}
