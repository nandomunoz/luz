/**
 * The boot script of the color mode (dist/theme-boot.min.js): a classic script
 * for the <head> that writes data-mode (and data-theme, unless the page names a
 * brand) from the stored choice or the system, before the first paint. Run here
 * against a stand-in <html>, with no browser: what it reads, what it writes, and
 * what it must not touch. The same script in a real page, before any module and
 * before the first paint, is tests/theme-mode-boot.spec.js.
 *
 * Needs `pnpm build` first (dist/ is generated).
 */
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const repo = fileURLToPath(new URL("../", import.meta.url));
const FILES = ["packages/core/dist/theme-boot.min.js", "packages/core/dist/theme-boot.js"];

/**
 * Run the script on a page with these facts.
 * @param {string} file
 * @param {{ stored?: string | null, key?: string, tag?: Record<string, string>, dark?: boolean, more?: boolean, theme?: string, mode?: string, storageThrows?: boolean, noMatchMedia?: boolean }} facts
 */
function boot(file, { stored = null, key = "luz-theme", tag, dark = false, more = false, theme, mode, storageThrows = false, noMatchMedia = false } = {}) {
  const attributes = new Map();
  if (theme !== undefined) attributes.set("data-theme", theme);
  if (mode !== undefined) attributes.set("data-mode", mode);
  const writes = [];
  const root = {
    setAttribute: (k, v) => (writes.push(k), attributes.set(k, String(v))),
    getAttribute: (k) => (attributes.has(k) ? attributes.get(k) : null),
    hasAttribute: (k) => attributes.has(k),
    dataset: new Proxy({}, { set: (_, k, v) => (writes.push(`data-${String(k)}`), attributes.set(`data-${String(k)}`, String(v)), true), get: (_, k) => attributes.get(`data-${String(k)}`) }),
  };
  const storageWrites = [];
  const window = {
    localStorage: {
      getItem: (k) => {
        if (storageThrows) throw new Error("SecurityError");
        return k === key ? stored : null;
      },
      setItem: (...a) => storageWrites.push(["set", ...a]),
      removeItem: (...a) => storageWrites.push(["remove", ...a]),
    },
    matchMedia: noMatchMedia ? undefined : (q) => ({ matches: q.includes("prefers-contrast") ? more : q.includes("prefers-color-scheme: dark") ? dark : false }),
  };
  window.window = window;
  const context = vm.createContext({ ...window, window, document: { documentElement: root, currentScript: tag ? { getAttribute: (k) => tag[k] ?? null } : null }, localStorage: window.localStorage });
  vm.runInContext(readFileSync(`${repo}${file}`, "utf-8"), context);
  return { mode: attributes.get("data-mode"), theme: attributes.get("data-theme"), storageWrites, writes };
}

describe.each(FILES)("%s", (file) => {
  it("is a classic script: no import, no export", () => {
    const code = readFileSync(`${repo}${file}`, "utf-8");
    expect(code).not.toMatch(/(?:^|[;}\s])import\b(?!\s*\.)/);
    expect(code).not.toMatch(/(?:^|[;}\s])export\b/);
  });

  it.each(["light", "dark", "high-contrast"])("applies the stored mode %s, whatever the system says", (stored) => {
    const out = boot(file, { stored, dark: stored !== "dark", more: stored !== "high-contrast" });
    expect(out.mode).toBe(stored);
    expect(out.theme).toBe(stored);
  });

  it("with nothing stored follows the system: contrast first, then the color scheme, else light", () => {
    expect(boot(file, { more: true, dark: true }).mode).toBe("high-contrast");
    expect(boot(file, { dark: true }).mode).toBe("dark");
    expect(boot(file, {}).mode).toBe("light");
  });

  it.each(["purple", "Dark", "auto", "", "1", "__proto__", "<script>"])("ignores a stored value that is not a mode (%j) and follows the system", (stored) => {
    expect(boot(file, { stored, dark: true }).mode).toBe("dark");
    expect(boot(file, { stored }).mode).toBe("light");
  });

  it("keeps a brand: data-mode is written, data-theme is not", () => {
    const out = boot(file, { theme: "my-brand", stored: "dark" });
    expect(out.mode).toBe("dark");
    expect(out.theme).toBe("my-brand");
  });

  it("writes data-theme over a base mode already there, and over none", () => {
    expect(boot(file, { theme: "light", stored: "dark" }).theme).toBe("dark");
    expect(boot(file, { theme: "high-contrast", dark: true }).theme).toBe("dark");
  });

  it("reads the storage and never writes it", () => {
    expect(boot(file, { stored: "dark" }).storageWrites).toEqual([]);
    expect(boot(file, { stored: "purple" }).storageWrites).toEqual([]);
  });

  it("writes only data-mode and data-theme", () => {
    expect(new Set(boot(file, { stored: "dark" }).writes)).toEqual(new Set(["data-mode", "data-theme"]));
    expect(new Set(boot(file, { theme: "my-brand" }).writes)).toEqual(new Set(["data-mode"]));
  });

  it("survives a storage that throws (a sandboxed frame) and a browser with no matchMedia", () => {
    expect(boot(file, { storageThrows: true, dark: true }).mode).toBe("dark");
    expect(boot(file, { noMatchMedia: true }).mode).toBe("light");
  });

  it.each(["light", "dark", "high-contrast"])("data-default-mode=%j is the mode while nothing is stored, whatever the color scheme", (start) => {
    const tag = { "data-default-mode": start };
    expect(boot(file, { tag, dark: start !== "dark" })).toMatchObject({ mode: start, theme: start, storageWrites: [] });
    expect(boot(file, { tag, stored: "purple", dark: start !== "dark" }).mode, "a stored value that is no mode").toBe(start);
    expect(boot(file, { tag, storageThrows: true }).mode, "no storage").toBe(start);
  });

  it("data-default-mode gives way to a stored mode, to a stored Auto and to a system that asks for more contrast", () => {
    const tag = { "data-default-mode": "dark" };
    expect(boot(file, { tag, stored: "light" }).mode).toBe("light");
    expect(boot(file, { tag, stored: "auto" }).mode).toBe("light");
    expect(boot(file, { tag, more: true }).mode).toBe("high-contrast");
  });

  it.each(["purple", "auto", "", "__proto__"])("ignores data-default-mode=%j and follows the system", (start) => {
    expect(boot(file, { tag: { "data-default-mode": start }, dark: true }).mode).toBe("dark");
  });

  it("data-storage-key names the key it reads; empty, it is luz-theme", () => {
    expect(boot(file, { tag: { "data-storage-key": "my-mode" }, key: "my-mode", stored: "dark" }).mode).toBe("dark");
    expect(boot(file, { tag: { "data-storage-key": "my-mode" }, stored: "dark" }).mode).toBe("light");
    expect(boot(file, { tag: { "data-storage-key": "" }, stored: "dark" }).mode).toBe("dark");
  });
});

describe("the code the docs give to inline it", () => {
  const docs = readFileSync(`${repo}apps/docs/pages/components/theme-mode.html`, "utf-8");
  const code = /<code id="code-theme-inline">([\s\S]*?)<\/code>/.exec(docs)?.[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

  it("runs in a project that has @luz-ds/core, and its hash is the one of what it puts in the tag", () => {
    expect(code, "the code block").toBeTruthy();
    // packages/catalog resolves @luz-ds/core as a consumer does, through its exports
    const run = spawnSync(process.execPath, ["--input-type=module", "-e", `${code}\nconsole.log(JSON.stringify({ tag, source }));`], { cwd: `${repo}packages/catalog`, encoding: "utf-8" });
    expect(run.status, run.stderr).toBe(0);
    const { tag, source } = JSON.parse(run.stdout);
    const inside = /^<script>([\s\S]*)<\/script>$/.exec(tag)[1];
    expect(inside).toBe(readFileSync(`${repo}packages/core/dist/theme-boot.min.js`, "utf-8").trim());
    expect(source).toBe(`'sha256-${createHash("sha256").update(inside).digest("base64")}'`);
  });
});

describe("the boot scripts can be pasted into a script tag as they are", () => {
  it.each(["packages/core/src/theme-boot.js", ...FILES, "packages/catalog/src/theme-time-boot.js", "packages/catalog/dist/theme-time-boot.js", "packages/catalog/dist/theme-time-boot.min.js"])("%s has no text that opens or closes one", (file) => {
    // An opening tag after an HTML comment start also swallows the closing one
    expect(readFileSync(`${repo}${file}`, "utf-8")).not.toMatch(/<\/?script|<!--/i);
  });
});
