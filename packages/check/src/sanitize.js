/**
 * LUZ check: what may reach a terminal or a model (f5-ai-ready.md 8 "Output
 * escaping" and "Prompt injection", the review answers of security-auditor
 * Q3). Everything the tool prints that came from a file, a path or an
 * argument goes through one of these three functions.
 *
 *   echoName(value)     the value when it is a name of the echo alphabet
 *                       (^[A-Za-z0-9_:.\-/]{1,64}$), else UNREADABLE. Used for
 *                       a class, an attribute, a tag, a token: never a sentence.
 *   displayPath(path)   a path as it is printed: what is outside the readable
 *                       alphabet (control characters, escape, bidi, invisible
 *                       and private-use characters) is written \u{hex}, never
 *                       dropped, so two different names stay different.
 *                       Letters of any script, accents and spaces stay.
 *   cleanText(value, max = 80)
 *                       free text taken from somewhere (an error message of
 *                       the system, say): escape sequences and every
 *                       character of those ranges removed, cut at `max`.
 *
 * The unsafe ranges are a list of code points, not a regexp over \p{…}, so
 * they do not change with the Unicode tables of the Node that runs them.
 */

export const UNREADABLE = "<an unreadable name>";

const ECHO_NAME = /^[A-Za-z0-9_:.\-/]{1,64}$/;

// Inclusive ranges that are never printed as they are: C0, DEL and C1 (ESC,
// BEL, NEL…), the soft hyphen and the format characters that are invisible or
// reorder text (Arabic letter mark, zero-width, bidi marks, overrides and
// isolates, word joiner and invisible operators, BOM), the line and paragraph
// separators, the specials, private use (both planes) and the tag characters
// (U+E0000-E007F: ASCII a model can read and a person cannot), surrogates.
// eslint-disable-next-line no-control-regex -- the control characters are what it looks for
const UNSAFE = /[\0-\x1f\x7f-\x9f\xad\u0600-\u0605\u061c\u06dd\u070f\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ud800-\uf8ff\ufeff\ufff9-\ufffb\ufffe\uffff\u{1d173}-\u{1d17a}\u{e0000}-\u{e0fff}\u{f0000}-\u{10ffff}]/gu;
// CSI up to its final byte, OSC up to BEL or ST (ESC \), and any other escape with the character after it
// eslint-disable-next-line no-control-regex -- the escape character is what it looks for
const ESCAPE = /\x1b(?:\[[^@-~]*[@-~]?|\](?:(?!\x1b\\)[^\x07])*(?:\x07|\x1b\\)?|[^[\]])?/gu;

/** The name when it can be printed as it is, else "<an unreadable name>". */
export function echoName(value) {
  return typeof value === "string" && ECHO_NAME.test(value) ? value : UNREADABLE;
}

const hex = (char) => `\\u{${char.codePointAt(0).toString(16)}}`;

/** A path for a terminal or a report: unsafe characters and backslashes as \u{hex}. */
export function displayPath(path) {
  return String(path).replace(/\\/g, hex).replace(UNSAFE, hex);
}

/** Free text with no escape sequence and no unsafe character, cut at `max` characters. */
export function cleanText(value, max = 80) {
  const out = String(value).replace(ESCAPE, "").replace(UNSAFE, "");
  const kept = [...out];
  if (kept.length <= max) return out;
  return max > 1 ? `${kept.slice(0, max - 1).join("")}…` : kept.slice(0, max).join("");
}
