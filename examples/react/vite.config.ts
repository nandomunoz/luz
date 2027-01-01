import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The color mode before the first paint, inline in the <head>
const boot = readFileSync(fileURLToPath(import.meta.resolve("@luz-ds/core/theme-boot.min.js")), "utf8");

export default defineConfig({
  plugins: [
    react(),
    { name: "theme-boot", transformIndexHtml: () => [{ tag: "script", children: boot, injectTo: "head" }] },
  ],
});
