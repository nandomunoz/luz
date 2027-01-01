/**
 * A theme made from the small template (packages/core/src/themes/_template-small.css)
 * in a browser: one block writes both sides of a colour with light-dark(), so
 * what it paints in each mode, from data-mode and from the radios with no
 * script, is what this file pins. tests/theme-template-small.test.js has the
 * tokens it names and their contrast.
 */
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGE = "/tests/fixtures/theme-small.html";
const MODES = {
  light: { page: [251, 248, 242], link: [35, 101, 166], scheme: "light" },
  dark: { page: [28, 23, 18], link: [111, 177, 236], scheme: "dark" },
  "high-contrast": { page: [255, 255, 255], link: null, scheme: "normal" },
};

/** What a token paints, as [r, g, b]. */
const painted = (page, name) =>
  page.evaluate((token) => {
    const probe = document.createElement("i");
    probe.style.backgroundColor = `var(${token})`;
    document.body.append(probe);
    const canvas = document.createElement("canvas").getContext("2d");
    canvas.fillStyle = getComputedStyle(probe).backgroundColor;
    probe.remove();
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, name);

async function expectMode(page, mode) {
  const { page: surface, link, scheme } = MODES[mode];
  expect(await painted(page, "--luz-surface-page"), `${mode}: the page`).toEqual(surface);
  if (link) expect(await painted(page, "--luz-brand-primary"), `${mode}: the link`).toEqual(link);
  // A token the theme derives is a colour, not an invalid value (transparent black)
  expect(await painted(page, "--luz-input-border"), `${mode}: the field border`).not.toEqual(mode === "high-contrast" ? surface : [0, 0, 0]);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(scheme);
}

test.beforeEach(async ({ page }) => page.goto(PAGE));

for (const mode of Object.keys(MODES)) {
  test(`data-mode="${mode}" picks the side of every colour, and high contrast is LUZ's own`, async ({ page, javaScriptEnabled }) => {
    await page.evaluate((m) => (document.documentElement.dataset.mode = m), mode);
    await expectMode(page, mode);
    if (javaScriptEnabled === false) return; // axe needs scripts
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });

  test(`the ${mode} radio of <luz-theme-mode> does the same with no script`, async ({ page }) => {
    await page.locator(`.luz-theme-mode__option:has(input[value="${mode}"])`).click();
    await expectMode(page, mode);
  });
}

test("with no mode the theme is light, whatever the system says", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await expectMode(page, "light");
});

test("one mode is retouched with a short selector", async ({ page }) => {
  // Not addStyleTag(): it waits for a load event that never comes with scripts off
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = '[data-theme="my-brand"][data-mode="dark"] { --luz-brand-primary: #ffd166; }';
    document.head.append(style);
  });
  expect(await painted(page, "--luz-brand-primary")).toEqual(MODES.light.link);
  await page.evaluate(() => (document.documentElement.dataset.mode = "dark"));
  expect(await painted(page, "--luz-brand-primary")).toEqual([255, 209, 102]);
  // What follows from it follows
  expect(await painted(page, "--luz-focus-ring")).toEqual([255, 209, 102]);
});

test("paper is white in the dark mode", async ({ page }) => {
  await page.evaluate(() => (document.documentElement.dataset.mode = "dark"));
  await page.emulateMedia({ media: "print" });
  expect(await painted(page, "--luz-surface-page")).toEqual([255, 255, 255]);
});
