import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// The color mode before the first paint, inline in the <head>
const boot = readFileSync(fileURLToPath(import.meta.resolve("@luz-ds/core/theme-boot.min.js")), "utf8");

export default defineConfig({
  plugins: [
    // The elements of LUZ, and <search>, which Vue does not know yet
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith("luz-") || tag === "search" } } }),
    { name: "theme-boot", transformIndexHtml: () => [{ tag: "script", children: boot, injectTo: "head" }] },
  ],
});
