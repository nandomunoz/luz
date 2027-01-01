/**
 * LUZ Design System — Toast
 * A short message in the corner of the window, after something the page did:
 *   import { showToast } from "@luz-ds/core/toast";
 *   showToast("Draft saved.", { kind: "Saved" });
 *
 * - The text is text (textContent), never HTML.
 * - The toasts sit in one polite live region, which is in the page before the
 *   first message is, so a screen reader says it. Focus does not move.
 * - It goes by itself after 6 seconds, never less than 5. The clock stops
 *   while the pointer or the focus is on a toast. With `error` or an `action`
 *   it stays until the reader closes it.
 * - A toast goes away and is easy to miss: what it says, and what its action
 *   does, must also be on the page.
 *
 * luz.js does not load this module. Importing it has no side effects.
 */

import { loadLocales, t } from "./i18n.js";

/**
 * @typedef {object} ToastAction
 * @property {string} label - the text of the button: a verb, "Undo"
 * @property {(event: MouseEvent) => void} onClick - runs, then the toast closes
 */

/**
 * @typedef {object} ToastOptions
 * @property {string} [kind] - one word above the message, "Saved"; it says in words what a color would
 * @property {boolean} [error] - something failed: the toast stays until the reader closes it
 * @property {ToastAction} [action] - one button; the toast stays until the reader closes it or presses it
 * @property {number} [duration] - milliseconds on screen: 6000, and 5000 at least; 0 stays until it is closed
 */

/** What waits for each toast: to be placed, then to be closed. @type {Map<HTMLElement, { then: () => void, time: number, timer?: number }>} */
const clocks = new Map();
/** What stops the clocks: "pointerenter", "focusin" or both. @type {Set<string>} */
const holds = new Set();
/** Where the focus was before it entered a toast. @type {HTMLElement | null} */
let cameFrom = null;
/** When the newest region was made: some screen readers do not read a region that is new and filled at once. */
let born = 0;

const run = (clock) => {
  clearTimeout(clock.timer);
  if (!holds.size) clock.timer = setTimeout(clock.then, clock.time);
};

const wait = (toast, then, time) => {
  const clock = { then, time };
  clocks.set(toast, clock);
  run(clock);
};

const make = (tag, part, text) => {
  const el = document.createElement(tag);
  el.className = `luz-toast__${part}`;
  if (text) el.textContent = text;
  return el;
};

/** The live region of the page, or of the modal dialog that is open: a modal makes the rest of the page inert. */
function regionOf() {
  const host = [...document.querySelectorAll("dialog:modal")].pop() ?? document.body;
  let region = host.querySelector(":scope > .luz-toast-region");
  if (region) return region;
  region = document.createElement("div");
  region.className = "luz-toast-region";
  region.setAttribute("role", "status");
  // Each toast is read on its own, not all of them again
  region.setAttribute("aria-atomic", "false");
  region.popover = "manual";
  for (const [on, off] of [["pointerenter", "pointerleave"], ["focusin", "focusout"]]) {
    region.addEventListener(on, () => {
      holds.add(on);
      clocks.forEach(run);
    });
    region.addEventListener(off, () => {
      holds.delete(on);
      clocks.forEach(run);
    });
  }
  region.addEventListener("focusin", (e) => {
    if (!region.contains(e.relatedTarget)) cameFrom = e.relatedTarget;
  });
  host.append(region);
  // The top layer, over everything; without the popover API it is fixed, at --luz-z-toast
  region.showPopover?.();
  born = performance.now();
  holds.clear();
  // A dialog that closes hands its toasts to the page
  if (host !== document.body) {
    host.addEventListener("close", () => {
      regionOf().append(...region.children);
      region.remove();
      holds.clear();
      clocks.forEach(run);
    }, { once: true });
  }
  return region;
}

/**
 * Show a toast.
 * @param {string} message - one short line, as text
 * @param {ToastOptions} [options]
 * @returns {HTMLElement} the toast, for closeToast()
 */
export function showToast(message, { kind, error, action, duration = 6000 } = {}) {
  const region = regionOf();
  const toast = document.createElement("div");
  toast.className = "luz-toast";
  const content = make("div", "content");
  if (kind) content.append(make("div", "kind", kind));
  content.append(make("div", "msg", message));
  toast.append(content);
  if (action) {
    const button = make("button", "action", action.label);
    button.type = "button";
    button.addEventListener("click", (e) => {
      action.onClick(e);
      closeToast(toast);
    });
    content.append(button);
  }
  const close = make("button", "close", "×");
  close.type = "button";
  close.addEventListener("click", () => closeToast(toast));
  toast.append(close);
  const name = () => close.setAttribute("aria-label", t("dismiss", region));
  // The strings of the page's language may be on their way: English until then
  loadLocales(region)?.then(name);
  name();

  const place = () => {
    clocks.delete(toast);
    const home = region.isConnected ? region : regionOf();
    home.append(toast);
    home.scrollTop = home.scrollHeight;
    if (!error && !action && duration) wait(toast, () => closeToast(toast), Math.max(5000, duration));
  };
  const rest = born + 100 - performance.now();
  if (rest > 0) wait(toast, place, rest);
  else place();
  return toast;
}

/**
 * Close a toast. If the focus was in it, it goes to the toast beside it, or back to where it came from.
 * @param {HTMLElement} toast - what showToast() returned
 */
export function closeToast(toast) {
  clearTimeout(clocks.get(toast)?.timer);
  clocks.delete(toast);
  if (toast.contains(document.activeElement)) {
    const beside = toast.nextElementSibling ?? toast.previousElementSibling;
    const next = beside?.querySelector(".luz-toast__close") ?? cameFrom;
    next?.focus({ preventScroll: true });
  }
  const region = toast.parentElement;
  toast.remove();
  // No toast left to leave: nothing holds the next one
  if (region && !region.childElementCount) holds.clear();
}
