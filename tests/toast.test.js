/**
 * @luz-ds/core/toast: a module of its own. The package exports it, it is copied to dist/ with its minified copy and its types, and
 * luz.js does not carry it: a page that shows no toast does not load it. What it does is in tests/toast.spec.js.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const core = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "packages/core");
const read = (file) => readFileSync(join(core, file), "utf-8");

describe("@luz-ds/core/toast", () => {
  it("is exported and shipped: the module, its minified copy and its types", () => {
    expect(JSON.parse(read("package.json")).exports["./toast"]).toBe("./dist/toast.js");
    const shipped = read("pack-files.txt").split("\n");
    for (const file of ["dist/toast.js", "dist/toast.min.js", "dist/toast.d.ts"]) expect(shipped).toContain(file);
  });

  it("is not in luz.js, and luz.js does not ask for it", () => {
    expect(read("src/luz.js")).not.toMatch(/toast/i);
  });

  it.skipIf(!existsSync(join(core, "dist")))("the minified copy imports the minified strings, and importing it with no page does nothing", async () => {
    expect(read("dist/toast.min.js")).toMatch(/from"\.\/i18n\.min\.js"/);
    const module = await import("../packages/core/dist/toast.js");
    expect(Object.keys(module).sort()).toEqual(["closeToast", "showToast"]);
  });

  it("takes the name of its button from the dictionary, in English and in Spanish", () => {
    expect(read("src/i18n.js")).toMatch(/^ {4}dismiss: "Dismiss notification",$/m);
    expect(JSON.parse(read("src/i18n/es.json")).dismiss).toBe("Cerrar el aviso");
  });
});
