/**
 * LUZ documentation site — page glue, loaded by every page.
 * Wires the core behaviors the examples demonstrate, one module at a time,
 * the few HTML element demos that need a line of script (canvas,
 * template, custom element), "On this page", "Copy page as Markdown" and
 * "Copy link to this page" in the rail, the Code / Design tab the
 * reader chose last (view.js), and the site search and the cookie consent
 * example (@luz-ds/catalog).
 *
 * luz.js is deliberately not loaded: its auto-init applies the stored or
 * default custom theme to <html>, and this page shows the base color modes
 * (light, dark or high contrast), stored under the site's own key.
 * Everything here is an enhancement: the page reads and works without it.
 */

import { initCopyButtons } from "/packages/core/dist/clipboard.js";
import { highlightBlock } from "/packages/core/dist/highlight.js";
import { loadLocales, registerLocale, t } from "/packages/core/dist/i18n.js";
import { initTabs } from "/packages/core/dist/tabs.js";
import { initModals } from "/packages/core/dist/modal.js";
import { initPlayers } from "/packages/core/dist/player.js";
import { initSidebar } from "/packages/catalog/dist/sidebar.js";
// Defines <luz-search> at once, not on idle as catalog.js would: the header's
// search button is on every page, and wires itself when it connects
import "/packages/catalog/dist/search.js";
// Defines <luz-cookie-consent>: the site's question about visits (analytics.js), and the live example of the
// Cookie consent page (its answer is stored under its own key, luz-consent-demo)
import "/packages/catalog/dist/cookie-consent.js";
import { initSiteChrome } from "/apps/site/header.js";
// The visit count: on the published site only, once the visitor agrees
import { initAnalytics } from "/apps/site/analytics.js";
import { initDocsView } from "./view.js";
import { initPrintPreview } from "./print-preview.js";

// Defines <luz-embed>, for the live example of the Embed page, only where there is one
if (document.querySelector("luz-embed")) import("/packages/catalog/dist/embed.js");
// Defines <luz-chart>, for the live examples of the Chart page, only where there is one
if (document.querySelector("luz-chart")) import("/packages/catalog/dist/chart.js");

/* ---- Small enhancements ----------------------------------------------- */

function initFolds() {
  // The long reference lists are native <details>, open in the markup so they
  // read without JS. On a narrow screen they start closed, to keep the page a
  // reasonable length; opening one is the browser's own behavior.
  if (!window.matchMedia("(max-width: 768px)").matches) return;
  const id = window.location.hash.slice(1);
  const target = id ? document.getElementById(id) : null;
  document.querySelectorAll("details[data-fold-narrow]").forEach((details) => {
    // eslint-disable-next-line no-restricted-syntax -- RL-3: sets the initial state only; opening and closing stay native
    if (!details.contains(target)) details.open = false;
  });
  // Folding moves everything below it: go back to the requested section
  if (target) target.scrollIntoView();
}

function initOnThisPage() {
  // "On this page" is an open <details> in the rail (aside.luz-page-rail), so
  // it reads without JS. Below 80rem the rail is above the content: fold the
  // list when the page loads, so the content starts one line lower, not a
  // screen lower (the summary opens it). From 80rem the rail is a column
  // beside the content: leave it open and mark the section in view there
  // (aria-current="true", core's scroll spy). Only the page's own list,
  // never the live demo of the rail pattern, which sits inside an example in
  // main.
  const nav = document.querySelector("aside.luz-page-rail > .luz-page-rail__inner > .luz-page-rail__onpage");
  if (!nav) return;
  if (!window.matchMedia("(min-width: 80rem)").matches) {
    const fold = nav.querySelector(":scope > details.luz-page-rail__fold");
    // eslint-disable-next-line no-restricted-syntax -- RL-3: the initial state only, once on load; the summary opens and closes it natively from then on
    if (fold) fold.open = false;
    return;
  }
  initSidebar(nav);
}

/* ---- The strings core's scripts write ------------------------------------ */

/**
 * Fetch the strings core ships for the languages of the page (Spanish), and
 * register the ones the docs own (Arabic: core has no Arabic yet, docs-i18n
 * decision D10). The Arabic file is a lazy chunk, fetched only on a page in
 * Arabic. When a file cannot be loaded the scripts write English: the page
 * still works. Delete the Arabic file and its branch when core ships `ar`.
 * Resolves when the strings are there.
 */
async function loadStrings() {
  const jobs = [loadLocales()];
  if (document.documentElement.lang.toLowerCase().split("-")[0] === "ar") {
    jobs.push(
      import("./locale-scripts/ar.json").then((module) => {
        // `$header` is a note to the translators, not a string
        const strings = { ...module.default };
        delete strings.$header;
        registerLocale("ar", strings);
      }),
    );
  }
  await Promise.allSettled(jobs);
}

/* ---- The rail's status -------------------------------------------------- */

// One region for both copies of the rail, created once, empty, before
// anything is said in it; what it says is cleared after 5 s
let railStatus = null;
let railClear;
function sayInRail(actions, message) {
  if (!railStatus) {
    railStatus = document.createElement("p");
    railStatus.className = "docs-rail-status";
    railStatus.setAttribute("role", "status");
    actions.append(railStatus);
  }
  if (message === undefined) return;
  railStatus.textContent = message;
  clearTimeout(railClear);
  railClear = setTimeout(() => {
    railStatus.textContent = "";
  }, 5000);
}

/* ---- Copy page as Markdown --------------------------------------------- */

// The rail's link carries what it says after a copy, in the page's language
// (data-docs-copied, data-docs-not-copied; written by the generator from the
// catalog keys rail.copied and rail.not-copied). These are the fallback for a
// link without them.
const COPIED = "Copied the page as Markdown.";
const NOT_COPIED = "Could not copy the page.";

function initCopyPage() {
  // A plain link to the page's index.md: without a script it opens the file.
  // With the clipboard API it becomes a button with the same text, which
  // copies the file's text and says so in the rail (WCAG 4.1.2: it no
  // longer navigates). The text is fetched when the pointer or the focus
  // reaches it, so the copy happens inside the click (Safari asks for that).
  // If the file cannot be read, the rail says so and the focus stays; if the
  // clipboard refuses the text, the browser opens the file instead.
  const link = document.querySelector("aside.luz-page-rail a[data-docs-copy-page]");
  if (!link || !navigator.clipboard) return;
  const href = link.href;
  const copied = link.dataset.docsCopied || COPIED;
  const notCopied = link.dataset.docsNotCopied || NOT_COPIED;
  // Only the site's own file: an href to another origin is never fetched, and
  // a click says it could not copy (no request leaves, nothing is copied)
  const own = new URL(href, location.href).origin === location.origin;
  const button = document.createElement("button");
  button.type = "button";
  if (link.className) button.className = link.className;
  button.textContent = link.textContent;
  link.replaceWith(button);
  const actions = button.closest(".luz-page-rail__actions");
  const say = (message) => sayInRail(actions, message);
  say();
  let text = null;
  let loading = null;
  const load = () =>
    (loading ??= (own ? fetch(href) : Promise.reject(new Error("other origin")))
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(`${response.status}`))))
      .then(
        (body) => (text = body),
        (error) => {
          // A later click tries again
          loading = null;
          throw error;
        },
      ));
  button.addEventListener("pointerenter", () => load().catch(() => {}));
  button.addEventListener("focus", () => load().catch(() => {}));
  button.addEventListener("click", () => {
    const read = text !== null ? Promise.resolve(text) : load();
    read.then(
      (body) =>
        navigator.clipboard.writeText(body).then(
          () => say(copied),
          () => window.location.assign(href),
        ),
      () => say(notCopied),
    );
  });
}

/* ---- Copy link to this page -------------------------------------------- */

// The fallback for a link without data-docs-copied, data-docs-not-copied
// (written by the generator from rail.link-copied and rail.link-not-copied)
const LINK_COPIED = "Copied the link to this page.";
const LINK_NOT_COPIED = "Could not copy the link.";

function initCopyLink() {
  // A plain link to the page itself: without a script the reader copies it
  // with the browser's menu. With the clipboard API it becomes a button with
  // the same text (WCAG 4.1.2: it no longer navigates), which copies the
  // address of the page without its # or ?, so a translated page copies the
  // route of its language. No request leaves; the rail says what happened.
  const link = document.querySelector("aside.luz-page-rail a[data-docs-copy-link]");
  if (!link || !navigator.clipboard) return;
  const copied = link.dataset.docsCopied || LINK_COPIED;
  const notCopied = link.dataset.docsNotCopied || LINK_NOT_COPIED;
  const button = document.createElement("button");
  button.type = "button";
  if (link.className) button.className = link.className;
  button.textContent = link.textContent;
  link.replaceWith(button);
  const actions = button.closest(".luz-page-rail__actions");
  sayInRail(actions);
  button.addEventListener("click", () => {
    navigator.clipboard.writeText(location.origin + location.pathname).then(
      () => sayInRail(actions, copied),
      () => sayInRail(actions, notCopied),
    );
  });
}

/* ---- The current page in the sidebar ------------------------------------ */

/**
 * Every page is in the sidebar, so the current one can be far down its
 * list: on load, scroll the sidebar (its own scroller, never the page) so
 * that the link marked aria-current="page" is in view. The focus stays where
 * it is. The same in-list scroll as catalog's sidebar.js uses for the scroll spy.
 */
function revealCurrentPage() {
  const nav = document.getElementById("page-nav");
  const current = nav?.querySelector('a[aria-current="page"]');
  if (!current || nav.scrollHeight <= nav.clientHeight || !/auto|scroll/.test(getComputedStyle(nav).overflowY)) return;
  const l = current.getBoundingClientRect();
  const b = nav.getBoundingClientRect();
  if (l.top >= b.top && l.bottom <= b.bottom) return;
  // Into the middle of the box, so the pages around it show too
  nav.scrollTop += l.top - b.top - (b.height - l.height) / 2;
}

function initRangeOutputs() {
  document.querySelectorAll('input[type="range"][data-output]').forEach((input) => {
    const output = document.getElementById(input.dataset.output);
    if (!output) return;
    input.addEventListener("input", () => {
      output.textContent = input.value;
    });
  });
}

/* ---- Choose your snippet: the picker ------------------------------------ */

function initSnippetPicker() {
  // The form is in a <template>: without a script the table is the index and
  // every snippet shows. State lives in the DOM (checked, hidden) and the URL.
  const template = document.querySelector("template[data-docs-picker]");
  // The region that holds the table of every snippet: scripts/docs-site/snippets.js writes data-docs-snippets on it (its name is text in the page's language, so it is no hook)
  const index = document.querySelector('[role="region"][data-docs-snippets]');
  if (!template || !index) return;
  template.after(template.content.cloneNode(true));
  const form = template.nextElementSibling;
  const snippets = [...document.querySelectorAll("[data-snippet]")];
  const status = form.querySelector("[data-picker-status]");
  const radio = (name, value) => form.querySelector(`input[name="${name}"][value="${value}"]`);
  const show = () => {
    const kind = form.querySelector('input[name="kind"]:checked').value;
    const via = form.querySelector('input[name="via"]:checked').value;
    snippets.forEach((el) => {
      el.hidden = el.dataset.kind !== kind || el.dataset.via !== via;
    });
    document.querySelectorAll("[data-snippet-kind]").forEach((section) => {
      section.hidden = !section.querySelector("[data-snippet]:not([hidden])");
    });
    status.textContent = document.getElementById(`${kind}-${via}`).querySelector("h3").textContent.trim();
  };
  // A hash that is not a snippet leaves the choice alone
  const fromHash = () => {
    const target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    if (!target?.matches("[data-snippet]") || !radio("kind", target.dataset.kind) || !radio("via", target.dataset.via)) return;
    radio("kind", target.dataset.kind).checked = true;
    radio("via", target.dataset.via).checked = true;
    show();
    // The browser could not scroll to it while it was hidden
    target.scrollIntoView();
  };
  form.addEventListener("change", () => {
    show();
    const chosen = snippets.find((el) => !el.hidden);
    window.history.replaceState(null, "", `#${chosen.id}`);
  });
  index.hidden = true;
  show();
  fromHash();
  window.addEventListener("hashchange", fromHash);
}

/* ---- Make it yours: the sizes demo -------------------------------------- */

// The two knobs, in the order of the ranges: the base (in rem) and the ratio
const KNOBS = [
  ["--luz-type-base", "rem"],
  ["--luz-type-ratio", ""],
];

function initSizesDemo() {
  // A <template> of the page: without a script there is no control of nothing,
  // and the table of presets is what the reader has
  const template = [...document.querySelectorAll("template")].find((t) => t.content.querySelector('input[type="range"][data-output]'));
  if (!template) return;
  template.after(template.content.cloneNode(true));
  const form = template.nextElementSibling;
  const ranges = [...form.querySelectorAll('input[type="range"]')];
  const outputOf = (input) => document.getElementById(input.dataset.output);
  // It re-scales this page itself, on <html>; nothing is stored
  form.addEventListener("input", (e) => {
    const i = ranges.indexOf(e.target);
    if (i >= 0) document.documentElement.style.setProperty(KNOBS[i][0], e.target.value + KNOBS[i][1]);
  });
  form.addEventListener("reset", () => {
    // The browser resets the controls after this event: do the same, now
    ranges.forEach((input, i) => {
      input.value = input.defaultValue;
      outputOf(input).textContent = input.value;
      document.documentElement.style.removeProperty(KNOBS[i][0]);
    });
  });
}

/* ---- Assets the build cannot see in markup ---------------------------- */

/* Vite rewrites src on img, source and video, not on track, embed, object or
   data-* attributes. new URL(…, import.meta.url) is plain ESM, and it is also
   what makes the build emit the files. */
const ASSETS = {
  shapes: new URL("./assets/shapes.svg", import.meta.url).href,
  captions: new URL("./assets/captions.vtt", import.meta.url).href,
  "nasa-captions": new URL("./assets/nasa-earth.vtt", import.meta.url).href,
  "nasa-captions-es": new URL("./assets/nasa-earth-es.vtt", import.meta.url).href,
  midi: new URL("./assets/sample.mid", import.meta.url).href,
};

function initAssets() {
  const player = document.querySelector('.luz-player[data-type="midi"]');
  if (player) player.dataset.src = ASSETS.midi;
  document.querySelectorAll("[data-asset]").forEach((el) => {
    const href = ASSETS[el.dataset.asset];
    if (href) el.setAttribute(el.matches("object") ? "data" : "src", href);
    // A default track is already showing, without a file: Firefox loads the
    // new src only when the mode is set again
    if (href && el.track?.mode === "showing") {
      el.track.mode = "disabled";
      el.track.mode = "showing";
    }
  });
}

/* ---- Copy buttons ----------------------------------------------------- */

/**
 * The Icons page: each copy button copies the SVG of the icon beside it, and
 * the sprite button copies one symbol per icon of the set, both read from the
 * icons on screen, so the page carries each icon once and the two cannot drift.
 */
function initIconCopy() {
  const symbols = [];
  document.querySelectorAll(".docs-example .luz-icon-item").forEach((item) => {
    const svg = item.querySelector(".luz-icon-display svg");
    const button = item.querySelector(".luz-copy-btn");
    if (!svg || !button) return;
    button.dataset.copy = svg.outerHTML;
    // The logo has its own grid; the set shares one
    const id = item.querySelector(".luz-icon-name")?.id.replace(/^c-icons-/, "");
    if (id && svg.getAttribute("viewBox") === "0 0 24 24") symbols.push(`  <symbol id="luz-icon-${id}" viewBox="0 0 24 24">${svg.innerHTML}</symbol>`);
  });
  const sprite = document.querySelector("[data-icon-sprite]");
  if (sprite && symbols.length) sprite.dataset.copy = `<svg width="0" height="0" aria-hidden="true" focusable="false">\n${symbols.join("\n")}\n</svg>`;
}

function initCopy() {
  // The HTML element cards copy the code on screen, so it cannot drift
  document.querySelectorAll("[data-copy-from]").forEach((button) => {
    const source = document.getElementById(button.dataset.copyFrom);
    if (source) button.dataset.copy = source.textContent.trim();
  });
  initIconCopy();
  initCopyButtons();
}

/* ---- Try it and the width of the example -------------------------------- */

const VARIANTS = new Set(["primary", "secondary", "outline", "ghost", "danger"]);
const SIZES = new Set(["sm", "lg"]);
const ICONS = new Set(["start", "end", "only"]);
const LABEL = "Save changes";

/**
 * Try it (the Button page): the form is hidden in the markup, so without a
 * script no control that does nothing is shown. Its native radios and
 * checkbox write the class list of one live button; the code under it is
 * that button's outerHTML, written as text, and the copy button copies it.
 */
function initTryIt() {
  const form = document.querySelector("form.docs-try");
  const button = form?.querySelector(".docs-try__preview > button");
  const code = form?.querySelector("pre.luz-code-block code");
  if (!form || !button || !code) return;
  const copy = form.querySelector(".luz-copy-btn[data-copy-from]");
  const icon = form.querySelector("template.docs-try__icon")?.content.firstElementChild;
  const render = () => {
    const value = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value;
    const variant = value("variant");
    const size = value("size");
    const classes = ["luz-btn", `luz-btn--${VARIANTS.has(variant) ? variant : "primary"}`];
    if (SIZES.has(size)) classes.push(`luz-btn--${size}`);
    if (value("block")) classes.push("luz-btn--block");
    if (value("icon") === "only") classes.push("luz-btn--icon");
    button.className = classes.join(" ");
    // The icon: before or after the label, or alone with the label for screen readers only
    const where = value("icon");
    const parts = [LABEL];
    if (icon && ICONS.has(where)) {
      if (where === "only") {
        const name = document.createElement("span");
        name.className = "u-sr-only";
        name.textContent = LABEL;
        parts[0] = name;
      }
      parts.splice(where === "end" ? 1 : 0, 0, icon.cloneNode(true));
    }
    // One part a line in the code, as a person would write it
    button.replaceChildren(...(parts.length > 1 ? parts.flatMap((part) => ["\n  ", part]).concat("\n") : parts));
    code.textContent = button.outerHTML;
    highlightBlock(code.closest("pre"));
    // initCopy() took the text once, at load: give the button the new one
    if (copy) copy.dataset.copy = code.textContent.trim();
  };
  form.addEventListener("change", render);
  // eslint-disable-next-line no-restricted-syntax -- RL-3: the form has no endpoint; Enter in a control must not reload the page
  form.addEventListener("submit", (e) => e.preventDefault());
  // A restored form (back and forward) keeps its choice: show it
  render();
  form.hidden = false;
}

const WIDTHS = { phone: "375px", tablet: "768px" };

/**
 * The width selector of an example: Phone and Tablet set the frame's
 * --luz-example-w (catalog's luz-example caps it at the room it has), Full
 * removes it. Hidden in the markup, shown here.
 */
function initExampleWidth() {
  document.querySelectorAll("fieldset.docs-width").forEach((set) => {
    const frame = set.parentElement.querySelector(":scope > .luz-example__frame");
    if (!frame) return;
    const apply = () => {
      const width = WIDTHS[set.querySelector('input[name="docs-width"]:checked')?.value];
      if (width) frame.style.setProperty("--luz-example-w", width);
      else frame.style.removeProperty("--luz-example-w");
    };
    set.addEventListener("change", apply);
    apply();
    set.hidden = false;
  });
}

/* ---- HTML element demos ------------------------------------------------ */

function initDemoGuards() {
  document.querySelectorAll(".elements-stage").forEach((stage) => {
    stage.addEventListener("click", (e) => {
      const link = e.target.closest('a[href="#"], area[href="#"]');
      // eslint-disable-next-line no-restricted-syntax -- RL-3: a demo link with nowhere to go; following "#" would only jump to the top
      if (link) e.preventDefault();
    });
    stage.addEventListener("submit", (e) => {
      // Native validation has already run: only a valid form gets here
      // eslint-disable-next-line no-restricted-syntax -- RL-3: a demo form has no endpoint; native validation has already run
      if (e.target.matches("form:not([method='dialog'])")) e.preventDefault();
    });
  });
}

function drawCanvas() {
  const canvas = document.getElementById("d-canvas");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  const style = getComputedStyle(document.documentElement);
  const token = (name) => style.getPropertyValue(name).trim();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = token("--luz-brand-primary");
  ctx.fillRect(20, 20, 80, 80);
  ctx.fillStyle = token("--luz-text-secondary");
  ctx.beginPath();
  ctx.arc(170, 60, 40, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Repaint the canvas demo when the mode or the light changes: at once, and
 * again when the colour fade on <html> (apps/site/theme-light.css) has ended,
 * so it ends in the colours of the mode and not in those of a frame of the fade.
 */
function initCanvas() {
  if (!document.getElementById("d-canvas")) return;
  drawCanvas();
  document.addEventListener("luz-theme-mode:change", () => {
    drawCanvas();
    const fading = document.documentElement.getAnimations?.() ?? [];
    if (fading.length) Promise.allSettled(fading.map((a) => a.finished)).then(drawCanvas);
  });
}

/**
 * Re-anchor every specimen to the colour mode of <html> (plan §3.4): the
 * site's light changes the page, never what is documented. A specimen gets
 * <html>'s data-theme, so its tokens are Vejer's for that mode under any
 * light. It follows luz-theme-mode:change and any other write to <html>'s
 * data-theme. Nothing is served with it: without JavaScript a specimen
 * inherits the page, and the radios still re-scope it.
 *
 * The exceptions are a specimen that names a theme of its own in its markup
 * (data-theme="oslo", the Themes pages) and one that is pinned (data-docs-pin,
 * the three modes of Vejer on its page): each keeps its own, whatever the page
 * does. A mode name is not a theme: a specimen with data-theme="dark" still
 * follows, unless it is pinned.
 */
function initSpecimenTheme() {
  const root = document.documentElement;
  const modes = ["light", "dark", "high-contrast"];
  const apply = () => {
    const theme = root.getAttribute("data-theme");
    for (const el of document.querySelectorAll("[data-docs-specimen], .luz-do-dont__stage")) {
      const own = el.getAttribute("data-theme");
      if (el.hasAttribute("data-docs-pin") || (own && !modes.includes(own))) continue;
      if (!theme) el.removeAttribute("data-theme");
      else if (el.getAttribute("data-theme") !== theme) el.setAttribute("data-theme", theme);
    }
  };
  apply();
  document.addEventListener("luz-theme-mode:change", apply);
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
}

function initTemplateDemo() {
  const template = document.getElementById("d-template");
  const list = document.getElementById("d-template-list");
  const button = document.getElementById("d-template-add");
  if (!template || !list || !button) return;
  button.addEventListener("click", () => {
    const item = template.content.cloneNode(true);
    item.querySelector("[data-n]").textContent = String(list.children.length + 1);
    list.append(item);
  });
}

function initSlotDemo() {
  const template = document.getElementById("d-slot-template");
  if (!template || customElements.get("demo-card")) return;
  customElements.define(
    "demo-card",
    class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: "open" }).append(template.content.cloneNode(true));
      }
    },
  );
}

/* ---- Boot -------------------------------------------------------------- */

// Menu drawer and header height (shared with the home page); the colour-mode
// button is the footer's <luz-theme-mode>, named by the markup
initSiteChrome();
initAnalytics();
// The specimens stay in Vejer whatever the light; the canvas demo paints with
// the token values, so it repaints per mode and light
initSpecimenTheme();
initCanvas();
initFolds();
initOnThisPage();
initCopyPage();
initCopyLink();
revealCurrentPage();
initAssets();
// The copy buttons and the code blocks write strings (their names, "Copied"):
// they wait for the language of the page to be loaded; the rest does not
const language = loadStrings();
language.then(() => {
  initCopy();
  // highlightBlock() only: initHighlight() also injects a copy button into each
  // block, and core ships no position for it.
  document.querySelectorAll("pre.luz-code-block").forEach(highlightBlock);
  initTryIt();
});
initExampleWidth();
// The remembered Code / Design tab first: initTabs() opens the tab it marks,
// unless the URL fragment points into the other one
initDocsView();
initTabs();
initModals();
initSnippetPicker();
// The Print styles page: the button that opens the preview, from a <template> of the page
initPrintPreview();
// Before the outputs: it binds the ranges of the demo it clones in
initSizesDemo();
initRangeOutputs();
initPlayers();
initDemoGuards();
initTemplateDemo();
initSlotDemo();
// Only the contrast page has the tool: its script is a separate chunk
if (document.querySelector("[data-contrast-tool]")) import("./contrast-check.js").then((m) => m.initContrastTool());
// The Table page sorts its example in the browser, as luz.js would: the module
// loads on demand, with the strings of core's dictionary
if (document.querySelector("th[data-luz-sort]")) {
  Promise.all([import("/packages/core/dist/table-sort.js"), import("/packages/core/dist/i18n.js")]).then(([sort, i18n]) =>
    sort.initTableSort(document, i18n.t),
  );
}
// The Toast page shows real ones: the module is not in luz.js, so the page imports it, as a consumer would
document.querySelectorAll("[data-docs-toast]").forEach((row) => {
  import("/packages/core/dist/toast.js").then(({ showToast }) => {
    row.addEventListener("click", (e) => {
      const show = {
        saved: () => showToast("Draft saved.", { kind: "Saved" }),
        action: () => showToast("Conversation archived.", { kind: "Done", action: { label: "Undo", onClick: () => showToast("Conversation restored.", { kind: "Done" }) } }),
        error: () => showToast("The draft is not saved. Try again.", { kind: "Error", error: true }),
      }[e.target.closest("button")?.value];
      // The demo is in English in every language of the docs (3.1.2)
      const content = show?.()?.querySelector(".luz-toast__content");
      if (content) content.lang = row.closest("[lang]").lang;
    });
    row.hidden = false;
  });
});
// The Choice page's select-all box: mixed while some of its group is ticked, as the page's own snippet does
document.querySelectorAll("[data-docs-select-all]").forEach((group) => {
  const [all, ...boxes] = group.querySelectorAll('input[type="checkbox"]');
  const update = () => {
    const ticked = boxes.filter((box) => box.checked).length;
    all.checked = ticked === boxes.length;
    all.indeterminate = ticked > 0 && ticked < boxes.length;
  };
  group.addEventListener("change", (e) => {
    if (e.target === all) for (const box of boxes) box.checked = all.checked;
    update();
  });
  update();
});
// The Timeline page defines <luz-timeline> with catalog's chunk, imported by
// name as a consumer would, and gives it core's t once the language of the page
// is loaded (EX-010): the chunk has English and Spanish of its own, and a
// language the docs register with registerLocale() (Arabic) reaches it this way
if (document.querySelector("luz-timeline")) {
  Promise.all([import("/packages/catalog/dist/timeline.js"), language]).then(([timeline]) => timeline.initTimeline(document, t));
}
