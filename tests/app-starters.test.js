/**
 * The starters of examples/ (Astro, Vue, React) and the job that builds and opens them with the packages of the commit
 * (scripts/check-examples.js, .github/workflows/examples.yml). Frameworks are dependencies of the examples alone: each
 * has its own lockfile, outside the workspace, and nothing of them ships or reaches the site.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALLOWED } from "../scripts/check-license.js";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(join(repo, path), "utf-8");
const STARTERS = ["astro", "react", "vue"];

describe("examples/", () => {
  it("holds the three starters and a README", () => {
    expect(readdirSync(join(repo, "examples")).sort()).toEqual(["README.md", ...STARTERS]);
  });

  it.each(STARTERS)("%s: a private MIT project with the scripts the job runs, and the LUZ packages by a normal range", (name) => {
    const pkg = JSON.parse(read(`examples/${name}/package.json`));
    expect(pkg).toMatchObject({ private: true, license: "MIT" });
    expect(Object.keys(pkg.scripts)).toEqual(expect.arrayContaining(["dev", "check", "build"]));
    for (const dep of ["tokens", "core"]) expect(pkg.dependencies[`@luz-ds/${dep}`]).toMatch(/^\^\d+\.\d+\.\d+$/);
  });

  it.each(STARTERS)("%s: the lockfile holds only the npm registry, with a hash each, and an accepted licence for each direct dependency", (name) => {
    const lock = JSON.parse(read(`examples/${name}/package-lock.json`));
    const { "": root, ...packages } = lock.packages;
    for (const [path, entry] of Object.entries(packages)) {
      if (entry.inBundle) continue;
      expect(entry.resolved, path).toMatch(/^https:\/\/registry\.npmjs\.org\//);
      expect(entry.integrity, path).toMatch(/^sha512-/);
    }
    for (const dep of Object.keys({ ...root.dependencies, ...root.devDependencies })) expect(ALLOWED, dep).toContain(packages[`node_modules/${dep}`].license);
  });

  it("is outside the workspace, so no framework is in the root lockfile", () => {
    expect(read("pnpm-workspace.yaml")).not.toMatch(/examples/);
    expect(read("pnpm-lock.yaml")).not.toMatch(/^ {2}examples/m);
  });

  it("writes the CSS of the project outside any layer", () => {
    for (const file of ["astro/src/styles/site.css", "vue/src/app.css", "react/src/app.css"]) expect(read(`examples/${file}`), file).not.toMatch(/@layer/);
  });

  it("is watched by Dependabot, in one group each week", () => {
    const entry = read(".github/dependabot.yml").split(/\n {2}- package-ecosystem:/).find((text) => text.includes("/examples/")) ?? "";
    for (const name of STARTERS) expect(entry).toContain(`"/examples/${name}"`);
    expect(entry).toMatch(/cooldown:\n\s+default-days: 7/);
  });
});

describe(".github/workflows/examples.yml", () => {
  const file = ".github/workflows/examples.yml";
  const text = () => (existsSync(join(repo, file)) ? read(file) : "");

  it("runs each week, by hand, and on a pull request that changes the packages, the examples or the script", () => {
    expect(text()).toMatch(/schedule:/);
    expect(text()).toMatch(/workflow_dispatch:/);
    expect(text()).toMatch(/pull_request:\n\s+branches: \[main\]\n\s+paths:/);
    for (const path of ["packages/**", "examples/**", "scripts/check-examples.js", file]) expect(text()).toContain(`- "${path}"`);
    expect(text()).not.toMatch(/pull_request_target/);
  });

  it("has a read-only token, no secret, every action by its hash, and ends within 25 minutes", () => {
    expect(text()).toMatch(/^permissions:\s*\n\s+contents:\s*read\s*$/m);
    expect(text()).not.toMatch(/secrets\./);
    for (const [, ref] of text().matchAll(/uses: \S+@(\S+)/g)) expect(ref).toMatch(/^[0-9a-f]{40}$/);
    expect(Number(/timeout-minutes: (\d+)/.exec(text())?.[1])).toBeLessThanOrEqual(25);
  });

  it("builds the packages and runs the script, which installs with no dependency script", () => {
    expect(text()).toMatch(/run: pnpm build/);
    expect(text()).toMatch(/run: pnpm check:examples/);
    expect(JSON.parse(read("package.json")).scripts["check:examples"]).toBe("node scripts/check-examples.js");
    const script = read("scripts/check-examples.js");
    for (const [line] of script.matchAll(/npm\(dir, "(?:ci|install)"[^\n]*/g)) expect(line).toContain('"--ignore-scripts"');
  });
});
