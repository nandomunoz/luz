/**
 * #248 (repo analysis 2026-12-07): the boot scripts run when they load (a classic script of the <head> that writes
 * data-mode or data-moment before the first paint), so a package that publishes one lists it, and its .min.js, in
 * "sideEffects": a bundler that reads the field would otherwise drop an import of it and the colour mode would be lost
 * without a message. (sidebar.js is not one: it only exports initSidebar.)
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("sideEffects lists every boot script", () => {
  for (const name of ["core", "catalog"]) {
    const pkg = JSON.parse(readFileSync(join(root, `packages/${name}/package.json`), "utf-8"));
    const boots = readdirSync(join(root, `packages/${name}/src`)).filter((f) => /-boot\.js$|^theme-boot\.js$/.test(f));
    it(`${name}: has a boot script to check`, () => {
      expect(name === "core" ? boots : boots.filter((f) => f === "theme-time-boot.js"), `boot scripts of ${name}`).not.toEqual([]);
    });
    for (const file of boots) {
      for (const dist of [`./dist/${file}`, `./dist/${file.replace(/\.js$/, ".min.js")}`]) {
        it(`${name}: ${dist}`, () => {
          expect(pkg.sideEffects).toContain(dist);
        });
      }
    }
  }
});
