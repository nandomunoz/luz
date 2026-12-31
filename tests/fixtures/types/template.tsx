// The tags of LUZ in a JSX template, with the declaration the docs give (luz.d.ts, written by tests/types.test.js from the page).
import type { LuzThemeMode } from "@luz-ds/core/theme-mode";
import "@luz-ds/catalog";

export const modes = (
  <luz-theme-mode inline ref={(el: LuzThemeMode | null) => el?.refresh()} className="mode">
    <luz-submenu />
  </luz-theme-mode>
);
export const chart = <luz-chart type="spark" />;
// @ts-expect-error -- not a tag of LUZ
export const typo = <luz-theme-mod />;
