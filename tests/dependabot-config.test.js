/**
 * .github/dependabot.yml: a group's `dependency-type` is `development` or `production`. `dev` is not a value
 * (Dependabot: "did not match one of: production, development"), and an invalid file stops the updates of
 * the whole repository. Text parsing, no YAML dependency (as open-source.test.js).
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root_ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const text = readFileSync(join(root_, ".github/dependabot.yml"), "utf-8");
const noComments = text.split("\n").filter((l) => !/^\s*#/.test(l));

describe("dependabot.yml", () => {
  it("uses only values of dependency-type that Dependabot accepts", () => {
    const values = noComments.flatMap((l) => {
      const m = l.match(/^\s*dependency-type:\s*"?([^"\s#]+)"?\s*(?:#.*)?$/);
      return m ? [m[1]] : [];
    });
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) expect(["production", "development"], value).toContain(value);
  });

  it("groups the development and the production dependencies", () => {
    const joined = noComments.join("\n");
    expect(joined).toMatch(/dependency-type:\s*"development"/);
    expect(joined).toMatch(/dependency-type:\s*"production"/);
  });

  // The types follow the Node the project runs on (22, the node-version of every workflow), not the newest
  // Node: a major of @types/node is a change of runtime, made by hand with the workflows
  it("holds @types/node at the major of the Node the workflows run", () => {
    const root = text.split(/\n {2}- package-ecosystem:/).find((e) => /directory:\s*"\/"/.test(e) && /"npm"/.test(e)) ?? "";
    expect(root).toMatch(/- dependency-name: "@types\/node"\n\s+update-types: \["version-update:semver-major"\]/);
    const major = /\^?(\d+)\./.exec(JSON.parse(readFileSync(join(root_, "package.json"), "utf-8")).devDependencies["@types/node"])?.[1];
    const ci = readFileSync(join(root_, ".github/workflows/ci.yml"), "utf-8");
    expect(ci).toMatch(new RegExp(`node-version: ${major}\\b`));
  });

  // @eslint/js is the rules of ESLint and moves with it: its 10 adds rules to "recommended" and asks for ESLint 10,
  // which the eslint major ignore holds back (#295 broke the lint of 22 files)
  it("holds @eslint/js at the major of eslint", () => {
    const root = text.split(/\n {2}- package-ecosystem:/).find((e) => /directory:\s*"\/"/.test(e) && /"npm"/.test(e)) ?? "";
    expect(root).toMatch(/- dependency-name: "eslint"\n\s+update-types: \["version-update:semver-major"\]/);
    expect(root).toMatch(/- dependency-name: "@eslint\/js"\n\s+update-types: \["version-update:semver-major"\]/);
    const pkg = JSON.parse(readFileSync(join(root_, "package.json"), "utf-8")).devDependencies;
    const major = (v) => /(\d+)\./.exec(v)?.[1];
    expect(major(pkg["@eslint/js"]), "@eslint/js and eslint share a major").toBe(major(pkg.eslint));
  });
});

