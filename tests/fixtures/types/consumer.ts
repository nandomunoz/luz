// A strict TypeScript project that uses LUZ and declares nothing by hand (tests/types.test.js compiles it).

// The styles, by their two names
import "@luz-ds/tokens";
import "@luz-ds/tokens/css";
import "@luz-ds/tokens/css/min";
import "@luz-ds/tokens/luz-tokens.css";
import "@luz-ds/tokens/luz-tokens.min.css";
import "@luz-ds/tokens/tokens.css";
import "@luz-ds/tokens/fonts.css";
import "@luz-ds/tokens/themes/oslo.css";
import "@luz-ds/core/css";
import "@luz-ds/core/css/min";
import "@luz-ds/core/luz.css";
import "@luz-ds/core/luz.min.css";
import "@luz-ds/core/base.css";
import "@luz-ds/core/print.css";
import "@luz-ds/core/conditional.css";
import "@luz-ds/core/components/button.css";
import "@luz-ds/core/themes/_template.css";
import "@luz-ds/catalog/components/hero.css";

// The scripts
import "@luz-ds/core/theme-boot";
import "@luz-ds/core/theme-boot.min.js";
import "@luz-ds/catalog/theme-time-boot";
import "@luz-ds/catalog/theme-time-boot.min.js";
import "@luz-ds/catalog";
import { MODES, applyTheme, initTabs as initTabsOfEntry } from "@luz-ds/core";
import { copyToClipboard, initCopyButtons } from "@luz-ds/core/clipboard";
import { highlightBlock, initHighlight } from "@luz-ds/core/highlight";
import { getLang, loadLocales, registerLocale, t } from "@luz-ds/core/i18n";
import es from "@luz-ds/core/i18n/es";
import { MidiParser, MidiPlayer, buildTimeline } from "@luz-ds/core/midi";
import { initModals, supportsCommands } from "@luz-ds/core/modal";
import { bindPlayerUI, initPlayers, initSeekbar, mountMidiPlayer, mountPlayer, wrapHTMLMedia } from "@luz-ds/core/player";
import { initTableSort } from "@luz-ds/core/table-sort";
import { activateTab, initTabs } from "@luz-ds/core/tabs";
import { closeToast, showToast } from "@luz-ds/core/toast";
import { applyMode, getCustomThemes, getInitialTheme, getStoredMode, getStoredTheme, initThemeSystem } from "@luz-ds/core/theme";
import type { LuzThemeMode } from "@luz-ds/core/theme-mode";
import { calculateProgress, enableJs, escapeHtml, formatTime, isCustomTheme, isValidMode } from "@luz-ds/core/utils";
import { readChart } from "@luz-ds/catalog/chart";
import { getConsent } from "@luz-ds/catalog/cookie-consent";
import { playerURL } from "@luz-ds/catalog/embed";
import { fold, isShortcut, parseIndex, readIndex, safeUrl, search } from "@luz-ds/catalog/search";
import { initSidebar } from "@luz-ds/catalog/sidebar";
import type { LuzThemeTime } from "@luz-ds/catalog/theme-time";
import { initThemeTimeBar } from "@luz-ds/catalog/theme-time-bar";
import { initTimeline } from "@luz-ds/catalog/timeline";

type Same<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false;
/** Compiles only when the type of `value` is exactly T (an `any` is not). */
declare function exactly<T>(): <V>(value: V, same: Same<T, V>) => void;

/* The functions of core: called as the docs do, with a part of the page as the root */
const root = document.createElement("section");
const block = document.createElement("pre");
const tab = document.createElement("a");
initTabs();
initTabs(root);
initTabsOfEntry(document, true);
activateTab(tab, { moveFocus: true });
activateTab(tab);
initModals(root);
exactly<boolean>()(supportsCommands(), true);
initHighlight();
highlightBlock(block);
initCopyButtons();
void copyToClipboard("text", tab);
void copyToClipboard("text", tab, "swatch");
initThemeSystem();
applyTheme("dark");
applyTheme("oslo", { persist: false });
applyMode("dark", "oslo", { persist: false });
exactly<string[]>()(getCustomThemes(), true);
exactly<string>()(getInitialTheme(), true);
exactly<string | null>()(getStoredTheme(), true);
exactly<string | null>()(getStoredMode(), true);
exactly<string[]>()(MODES, true);
exactly<string>()(t("play"), true);
t("timeOf", root, { current: "0:01", total: 3 });
exactly<string>()(getLang(root), true);
registerLocale("fr", { play: "Lecture" });
registerLocale("es", es);
void loadLocales(root)?.then(() => undefined);
initTableSort(root, t);
const toast = showToast("Saved.", { kind: "Done", action: { label: "Undo", onClick: (event) => event.preventDefault() } });
exactly<HTMLElement>()(toast, true);
closeToast(toast);
// @ts-expect-error -- an action needs its label
showToast("Saved.", { action: { onClick: () => undefined } });
exactly<string>()(formatTime(3), true);
exactly<string>()(escapeHtml("<"), true);
exactly<number>()(calculateProgress(1, 2), true);
exactly<boolean>()(isValidMode("dark"), true);
exactly<boolean>()(isCustomTheme("oslo", ["oslo"]), true);
enableJs();

const video = document.createElement("video");
const media = wrapHTMLMedia(video);
exactly<number>()(media.duration, true);
media.on("timeupdate", () => undefined);
bindPlayerUI(root, root, media);
initPlayers(root);
mountPlayer(root);
void mountMidiPlayer(root);
initSeekbar(document.createElement("input"), (share) => exactly<number>()(share, true));

const midi = await MidiPlayer.load("/song.mid");
exactly<MidiPlayer>()(midi, true);
exactly<number>()(midi.currentTime, true);
exactly<boolean>()(midi.paused, true);
midi.on("timeupdate", () => midi.seek(0.5)).play();
bindPlayerUI(root, root, midi);
exactly<number>()(buildTimeline(MidiParser.parse(new ArrayBuffer(0))).duration, true);
// @ts-expect-error -- what starts with an underscore is not the API
void midi._ctx;

// @ts-expect-error -- a tab is an element, not its id
activateTab("tab-1");
// @ts-expect-error -- no such export
void import("@luz-ds/core/tabs").then((m) => m.initTab);

/* The functions of catalog */
initSidebar(root);
initThemeTimeBar(root);
initTimeline(root, t);
exactly<string | null>()(playerURL(root), true);
const consent = getConsent();
if (consent) {
  exactly<string[]>()(consent.granted, true);
  exactly<number>()(consent.expires, true);
}
const chart = readChart(root);
if (chart) exactly<string[]>()(chart.rows, true);
exactly<string>()(fold("Á"), true);
const results = parseIndex("{}", location.href) ?? readIndex({}, location.href) ?? [];
exactly<string | undefined>()(search(results, "a")[0]?.[0]?.href, true);
const url = safeUrl("/a", location.href);
if (url) exactly<URL>()(url, true);
addEventListener("keydown", (e) => exactly<boolean>()(isShortcut(e), true));

/* The elements, by their tag */
const mode = document.querySelector("luz-theme-mode");
if (mode) {
  exactly<LuzThemeMode>()(mode, true);
  exactly<"auto" | "light" | "dark" | "high-contrast">()(mode.choice, true);
  exactly<"light" | "dark" | "high-contrast">()(mode.mode, true);
  mode.choice = "dark";
  mode.autoMode = () => "dark";
  mode.refresh();
  mode.hidden = false;
  // @ts-expect-error -- no such mode
  mode.choice = "sepia";
  // @ts-expect-error -- read only
  mode.mode = "dark";
  // @ts-expect-error -- a field of the script, not the API
  void mode.b;
  mode.addEventListener("luz-theme-mode:change", (e) => {
    exactly<"light" | "dark" | "high-contrast">()(e.detail.mode, true);
    exactly<boolean>()(e.detail.auto, true);
    exactly<boolean>()(e.detail.user, true);
  });
}

const time = document.createElement("luz-theme-time");
exactly<LuzThemeTime>()(time, true);
exactly<number>()(time.hour, true);
exactly<number | null>()(time.pinned, true);
exactly<string | null>()(time.moment, true);
exactly<string | undefined>()(time.moments[0]?.name, true);
exactly<boolean>()(time.pin(12.5), true);
exactly<boolean>()(time.unpin(), true);
time.preview(null);
document.addEventListener("luz-theme-time:change", (e) => exactly<string | null>()(e.detail.moment, true));
document.addEventListener("luz:consent", (e) => exactly<string[]>()(e.detail.withdrawn, true));

for (const tag of ["luz-search", "luz-cookie-consent", "luz-timeline", "luz-embed", "luz-chart", "luz-submenu", "luz-announcement", "luz-lang-switch"] as const) {
  document.createElement(tag).hidden = true;
}
