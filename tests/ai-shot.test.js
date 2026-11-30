/**
 * `luz-ai shot` (owner, 2026-11-30): the skill looks at the page before it says it is done. The script starts the browser of
 * the machine, headless, takes the first screen at 390, 820 and 1440 px and measures each, and writes only into a new folder
 * of its own. It is the one program the script runs, and only from this command. A fake browser stands in for Chrome here: it
 * writes the picture it is asked for and prints the measures, so the test needs no browser and no network.
 */
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(root, "packages/ai/skills/luz/scripts/luz.mjs");
const tmp = [];
afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));
const dir = () => {
  const d = mkdtempSync(join(tmpdir(), "luz-shot-test-"));
  tmp.push(d);
  return d;
};
const run = (args, cwd, env = {}) => {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf-8", cwd, env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

/** A site with one page, and a fake browser that logs its arguments, writes the picture and prints the measures. */
function setup() {
  const d = dir();
  mkdirSync(join(d, "site"));
  writeFileSync(join(d, "site/index.html"), "<!doctype html><html lang=\"en\"><title>T</title><h1>T</h1></html>");
  const log = join(d, "args.log");
  const browser = join(d, "fake-chrome");
  writeFileSync(
    browser,
    `#!${process.execPath}
const fs = require("fs");
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify(args) + "\\n");
const shot = args.find((a) => a.startsWith("--screenshot="));
if (shot) fs.writeFileSync(shot.slice(13), "png");
if (args.includes("--dump-dom")) process.stdout.write('<html><body><pre id="m">{&quot;overflowX&quot;:0,&quot;screens&quot;:1.5,&quot;primary&quot;:1,&quot;primaryTop&quot;:300,&quot;primaryInFirstScreen&quot;:true,&quot;placeholders&quot;:0}</pre></body></html>');
`,
  );
  chmodSync(browser, 0o755);
  return { d, browser, log, args: () => readFileSync(log, "utf-8").trim().split("\n").map((l) => JSON.parse(l)) };
}

describe("shot", () => {
  it("takes three pictures, at 390, 820 and 1440 px, into a new folder, and reads the measures", () => {
    const { d, browser } = setup();
    const r = run(["shot", "--target", "site", "--json"], d, { LUZ_BROWSER: browser });
    expect(r.code, r.err).toBe(0);
    const report = JSON.parse(r.out);
    expect(report.ok).toBe(true);
    expect(report.shots.map((s) => [s.width, s.height])).toEqual([[390, 844], [820, 1180], [1440, 900]]);
    for (const s of report.shots) {
      expect(existsSync(s.file)).toBe(true);
      expect(s.file.startsWith(report.out)).toBe(true);
      expect(s.measures).toEqual({ overflowX: 0, screens: 1.5, primary: 1, primaryTop: 300, primaryInFirstScreen: true, placeholders: 0 });
    }
    expect(report.out.startsWith(tmpdir())).toBe(true);
    tmp.push(report.out);
  });

  it("changes nothing in the site, and writes only its own folder", () => {
    const { d, browser } = setup();
    const before = readdirSync(d).sort();
    const r = run(["shot", "--target", "site", "--out", "pictures", "--json"], d, { LUZ_BROWSER: browser });
    expect(r.code, r.err).toBe(0);
    expect(readdirSync(join(d, "site"))).toEqual(["index.html"]);
    expect(readdirSync(d).filter((f) => f !== "args.log").sort()).toEqual([...before.filter((f) => f !== "args.log"), "pictures"].sort());
    expect(readdirSync(join(d, "pictures")).filter((f) => f.endsWith(".png")).sort()).toEqual(["1440.png", "390.png", "820.png"]);
  });

  it("starts the browser headless, with a profile of its own and the page as a file URL, and never without its sandbox", () => {
    const { d, browser, args } = setup();
    run(["shot", "--target", "site"], d, { LUZ_BROWSER: browser });
    const calls = args();
    expect(calls).toHaveLength(6);
    for (const a of calls) {
      expect(a).toContain("--headless");
      expect(a.some((x) => x.startsWith("--user-data-dir="))).toBe(true);
      expect(a).not.toContain("--no-sandbox");
    }
    expect(calls.filter((a) => a.some((x) => x.startsWith("--screenshot="))).map((a) => a.find((x) => x.startsWith("--window-size=")))).toEqual(["--window-size=390,844", "--window-size=820,1180", "--window-size=1440,900"]);
    expect(calls[0].at(-1)).toBe(`file://${join(d, "site/index.html")}`);
  });

  it("prints a line for each width that says what it measured, and what to do next", () => {
    const { d, browser } = setup();
    const r = run(["shot", "--target", "site"], d, { LUZ_BROWSER: browser });
    expect(r.out).toMatch(/^shot: 3 of 3 pictures of /);
    expect(r.out).toMatch(/390 px: .*390\.png\n {4}sideways 0 px, 1\.5 screens, first primary at 300 px \(first screen\), 1 primary, 0 … left/);
    expect(r.out).toMatch(/next: Open each picture .*references\/done\.md/);
  });

  it("with no browser says so, writes nothing and exits 0, so the skill reads the HTML instead", () => {
    const { d } = setup();
    const r = run(["shot", "--target", "site"], d, { LUZ_BROWSER: join(d, "none") });
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/no browser found/);
    expect(r.out).toMatch(/LUZ_BROWSER/);
    expect(readdirSync(d).sort()).toEqual(["args.log", "fake-chrome", "site"].filter((f) => existsSync(join(d, f))).sort());
  });

  it("refuses a missing target or page, a page outside the target and an --out that exists", () => {
    const { d, browser } = setup();
    const env = { LUZ_BROWSER: browser };
    expect(run(["shot"], d, env).err).toMatch(/--target is missing/);
    expect(run(["shot", "--target", "site", "--page", "nope.html"], d, env).code).toBe(2);
    expect(run(["shot", "--target", "site", "--page", "../args.log"], d, env).err).toMatch(/inside --target/);
    expect(run(["shot", "--target", "site", "--out", "site"], d, env).err).toMatch(/exists/);
    expect(run(["shot", "--target", "site", "extra"], d, env).code).toBe(2);
  });

  it("has its help, with an example, and is in the table of commands", () => {
    expect(run(["shot", "--help"]).out).toMatch(/luz-ai shot --target \.\/acme/);
    expect(run(["--help"]).out).toMatch(/^ {2}shot\b/m);
  });
});

describe("the skill runs it", () => {
  const md = readFileSync(join(root, "packages/ai/skills/luz/SKILL.md"), "utf-8");
  const done = readFileSync(join(root, "packages/ai/skills/luz/references/done.md"), "utf-8");

  it("in step 7 and in Magic, after the check passes, and done.md says how to read what it gives", () => {
    expect(md).toMatch(/7\. \*\*Check\*\*[^\n]*run `shot` on the page/);
    expect(md).toMatch(/When the check passes, run `shot --target …` once/);
    expect(md).toMatch(/^- `shot --target … \[--page …\]`:/m);
    expect(done).toMatch(/Run `shot --target <folder>`/);
    expect(done).toMatch(/If `shot` found no browser or wrote no picture/);
  });
});
