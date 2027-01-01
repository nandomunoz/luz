/**
 * LUZ — contrast engine (PRINCIPLES.md §1, red lines 5 and 7).
 *
 * One place for the colour maths and for the list of token pairs the system
 * promises to keep readable. Three things use it, so they cannot disagree:
 *   - bin/luz-tokens.js, `check-contrast`, for a consumer's own overrides;
 *   - scripts/check-contrast.js, the check of LUZ's shipped themes;
 *   - tests/helpers/design-tokens.js, the ratios the docs pages print.
 *
 * WCAG 2.x relative luminance only. APCA is not normative and is not used.
 * No dependency, no file access and no DOM: it runs in Node and in a browser.
 */

/* ---- Colours ------------------------------------------------------------ */

const NAMED = { transparent: [0, 0, 0, 0], white: [255, 255, 255, 1], black: [0, 0, 0, 1] };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/**
 * A colour as { r, g, b, a } (0–255, alpha 0–1). Reads #rgb, #rgba, #rrggbb,
 * #rrggbbaa, rgb()/rgba() and hsl()/hsla() in the comma and the space syntax,
 * white, black and transparent, and color-mix() of those in srgb or oklab.
 * Anything else (a named colour, oklch(), a mix in another space…) throws: a
 * pair that cannot be measured is never reported as fine.
 */
export function parseColor(value) {
  const text = String(value).trim().toLowerCase();
  if (text.startsWith("color-mix(")) {
    const mixed = mix(text);
    if (mixed) return mixed;
  }
  if (text in NAMED) {
    const [r, g, b, a] = NAMED[text];
    return { r, g, b, a };
  }
  const hex = text.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
    const byte = (i) => parseInt(full.slice(i, i + 2), 16);
    return { r: byte(0), g: byte(2), b: byte(4), a: full.length === 8 ? byte(6) / 255 : 1 };
  }
  const fn = text.match(/^(rgba?|hsla?)\(([^)]+)\)$/);
  if (fn) {
    const parts = fn[2].split(/[\s,/]+/).filter(Boolean);
    const number = (p, scale = 1) => (p.endsWith("%") ? (parseFloat(p) / 100) * scale : parseFloat(p));
    if (parts.length >= 3 && parts.length <= 4 && parts.every((p) => !Number.isNaN(parseFloat(p)))) {
      const a = parts[3] === undefined ? 1 : clamp(number(parts[3], 1), 0, 1);
      if (fn[1].startsWith("rgb")) {
        const [r, g, b] = parts.slice(0, 3).map((p) => clamp(number(p, 255), 0, 255));
        return { r, g, b, a };
      }
      const [r, g, b] = hslToRgb(((parseFloat(parts[0]) % 360) + 360) % 360, clamp(number(parts[1], 1), 0, 1), clamp(number(parts[2], 1), 0, 1));
      return { r, g, b, a };
    }
  }
  throw new Error(`cannot read the colour "${value}": write it as #rrggbb, rgb(), rgba(), hsl() or hsla()`);
}

/** A list split at its top-level commas: the ones inside brackets or parentheses belong to one item. */
export function splitList(text) {
  const out = [];
  let depth = 0;
  let current = "";
  for (const c of text) {
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    if (c === "," && depth === 0) {
      out.push(current.trim());
      current = "";
    } else current += c;
  }
  return [...out, current.trim()].filter(Boolean);
}

/** color-mix(in srgb | oklab, <colour> [%], <colour> [%]) as the browser computes it: premultiplied by alpha, clipped to sRGB. Null when it is written another way. */
function mix(text) {
  const args = splitList(text.slice(10, -1));
  const space = args[0].match(/^in\s+(srgb|oklab)$/)?.[1];
  if (!space || args.length !== 3) return null;
  const [p, q] = args.slice(1).map((arg) => {
    const share = arg.match(/(?:^|\s)(\d*\.?\d+)%(?=\s|$)/);
    return { colour: parseColor(share ? arg.replace(share[0], " ") : arg), share: share ? parseFloat(share[1]) / 100 : null };
  });
  const first = p.share ?? (q.share === null ? 0.5 : 1 - q.share);
  const second = q.share ?? 1 - first;
  const sum = first + second;
  if (!(sum > 0) || second < 0) return null;
  const [w1, w2] = [first / sum, second / sum];
  const a = p.colour.a * w1 + q.colour.a * w2;
  const [x, y] = [p.colour, q.colour].map((c) => (space === "oklab" ? oklab(c) : [c.r, c.g, c.b]));
  const part = x.map((v, i) => (a === 0 ? 0 : (v * p.colour.a * w1 + y[i] * q.colour.a * w2) / a));
  const [r, g, b] = (space === "oklab" ? fromOklab(part) : part).map((v) => clamp(v, 0, 255));
  return { r, g, b, a: a * Math.min(1, sum) };
}

/** `top` over `bottom`, opaque. */
export const over = (top, bottom) => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: 1,
});

export const luminance = ({ r, g, b }) => {
  const c = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};

/** The WCAG ratio of two opaque colours. */
export const ratio = (x, y) => {
  const [a, b] = [luminance(x), luminance(y)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

/** A ratio as the docs print it: rounded down to one decimal, so a printed "4.5" always passes 4.5. */
export const formatRatio = (value) => `${(Math.floor(value * 10 + 1e-9) / 10).toFixed(1)}:1`;

/* ---- How far apart two colours look ---------------------------------------
   Distance in OKLab (Euclidean; 0.02 is about the smallest difference a person
   sees side by side). `vision` simulates a colour vision deficiency on both
   colours first (Machado, Oliveira and Fernandes 2009, severity 1): "protan"
   (no red cones), "deutan" (no green cones) or "tritan" (no blue cones). */

const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const encode = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const DEFICIENCY = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

/** A colour as it looks with a deficiency ("protan", "deutan", "tritan"); the same colour for anything else. */
export function simulate({ r, g, b }, vision) {
  const m = DEFICIENCY[vision];
  if (!m) return { r, g, b };
  const lin = [r, g, b].map(linear);
  const [x, y, z] = m.map((row) => encode(clamp(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2], 0, 1)));
  return { r: x, g: y, b: z };
}

/** A colour in OKLab: [L, a, b]. */
export function oklab({ r, g, b }) {
  const [lr, lg, lb] = [r, g, b].map(linear);
  const l = Math.cbrt(0.4122215 * lr + 0.5363325 * lg + 0.051446 * lb);
  const m = Math.cbrt(0.2119035 * lr + 0.6806995 * lg + 0.107397 * lb);
  const s = Math.cbrt(0.0883025 * lr + 0.2817188 * lg + 0.6299787 * lb);
  return [0.2104543 * l + 0.7936178 * m - 0.004072 * s, 1.9779985 * l - 2.4285922 * m + 0.4505937 * s, 0.025904 * l + 0.7827718 * m - 0.8086758 * s];
}

/** OKLab [L, a, b] back to sRGB [r, g, b], 0–255; not clipped. */
function fromOklab([L, a, b]) {
  const l = (L + 0.3963378 * a + 0.2158038 * b) ** 3;
  const m = (L - 0.1055613 * a - 0.0638542 * b) ** 3;
  const s = (L - 0.0894842 * a - 1.2914855 * b) ** 3;
  return [4.0767417 * l - 3.3077116 * m + 0.2309699 * s, -1.268438 * l + 2.6097574 * m - 0.3413194 * s, -0.0041961 * l - 0.7034186 * m + 1.7076147 * s].map(encode);
}

/** The OKLab distance of two opaque colours, as seen with `vision` (none by default). */
export function colorDistance(x, y, vision) {
  const [p, q] = [x, y].map((c) => oklab(vision ? simulate(c, vision) : c));
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/* ---- The pairs ------------------------------------------------------------
   { fg: [tokens], bg: [specs], min, kind }. A background written "a > b" is
   token a composited over token b, over the page. kind says what the minimum
   protects: "text" (WCAG 1.4.3), "disabled-text" (LUZ keeps 3:1, red line 7)
   "ui" (focus ring, field borders and icons, WCAG 1.4.11) or "decorative"
   (the track and the grid of a chart, and the fill on its track: the figure
   is text, so WCAG asks nothing, and LUZ keeps a floor so they are still
   seen). An advisory
   pair is an aim LUZ sets itself, stricter than WCAG: it is reported and
   never fails the check. */

const SURFACES = ["surface-page", "surface", "surface-hover", "surface-muted", "input-bg"];
const STATUS = ["success", "danger", "warning", "info", "teal", "purple"];
const CODE = ["comment", "keyword", "name", "property", "string", "literal"].map((t) => `code-${t}`);
export const CHART = [1, 2, 3, 4, 5, 6].map((n) => `chart-${n}`);

export const PAIRS = [
  // Text and links on the surfaces they sit on
  { fg: ["text-primary", "text-secondary", "brand-primary", "brand-hover"], bg: SURFACES, min: 4.5, kind: "text" },
  { fg: ["text-primary", "text-secondary"], bg: ["surface-strong", "surface-pressed"], min: 4.5, kind: "text" },
  { fg: ["text-muted"], bg: ["input-bg", "surface-page", "surface"], min: 4.5, kind: "text" },
  { fg: ["text-disabled"], bg: ["surface-page", "surface", "input-bg", "surface-muted", "surface-strong"], min: 3, kind: "disabled-text" },
  // Text on solid fills
  { fg: ["text-on-fill"], bg: ["brand-fill", "brand-fill-hover", "brand-fill-active", "color-danger-fill"], min: 4.5, kind: "text" },
  // Sidebar
  { fg: ["sidebar-text", "sidebar-label", "sidebar-text-hover"], bg: ["sidebar-bg"], min: 4.5, kind: "text" },
  { fg: ["sidebar-text-hover"], bg: ["sidebar-hover"], min: 4.5, kind: "text" },
  { fg: ["sidebar-active-text"], bg: ["sidebar-active-bg"], min: 4.5, kind: "text" },
  { fg: ["sidebar-logo-text"], bg: ["sidebar-logo-bg"], min: 4.5, kind: "text" },
  // Status text on its tint (alerts, tags), also on a hovered row
  ...STATUS.map((s) => ({
    fg: [`color-${s}`],
    bg: [`color-${s}-bg > surface-page`, `color-${s}-bg > surface`, `color-${s}-bg > surface-hover`],
    min: 4.5,
    kind: "text",
  })),
  { fg: ["color-code"], bg: ["surface-page", "surface", "surface-muted"], min: 4.5, kind: "text" },
  // Non-text: focus ring, field boundaries, outlines (WCAG 1.4.11)
  { fg: ["focus-ring"], bg: [...SURFACES, "surface-strong"], min: 3, kind: "ui" },
  { fg: ["input-border"], bg: ["input-bg"], min: 3, kind: "ui" },
  { fg: ["outline"], bg: ["surface-page", "surface"], min: 3, kind: "ui" },
  // Progress and player seek bars: the fill on the track (surface-muted) and the
  // played part on the buffered part (surface-pressed)
  { fg: ["brand-primary"], bg: ["surface-muted", "surface-pressed"], min: 3, kind: "ui" },
  // Also on the strong surface (tooltip, toast, table header) and as plain text
  // on every surface: status and code colours and their tints keep 4.5:1 there
  ...STATUS.map((s) => ({
    fg: [`color-${s}`],
    bg: [`color-${s}-bg > surface-strong`, "surface-page", "surface", "surface-hover", "surface-muted", "surface-strong"],
    min: 4.5,
    kind: "text",
  })),
  { fg: ["color-code"], bg: ["surface-strong"], min: 4.5, kind: "text" },
  // Syntax colours on the code block (.luz-code-block sits on surface-muted)
  { fg: CODE, bg: ["surface-muted"], min: 4.5, kind: "text" },
  // ... and where a page draws the block recessed (a window with a title bar,
  // a terminal: the text colour tinted over the page), no lighter than a hovered row
  { fg: CODE, bg: ["surface-hover"], min: 4.5, kind: "text" },
  // The field border on every surface a field can sit on (WCAG 1.4.11)
  { fg: ["input-border"], bg: [...SURFACES, "surface-strong"], min: 3, kind: "ui" },
  // .luz-badge--gray: white text on the outline colour
  { fg: ["text-on-fill"], bg: ["outline"], min: 4.5, kind: "text" },
  // The error mark of a form field, on the field itself (select, input)
  { fg: ["color-danger"], bg: ["input-bg"], min: 3, kind: "ui" },
  // What the component pages print and no row above covers: the body text of
  // an alert on its tint, a link or an avatar on the brand tint, the checked
  // box and the active sidebar entry as shapes, text on a video
  { fg: ["text-primary", "text-secondary"], bg: STATUS.map((s) => `color-${s}-bg > surface-page`), min: 4.5, kind: "text" },
  { fg: ["text-primary", "text-secondary", "brand-primary"], bg: ["brand-subtle > surface-page"], min: 4.5, kind: "text" },
  // A primary button and a focus ring on the brand tint (a band, a hovered
  // outline button): 1.4.11, strict. In dark mode the fill is the thinnest
  // pair of the system, so a change to the tint or the fill fails here first
  { fg: ["brand-fill", "focus-ring"], bg: ["brand-subtle > surface-page"], min: 3, kind: "ui" },
  // A checked box and a switch track are told apart by their mark and their
  // border, so their fill on the page is a stricter aim than WCAG 1.4.11
  // needs: reported, never failing
  { fg: ["brand-fill"], bg: ["surface-page", "surface"], min: 3, kind: "ui", advisory: true },
  { fg: ["brand-primary"], bg: ["surface-strong"], min: 3, kind: "ui" },
  { fg: ["sidebar-active-bg"], bg: ["sidebar-bg"], min: 3, kind: "ui" },
  { fg: ["text-on-fill"], bg: ["surface-media"], min: 4.5, kind: "text" },
  // Site's bands (notice, cookie banner): a link and a focus ring on the
  // warning notice, a primary button's edge on the muted band, and the edge
  // of a checkbox on its field surface
  { fg: ["brand-primary"], bg: ["color-warning-bg > surface-page"], min: 4.5, kind: "text" },
  { fg: ["focus-ring"], bg: ["color-warning-bg > surface-page"], min: 3, kind: "ui" },
  { fg: ["brand-fill"], bg: ["surface-muted"], min: 3, kind: "ui" },
  { fg: ["outline"], bg: ["input-bg"], min: 3, kind: "ui" },
  // Charts: a series is a graphic (WCAG 1.4.11) on every surface a chart can
  // sit on; the empty part of a bar and the grid are quieter by design, and
  // the fill is told from the empty part by 2:1
  { fg: CHART, bg: ["surface-page", "surface", "surface-hover", "surface-muted", "surface-strong"], min: 3, kind: "ui" },
  { fg: ["chart-track"], bg: ["surface-page", "surface", "surface-muted"], min: 1.5, kind: "decorative" },
  { fg: ["chart-grid"], bg: ["surface-page", "surface", "surface-muted"], min: 1.3, kind: "decorative" },
  { fg: CHART, bg: ["chart-track"], min: 2, kind: "decorative" },
];

/** LUZ's own high-contrast mode goes beyond AA where it can: syntax colours keep 7:1 (WCAG 1.4.6). */
export const HIGH_CONTRAST_PAIRS = [
  { fg: CODE, bg: ["surface-muted"], min: 7, kind: "text" },
  // ... and the series of a chart keep 4.5:1, the grid 3:1
  { fg: CHART, bg: ["surface-page", "surface", "surface-hover", "surface-muted", "surface-strong"], min: 4.5, kind: "ui" },
  { fg: ["chart-grid"], bg: ["surface-page", "surface", "surface-muted"], min: 3, kind: "ui" },
];

/** The pairs to measure in a mode; `mode` is "high-contrast" for LUZ's own mode only. */
export const pairsFor = (mode) => (mode === "high-contrast" ? [...PAIRS, ...HIGH_CONTRAST_PAIRS] : PAIRS);

/** The same list, one entry per foreground and background. */
export function expandPairs(pairs) {
  const out = [];
  for (const { fg, bg, min, kind, advisory = false } of pairs) for (const f of fg) for (const b of bg) out.push({ fg: f, bg: b, min, kind, advisory });
  return out;
}

/* ---- Token values ------------------------------------------------------- */

const REFERENCE = /(?<![\w-])(var|light-dark)\(/i;
/** References followed for one token: a file that is not a theme cannot make the reader run for ever. */
const MAX_REFERENCES = 500;

/**
 * A resolver over a map of custom-property names to raw values: puts the value
 * of every var() in its place, with its fallback, and picks the side of every
 * light-dark() that `scheme` ("light" or "dark") asks for, down to literals. It
 * lists the names it passed through. Throws for a name that is not defined anywhere.
 */
export function createResolver(values, { scheme = "light" } = {}) {
  let left = 0;
  /** @returns {{ value: string, chain: string[] }} */
  function resolve(name, path = []) {
    if (path.includes(name)) throw new Error(`${name} refers to itself`);
    if (values[name] === undefined) throw new Error(`${name} is not defined`);
    const chain = [name];
    const value = replace(values[name], [...path, name], chain);
    return { value, chain };
  }
  function replace(text, path, chain) {
    let out = "";
    let rest = text;
    for (let at = rest.match(REFERENCE); at; at = rest.match(REFERENCE)) {
      const open = at.index + at[0].length - 1;
      let end = open;
      for (let depth = 0; end < rest.length; end++) {
        if (rest[end] === "(") depth++;
        else if (rest[end] === ")" && --depth === 0) break;
      }
      const args = splitList(rest.slice(open + 1, end));
      out += rest.slice(0, at.index);
      rest = rest.slice(end + 1);
      if (--left < 0) throw new Error(`${path[0]} refers to too many tokens`);
      if (at[1].toLowerCase() === "light-dark") {
        if (args.length !== 2) throw new Error(`light-dark() takes two colours: "${text}"`);
        out += replace(args[scheme === "dark" ? 1 : 0], path, chain);
      } else if (values[args[0]] === undefined && args.length > 1) out += replace(args.slice(1).join(", "), path, chain);
      else {
        const found = resolve(args[0], path);
        chain.push(...found.chain);
        out += found.value;
      }
    }
    return (out + rest).trim();
  }
  return (name) => {
    left = MAX_REFERENCES;
    return resolve(name);
  };
}

/**
 * Measure `pairs` with a resolver. `token(name)` returns the resolver's result
 * for `--luz-<name>`. A background spec "a > b" is a over b over the page.
 * Returns { results, unreadable }: one result per pair, and the pairs that
 * could not be measured with the reason.
 */
export function measure(resolve, pairs) {
  const results = [];
  const unreadable = [];
  const colour = (name) => {
    const { value, chain } = resolve(`--luz-${name}`);
    try {
      return { colour: parseColor(value), chain };
    } catch (error) {
      error.tokens = chain;
      throw error;
    }
  };
  const surface = (spec) => {
    const layers = spec.split(">").map((s) => s.trim());
    let result = colour("surface-page").colour;
    const chain = [];
    for (const layer of layers.reverse()) {
      const c = colour(layer);
      chain.push(...c.chain);
      result = over(c.colour, result);
    }
    return { colour: result, chain };
  };
  for (const { fg, bg, min, kind, advisory } of expandPairs(pairs)) {
    try {
      const back = surface(bg);
      const front = colour(fg);
      const value = ratio(over(front.colour, back.colour), back.colour);
      results.push({ foreground: `--luz-${fg}`, background: bg, ratio: value, minimum: min, kind, advisory, ok: value + 1e-9 >= min, front: front.chain, tokens: [...front.chain, ...back.chain] });
    } catch (error) {
      unreadable.push({ foreground: `--luz-${fg}`, background: bg, reason: error.message, tokens: error.tokens ?? [] });
    }
  }
  return { results, unreadable };
}
