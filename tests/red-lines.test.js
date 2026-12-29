/**
 * LUZ — the red lines of PRINCIPLES.md that can be checked on the sources,
 * without a browser. The browser half is tests/red-lines.spec.js; stylelint
 * (stylelint.config.js) and ESLint (eslint.config.js) cover the CSS and JS
 * rules; scripts/check-*.js cover sizes, contrast tokens and generated files.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { execFileSync } from "node:child_process";
import { BASE_PATH } from "../scripts/docs-site/plugin.js";
import { quoted } from "./helpers/quoted-attributes.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(root, path), "utf-8");
const SKIP = new Set(["node_modules", "dist", ".git"]);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}
const filesIn = (dirs, extensions) =>
  dirs.flatMap((dir) => [...walk(resolve(root, dir))]).filter((p) => extensions.includes(extname(p).toLowerCase()));
const rel = (path) => relative(root, path);

const { debt } = JSON.parse(read("tests/fixtures/red-line-debt.json"));
const unregistered = (check, offenders) =>
  offenders.filter((text) => !debt.some((entry) => entry.check === check && text.includes(entry.match)));

/* ---- The debt register itself --------------------------------------------- */

describe("red-line debt register (tests/fixtures/red-line-debt.json)", () => {
  it("names the red line, the check, the match and what to do for every entry", () => {
    for (const entry of debt) {
      expect(entry.rl).toMatch(/^RL-\d+$/);
      expect(["third-party", "focus", "state-cue", "disabled-contrast", "hover-contrast", "token-contrast"]).toContain(entry.check);
      expect(entry.match.length).toBeGreaterThan(5);
      expect(entry.what.length).toBeGreaterThan(20);
    }
  });

  // PRINCIPLES.md, "Migration": a red-line breach is fixed before the next
  // release. CI sets LUZ_RELEASE on main and on pull requests into main.
  it.runIf(process.env.LUZ_RELEASE === "true")("is empty before a release", () => {
    expect(debt.map((e) => `${e.rl}: ${e.what}`)).toEqual([]);
  });
});

/* ---- RL-1: no runtime dependency ------------------------------------------ */

describe("RL-1: no runtime dependency", () => {
  const manifests = ["package.json", ...["packages", "apps"].flatMap((dir) =>
    readdirSync(resolve(root, dir))
      .map((name) => `${dir}/${name}/package.json`)
      .filter((path) => existsSync(resolve(root, path))),
  )];

  it.each(manifests)("%s has no dependencies", (path) => {
    const manifest = JSON.parse(read(path));
    for (const field of ["dependencies", "optionalDependencies", "bundleDependencies", "bundledDependencies"]) {
      const names = Object.keys(manifest[field] ?? {}).map((key) => (Array.isArray(manifest[field]) ? manifest[field][key] : key));
      // A private app consumes the three packages; nothing else ships to a page
      const allowed = path.startsWith("apps/") && field === "dependencies" ? (name) => name.startsWith("@luz-ds/") : () => false;
      expect(names.filter((name) => !allowed(name)), `${path} ${field}`).toEqual([]);
    }
    // The layers require each other, and nothing else
    for (const name of Object.keys(manifest.peerDependencies ?? {})) {
      expect(name, `${path} peerDependencies`).toMatch(/^@luz-ds\//);
    }
  });
});

/* ---- RL-8: one switch for reduced motion ---------------------------------- */

describe("RL-8: every duration token is zeroed under prefers-reduced-motion", () => {
  // The durations and the switch are tokens (packages/tokens/tokens.json); the built file is what a page loads
  const settings = read("packages/tokens/dist/luz-tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const reduce = settings.match(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*:root\s*\{([^}]*)\}/)?.[1] ?? "";
  const declared = [...new Set([...settings.matchAll(/(--luz-duration-[\w-]+)\s*:/g)].map((m) => m[1]))];

  it("declares durations and a reduce block", () => {
    expect(declared.length).toBeGreaterThan(2);
    expect(reduce).not.toBe("");
  });

  it("core's settings keep no duration and no reduce block of their own", () => {
    const own = read("packages/core/src/settings/_settings.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(own).not.toMatch(/--luz-duration-[\w-]+\s*:/);
    expect(own).not.toMatch(/prefers-reduced-motion/);
  });

  it.each(declared)("%s is 0 in the reduce block", (token) => {
    expect(reduce).toMatch(new RegExp(`${token}\\s*:\\s*0m?s\\s*;`));
  });

  it("no other file redefines a duration token (it would escape the switch)", () => {
    const offenders = filesIn(["packages", "apps"], [".css", ".html"])
      .filter((p) => /--luz-duration-[\w-]+\s*:/.test(readFileSync(p, "utf-8")))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});

/* ---- RL-12: no third-party request ---------------------------------------- */

describe("RL-12: no third-party URL in a place that loads it", () => {
  const EXTERNAL = /^\s*(https?:)?\/\//i;
  const LOADING_TAGS = /<(img|source|track|video|audio|script|iframe|embed|object|input|use|image|link)\b[^>]*>/gi;
  const LOADING_ATTRS = /\s(src|srcset|poster|data|href|xlink:href|imagesrcset)\s*=\s*("([^"]*)"|'([^']*)')/gi;
  const FETCHING_RELS = /\b(stylesheet|preload|modulepreload|prefetch|preconnect|dns-prefetch|icon|manifest|apple-touch-icon)\b/i;

  /** Markup that is shown as code is text, not a request. */
  const live = (html) =>
    html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(pre|code|template|textarea)\b[\s\S]*?<\/\1>/gi, "");

  const cssUrls = (css) =>
    [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/g)].map((m) => m[1] ?? m[2]);

  const offenders = [];
  for (const path of filesIn(["apps", "packages"], [".html"])) {
    const html = live(readFileSync(path, "utf-8"));
    for (const [tag] of html.matchAll(LOADING_TAGS)) {
      if (/^<link\b/i.test(tag) && !FETCHING_RELS.test(tag.match(/\brel\s*=\s*["']([^"']*)/i)?.[1] ?? "")) continue;
      for (const m of tag.matchAll(LOADING_ATTRS)) {
        const values = (m[3] ?? m[4]).split(",").map((v) => v.trim().split(/\s+/)[0]);
        for (const value of values) if (EXTERNAL.test(value)) offenders.push(`${rel(path)}: ${value}`);
      }
    }
    for (const [, style] of html.matchAll(/style\s*=\s*"([^"]*)"/gi)) {
      for (const url of cssUrls(style)) if (EXTERNAL.test(url)) offenders.push(`${rel(path)}: ${url}`);
    }
    for (const [, css] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      for (const url of cssUrls(css)) if (EXTERNAL.test(url)) offenders.push(`${rel(path)}: ${url}`);
    }
  }
  for (const path of filesIn(["apps", "packages"], [".css"])) {
    for (const url of cssUrls(readFileSync(path, "utf-8").replace(/\/\*[\s\S]*?\*\//g, ""))) {
      if (EXTERNAL.test(url)) offenders.push(`${rel(path)}: ${url}`);
    }
  }

  it("in the HTML and CSS of the packages and the apps", () => {
    expect(unregistered("third-party", offenders)).toEqual([]);
  });
});

/* ---- RL-12: the one frame an app may open (owner decision L-03) ------------ */

describe("RL-12: the clause about the one frame an app may open", () => {
  const principles = read("PRINCIPLES.md");
  const clause = principles.split("\n").find((line) => /^12\. \*\*No third-party network request\*\*/.test(line)) ?? "";
  // what the other tests guard: only the Embed pages have a frame-src beyond 'self'
  // (tests/pages-csp.test.js), no package source names the address (tests/embed-docs.test.js)

  it("keeps the rule: no third-party request for fonts, scripts, images or analytics from a package or an app", () => {
    expect(clause).not.toBe("");
    for (const word of ["fonts", "scripts", "images", "analytics", "package", "app"]) expect(clause, word).toContain(word);
  });

  it("allows one frame only, the one a visitor asks for with a button and an answer", () => {
    expect(clause).toMatch(/one frame/i);
    expect(clause).toMatch(/\bbutton\b/i);
    expect(clause).toMatch(/\banswer|agrees?\b/i);
  });

  it("names the Embed page of the docs site, and that page exists", () => {
    const route = clause.match(/`(\/docs\/[^`\s]+\/)`/)?.[1];
    expect(route, "the route of the Embed page, in backticks, root-absolute with a trailing slash").toBe("/docs/catalog/embed/");
    expect(existsSync(resolve(root, "apps/docs/pages", route.replace(/^\/docs\//, "").replace(/\/$/, "") + ".html"))).toBe(true);
  });

  it("says that page's frame-src names that one service and no other page's does", () => {
    expect(clause).toContain("frame-src");
    expect(clause).toMatch(/no other page/i);
  });

  it("says the privacy page tells what the service receives, and the page does", () => {
    expect(clause).toMatch(/privacy page/i);
    expect(clause).toMatch(/receives/i);
    const privacy = read("apps/docs/pages/privacy.html").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(privacy).toMatch(/receives your IP address and details of your browser/);
  });

  it("says a package never names the address", () => {
    expect(clause).toMatch(/package never names/i);
  });

  it("records the owner decision L-03 with its date", () => {
    expect(clause).toMatch(/owner decision L-03, 2026-11-07/);
  });

  it("is not contradicted by the privacy principle: it says it is apart from the one frame of red line 12", () => {
    const bullet = principles.split("\n").find((line) => /^- \*\*No tracking, no analytics, no third-party domains/.test(line)) ?? "";
    expect(bullet).not.toBe("");
    expect(bullet).toMatch(/apart from the one frame of red line 12/);
  });
});

/* ---- RL-12: the visit count of the site (owner decision L-04) -------------- */

describe("RL-12: the clause about the visit count of the site", () => {
  const clause = read("PRINCIPLES.md").split("\n").find((line) => /^12\. \*\*No third-party network request\*\*/.test(line)) ?? "";

  it("allows one script, on the published site, after the visitor agrees, and records the decision", () => {
    expect(clause).toMatch(/one script/i);
    expect(clause).toContain("luzds.com");
    expect(clause).toMatch(/only after the visitor agrees/i);
    expect(clause).toMatch(/owner decision L-04, 2026-12-29/);
  });

  it("no package names the service, and one file of the apps does", () => {
    const naming = filesIn(["apps", "packages"], [".js", ".css"]).filter((path) => /cloudflareinsights/.test(readFileSync(path, "utf-8"))).map(rel);
    expect(naming).toEqual(["apps/site/analytics.js"]);
  });

  it("the privacy page says what Cloudflare receives, in English and Spanish", () => {
    for (const [file, word] of [["apps/docs/pages/privacy.html", /Cloudflare receives your IP address/], ["apps/docs/i18n/es/pages/privacy.html", /Cloudflare recibe tu dirección IP/]]) {
      expect(read(file)).toMatch(word);
      expect(read(file)).toContain('id="visits"');
      expect(read(file)).not.toMatch(/no analytics|ni analítica/i);
    }
  });
});

/* ---- RL-13: bundled fonts are MIT only ------------------------------------ */

describe("RL-13: every bundled font has an MIT-only licence next to it", () => {
  const FONT = [".woff2", ".woff", ".ttf", ".otf", ".eot"];
  const MIT = /Permission is hereby granted, free of charge/;
  const OTHER = /Open Font License|\bOFL\b|Apache License|GNU (Lesser )?General Public|Creative Commons|Ubuntu Font Licen[cs]e|Bitstream|\bdual[- ]licen[cs]ed\b|either (the )?licen[cs]e/i;
  const fonts = filesIn(["packages", "apps"], FONT);

  /** LICENSE-<Name>.txt in the font's folder or a parent, <Name> a prefix of the file name. */
  const licenceOf = (font) => {
    const stem = basename(font).replace(/[-_.].*$/, "").toLowerCase();
    for (let dir = dirname(font); dir.startsWith(root) && dir !== root; dir = dirname(dir)) {
      const match = readdirSync(dir).find((name) => {
        const m = name.match(/^LICENSE-(.+)\.txt$/i);
        return m && stem.startsWith(m[1].toLowerCase());
      });
      if (match) return join(dir, match);
    }
    return null;
  };

  it.each(fonts.map(rel))("%s", (font) => {
    const licence = licenceOf(resolve(root, font));
    expect(licence, `no LICENSE-<Font>.txt for ${font}`).not.toBeNull();
    const text = readFileSync(licence, "utf-8");
    expect(text, `${rel(licence)} is not the MIT licence`).toMatch(MIT);
    expect(text.match(OTHER)?.[0], `${rel(licence)} names another licence`).toBeUndefined();
  });
});

/* ---- RL-15: no new status colour, no new meaning --------------------------- */

describe("RL-15: status colours keep their set and their meaning", () => {
  // Changing either list changes the meaning of colour: it needs its own
  // changeset and the maintainer's approval (PRINCIPLES.md §6).
  const COLOR_TOKENS = [
    "--luz-color-code", "--luz-color-danger", "--luz-color-danger-bg", "--luz-color-danger-fill",
    "--luz-color-info", "--luz-color-info-bg", "--luz-color-purple", "--luz-color-purple-bg",
    "--luz-color-success", "--luz-color-success-bg", "--luz-color-teal", "--luz-color-teal-bg",
    "--luz-color-warning", "--luz-color-warning-accent", "--luz-color-warning-bg",
  ];
  // Modifier → the status it means. Hue names map to their one meaning.
  const MEANING = {
    success: "success", green: "success",
    danger: "danger", error: "danger", red: "danger",
    warning: "warning", yellow: "warning",
    info: "info", blue: "info",
    teal: "teal", purple: "purple",
  };
  const STATUS_BLOCKS = /\.luz-(alert|tag|badge|toast|btn|input|progress|meter|site-[\w-]+)--([a-z]+)\b/g;

  const css = filesIn(["packages"], [".css"]).map((p) => [rel(p), readFileSync(p, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "")]);

  it("no new --luz-color-* token, in the base modes or the custom themes", () => {
    const declared = new Set(css.flatMap(([, text]) => [...text.matchAll(/(--luz-color-[\w-]+)\s*:/g)].map((m) => m[1])));
    expect([...declared].filter((name) => !COLOR_TOKENS.includes(name))).toEqual([]);
  });

  it("no app redefines a status colour", () => {
    const offenders = filesIn(["apps"], [".css", ".html"])
      .filter((p) => /--luz-color-[\w-]+\s*:/.test(readFileSync(p, "utf-8")))
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it("a status modifier only uses the colour of its own meaning", () => {
    const offenders = [];
    for (const [file, text] of css) {
      for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const meanings = new Set([...selector.matchAll(STATUS_BLOCKS)].map((m) => MEANING[m[2]]).filter(Boolean));
        if (meanings.size !== 1) continue;
        const [meaning] = meanings;
        for (const [, used] of body.matchAll(/--luz-color-(success|danger|warning|info|teal|purple)\b/g)) {
          if (used !== meaning) offenders.push(`${file}: ${selector.trim()} (${meaning}) uses --luz-color-${used}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("§3: no inline scripts in the apps", () => {
  it("every <script> in an app page loads a file", () => {
    const offenders = filesIn(["apps"], [".html"])
      .filter((p) => /<script\b(?![^>]*\bsrc=)[^>]*>/i.test(readFileSync(p, "utf-8").replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>/gi, "")))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});

describe("Pages site: Content-Security-Policy", () => {
  // Every HTML file of the published site, wherever the generator put it
  const pages = filesIn(["docs"], [".html"]).map(rel).sort();
  it("every published page has a CSP that only runs the site's own scripts, and the visit count where the page asks about it (L-04)", () => {
    expect(pages).toContain("docs/docs/index.html");
    for (const page of pages) {
      // The home's pages are written without the quotes a value does not need: read them with the quotes back
      const html = quoted(read(page), page);
      const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
      expect(csp, `${page} has no CSP meta`).toBeTruthy();
      const scriptSrc = csp.split(";").map((d) => d.trim()).find((d) => d.startsWith("script-src"));
      const asks = /<template data-site-consent\b/.test(html);
      expect(scriptSrc, page).toBe(asks ? "script-src 'self' https://static.cloudflareinsights.com/beacon.min.js" : "script-src 'self'");
      expect(html.indexOf("Content-Security-Policy"), `${page}: the CSP must come before any script`).toBeLessThan(html.search(/<script\b/i) === -1 ? Infinity : html.search(/<script\b/i));
    }
  });
});

describe("Pages site: the not-found page (docs-redesign SEC-MISC-3/4/5)", () => {
  // Served by GitHub Pages at any missing URL: nothing in it may be relative to the page
  const html = read("docs/404.html");
  const base = /export const PAGES_BASE = "([^"]*)";/.exec(read("vite.config.js"))[1];

  it("accepts only \"/\" or one folder as the site's path, never another host or a dot segment", () => {
    expect(base).toMatch(BASE_PATH);
    for (const ok of ["/", "/luz/", "/my.site_1/"]) expect(ok, ok).toMatch(BASE_PATH);
    for (const bad of ["", "luz/", "//evil.example/", "https://evil.example/", "/../", "/./", "/.git/", "/a/b/", "/luz", "/c ai/"]) {
      expect(bad, bad).not.toMatch(BASE_PATH);
    }
  });

  it("starts every URL at the site's path (root-relative, never another host), with the CSP first", () => {
    expect(base).toMatch(BASE_PATH);
    const charset = html.indexOf("<meta charset");
    const csp = html.indexOf("Content-Security-Policy");
    expect(charset).toBeGreaterThan(-1);
    expect(csp).toBeGreaterThan(charset);
    expect(html.search(/(href|src)="/)).toBeGreaterThan(csp);
    // No <base>: it would send the skip link's #main-content to the home page
    expect(html).not.toMatch(/<base\b/);
    const urls = [...html.matchAll(/(?:href|src|action|poster)="([^"]*)"/g)].map((m) => m[1]);
    // The owner's one deliberate link out of the 404 page (its rel and target are checked in docs-site.test.js)
    const NOT_FOUND_VIDEO = "https://youtu.be/D4eJx-0g3Do";
    for (const url of urls) expect(url.startsWith(base) || url.startsWith("#") || url.startsWith("https://github.com/") || url === NOT_FOUND_VIDEO, url).toBe(true);
    // Nothing else that loads or sends to a URL, and no path that climbs out of the base
    expect(html).not.toMatch(/\s(srcset|imagesrcset|data|formaction|ping)="|url\(|@import/i);
    expect(html).not.toMatch(/["'(\s]\.\.?\//);
  });

  it("runs one script, the language picker: a module from the site's own assets, with no inline code", () => {
    const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toMatch(/^<script type="module"(?: crossorigin)? src="[^"]+\.js"><\/script>$/);
    expect(scripts[0].match(/src="([^"]+)"/)[1].startsWith(base)).toBe(true);
  });
});

describe("No symlinks in the repository (docs-redesign SEC-PLG-2)", () => {
  it("git tracks no symlink (mode 120000): a link could publish a file from outside the repo", () => {
    const entries = execFileSync("git", ["ls-files", "-s"], { cwd: root, encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 });
    const links = entries.split("\n").filter((line) => line.startsWith("120000 ")).map((line) => line.split("\t")[1]);
    expect(links).toEqual([]);
  });
});

describe("Pages site: no local details in the output (docs-redesign SEC-PLG-10)", () => {
  it("no published file holds the repository path or the home folder", () => {
    const local = [root, homedir()];
    const offenders = filesIn(["docs"], [".html", ".js", ".css", ".json", ".svg"])
      .filter((p) => local.some((path) => readFileSync(p, "utf-8").includes(path)))
      .map(rel);
    expect(offenders).toEqual([]);
  });
});
