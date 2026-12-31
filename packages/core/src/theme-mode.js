/**
 * LUZ Core — color mode: <luz-theme-mode> (light DOM, no Shadow DOM). A lazy
 * chunk: luz.js loads this file (dist/theme-mode.min.js, one file with its own
 * budget, which imports nothing) when the page has a <luz-theme-mode>; a page
 * may also load it on its own ("@luz-ds/core/theme-mode"). It defines the
 * element when it is evaluated.
 *
 * Markup: a native radio group, which works with no script at all (the
 * tokens re-scope the page from the checked radio). Every text is the
 * author's; the script writes none of its own.
 *
 *   <luz-theme-mode>
 *     <fieldset class="luz-theme-mode__group">
 *       <legend class="luz-theme-mode__legend">Color mode</legend>
 *       <label class="luz-theme-mode__option"><input class="luz-theme-mode__input" type="radio" name="luz-theme-mode" value="auto" checked><svg class="luz-theme-mode__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">…</svg>Auto</label>
 *       <label class="luz-theme-mode__option"><input class="luz-theme-mode__input" type="radio" name="luz-theme-mode" value="light">…Light</label>
 *       <label class="luz-theme-mode__option"><input class="luz-theme-mode__input" type="radio" name="luz-theme-mode" value="dark">…Dark</label>
 *       <label class="luz-theme-mode__option"><input class="luz-theme-mode__input" type="radio" name="luz-theme-mode" value="high-contrast">…High contrast</label>
 *     </fieldset>
 *   </luz-theme-mode>
 *
 * With it the element adds one round button (fixed at the end corner of the
 * window; `inline` keeps it in the flow) that steps through the radios and
 * shows the icon of the checked one. Its name is "<legend>: <checked label>",
 * and a hidden status region says the same after a choice. The radios stay
 * underneath as the state.
 *
 * The mode goes to <html> as data-mode (light, dark or high-contrast). With no
 * brand, data-theme takes the same value, as the tokens read it; a page that
 * names a brand (<html data-theme="my-brand">, themes/_template.css) keeps it,
 * and its blocks answer to data-mode. Auto follows the system:
 * prefers-contrast: more, then prefers-color-scheme. If the boot script
 * (theme-boot.js) already wrote data-mode, the first Auto adopts it instead of
 * writing again. The choice is stored under "luz-theme" (Auto removes it), or
 * under the name in `storage-key`, unless the element has `no-remember`.
 *
 * `default-mode` is the mode of a visitor who has chosen nothing, in place of
 * Auto; prefers-contrast: more still wins over it. It is not stored. Auto is
 * then a choice like the others, so it is stored as "auto". The boot script
 * takes the same two, as data-default-mode and data-storage-key.
 *
 * The Auto radio is optional: without it, while nothing is chosen, the button
 * and the checked radio are those of the mode in use, and the page still
 * follows the system. A mode with no radio of its own (high contrast left out)
 * shows as Light.
 *
 * Another script can own what Auto means: it sets `autoMode`, a function that
 * returns "light" or "dark" (or nothing, for the system), and calls
 * `refresh()`. High contrast asked by the system always wins over it.
 *
 * API: `choice` ("auto" | "light" | "dark" | "high-contrast"; set it to
 * choose), `mode` (the one in use), `refresh()`.
 *
 * @element luz-theme-mode - The color mode: Auto, light, dark or high contrast.
 * @attr {boolean} inline - Keep the round button in the flow, not fixed at the end corner.
 * @attr {boolean} no-remember - Do not store the choice.
 * @attr {"light"|"dark"|"high-contrast"} default-mode - The mode while the visitor has chosen nothing; without it, the system's.
 * @attr {string} storage-key - The name the choice is stored under: luz-theme by default.
 * @fires luz-theme-mode:change {CustomEvent<ThemeModeChange>} - Bubbles on every change, with detail { mode, auto, user }.
 */

/** @typedef {"light" | "dark" | "high-contrast"} ThemeMode */
/** @typedef {"auto" | ThemeMode} ThemeChoice */
/** @typedef {{ mode: ThemeMode, auto: boolean, user: boolean }} ThemeModeChange */

const MODES = ["light", "dark", "high-contrast"];
const CHOICES = ["auto", ...MODES];

const radios = (el) => [...el.querySelectorAll("input[type=radio]")];

/** The system has a say: in Auto, and while `default-mode` stands for a choice nobody made (`n`). */
const open = (el) => el.c === "auto" || el.n;

/** The mode in use: the choice or the default, or in Auto the system's (or what `autoMode` says). */
function modeOf(el) {
  if (open(el) && el.m[0].matches) return "high-contrast";
  return el.c !== "auto" ? el.c : el.autoMode?.() || (el.m[1].matches ? "dark" : "light");
}

function render(el, user, first) {
  const { dataset } = document.documentElement;
  // The first Auto adopts what the boot script wrote, so a clock's mode is not drawn over by the system's
  const auto = el.c === "auto";
  const mode = (first && auto && dataset.mode) || modeOf(el);
  dataset.mode = mode;
  // No brand: the tokens read the mode from data-theme. A brand stays.
  if (!dataset.theme || MODES.includes(dataset.theme)) dataset.theme = mode;
  // With no Auto radio, the one of the mode in use; the button steps from the one shown (`v`)
  const find = (value) => el.querySelector(`input[value="${value}"]`);
  const input = (auto && find("auto")) || find(mode) || find("light");
  if (input) input.checked = true;
  el.v = input?.value;
  const label = input?.closest("label");
  const icon = label?.querySelector(".luz-theme-mode__icon");
  el.b.replaceChildren(...(icon ? [icon.cloneNode(true)] : []));
  const name = [el.querySelector("legend")?.textContent.trim(), label?.textContent.trim()].filter(Boolean).join(": ");
  el.b.setAttribute("aria-label", name);
  if (user) {
    el.s.textContent = name;
    // Said once: left in the page it would be read again, next to the button, by a screen reader's browse mode
    clearTimeout(el.t);
    el.t = setTimeout(() => (el.s.textContent = ""), 3e3);
  }
  if (user || mode + auto !== el.k) {
    el.k = mode + auto;
    el.dispatchEvent(new CustomEvent("luz-theme-mode:change", { bubbles: true, detail: { mode, auto, user: !!user } }));
  }
}

function choose(el, value) {
  // Storage may throw (sandboxed iframes): no persistence, the same page
  try {
    // Auto is what nothing stored means, unless the element names another default
    if (el.y) value !== "auto" || el.d ? localStorage.setItem(el.y, value) : localStorage.removeItem(el.y);
  } catch {}
  el.c = value;
  el.n = false;
  render(el, true);
  // Another <luz-theme-mode> on the page follows
  for (const other of document.querySelectorAll("luz-theme-mode")) {
    if (other.b && other !== el) {
      other.c = value;
      other.n = false;
      render(other);
    }
  }
}

if (!customElements.get("luz-theme-mode")) {
  customElements.define(
    "luz-theme-mode",
    /** @property {() => "light" | "dark" | undefined} autoMode - What Auto means, for a script that owns it; call refresh() after setting it. */
    class extends HTMLElement {
      connectedCallback() {
        // Moved in the page: the same button and listeners
        if (this.b) return render(this);
        this.y = !this.hasAttribute("no-remember") && (this.getAttribute("storage-key") || "luz-theme");
        this.d = MODES.find((mode) => mode === this.getAttribute("default-mode"));
        let saved;
        try {
          saved = this.y && localStorage.getItem(this.y);
        } catch {}
        this.n = !CHOICES.includes(saved);
        this.c = this.n ? this.d || "auto" : saved;
        this.k = "";
        this.m = [window.matchMedia("(prefers-contrast: more)"), window.matchMedia("(prefers-color-scheme: dark)")];
        for (const q of this.m) q.addEventListener("change", () => open(this) && render(this));
        // A radio checked by the keyboard or by a script (the button hides them, a page may still click one)
        this.addEventListener("change", (e) => e.target.checked && CHOICES.includes(e.target.value) && e.target.value !== this.v && choose(this, e.target.value));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "luz-theme-mode__button";
        button.classList.toggle("luz-theme-mode__button--fixed", !this.hasAttribute("inline"));
        button.addEventListener("click", () => {
          const values = radios(this).filter((r) => !r.disabled).map((r) => r.value);
          if (values.length) choose(this, values[(values.indexOf(this.v) + 1) % values.length]);
        });
        this.s = document.createElement("span");
        this.s.className = "luz-theme-mode__status";
        this.s.setAttribute("role", "status");
        this.b = button;
        // A radio that has focus when the script arrives is about to be hidden: focus goes to the button, not to the page
        const had = this.contains(document.activeElement);
        this.prepend(button, this.s);
        render(this, false, true);
        if (had) button.focus();
      }

      /**
       * What the visitor chose, or `default-mode` while they chose nothing; set it to choose.
       * @type {ThemeChoice}
       */
      get choice() {
        return this.c;
      }

      set choice(value) {
        if (CHOICES.includes(value)) choose(this, value);
      }

      /**
       * The mode in use.
       * @returns {ThemeMode}
       */
      get mode() {
        return modeOf(this);
      }

      /** Apply again: what `autoMode` returns may have changed. */
      refresh() {
        if (this.b) render(this);
      }
    },
  );
}
