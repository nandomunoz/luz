/**
 * The pixels that are still sizes (DR-19, #271): a declaration that luz/no-px-literal would report, written in the
 * file it is in, with the reason it is still a pixel. A pixel in a border, an outline or of one pixel or less is never
 * listed (it is a line). The list only gets shorter: a size that gets a token or a rem leaves it, and an entry whose
 * declaration is gone fails tests/css-logical-and-px.test.js, as does a pixel that is not here. A new size is a token
 * or a rem; the day it cannot be, it is written here with its reason (and, for one line, with
 * `stylelint-disable-next-line luz/no-px-literal -- reason`).
 *
 * The key is the declaration as the rule reads it: property, a colon, the value with its white space collapsed.
 */
const MARK = "the size of a mark, an icon or a control: there is no size token for it yet";
const FIELD = "the least height of a multi-line field: there is no size token for it yet";
const MEASURE = "a measure (a column or a ceiling) with no token: it does not follow the text size on purpose";
const OFFSET = "an offset of a part drawn on its box, tied to the size of the mark it sits on";
const MOVE = "the distance of a movement, not a size in the layout";
const DRAW = "a stop, an offset or a blur of a drawing (shadow, gradient, mask, filter), not a size in the layout";
const GRADIENT_LINE = "a line drawn with a gradient, so it is not a border and may be thinner than a pixel";
const LOCAL = "a size held in a custom property of the component, or computed from one";

export const PX_ALLOWED = {
  "packages/catalog/src/components/bar-list.css": [
    ["block-size: 12px", MARK],
    ["mask-image: repeating-linear-gradient(to right, CanvasText 0 6px, transparent 6px 9px)", DRAW],
  ],
  "packages/catalog/src/components/faq.css": [
    ["background: linear-gradient(currentcolor, currentcolor) center / 100% 1.5px no-repeat, linear-gradient(currentcolor, currentcolor) center / 1.5px 100% no-repeat", GRADIENT_LINE],
    ["background-size: 100% 1.5px, 1.5px 0", GRADIENT_LINE],
  ],
  "packages/catalog/src/components/page-header.css": [
    ["max-inline-size: 600px", MEASURE],
  ],
  "packages/catalog/src/components/sidebar.css": [
    ["inline-size: 28px", MARK],
    ["block-size: 28px", MARK],
    ["block-size: 1.5px", MARK],
  ],
  "packages/catalog/src/components/theme-time.css": [
    ["--luz-theme-time-track: 6px", LOCAL],
    ["--luz-theme-time-thumb: 18px", LOCAL],
    ["--luz-theme-time-edge: 0 0 2px 1px var(--luz-text-secondary)", DRAW],
    ["box-shadow: 0 0 0 3px color-mix(in oklab, var(--luz-brand-fill) 35%, transparent)", DRAW],
    ["inline-size: calc(var(--luz-theme-time-thumb) - 4px)", LOCAL],
    ["block-size: calc(var(--luz-theme-time-thumb) - 4px)", LOCAL],
    ["box-shadow: inset 5px -2px 0 0 var(--luz-surface-page)", DRAW],
    ["box-shadow: inset 4px -2px 0 0 var(--luz-surface-page)", DRAW],
  ],
  "packages/catalog/src/components/timeline.css": [
    ["inline-size: 5px", MARK],
    ["block-size: 5px", MARK],
  ],
  "packages/core/src/components/_animations.css": [
    ["transform: translateY(8px)", MOVE],
  ],
  "packages/core/src/components/avatar.css": [
    ["inline-size: 24px", MARK],
    ["block-size: 24px", MARK],
    ["inline-size: 36px", MARK],
    ["block-size: 36px", MARK],
    ["inline-size: 48px", MARK],
    ["block-size: 48px", MARK],
  ],
  "packages/core/src/components/button.css": [
    ["inline-size: 16px", MARK],
    ["block-size: 16px", MARK],
  ],
  "packages/core/src/components/copy-btn.css": [
    ["min-block-size: 24px", MARK],
  ],
  "packages/core/src/components/form.css": [
    ["min-block-size: 80px", FIELD],
    ["inline-size: 64px", MARK],
    ["inline-size: 18px", MARK],
    ["block-size: 18px", MARK],
    ["inset-inline-start: 4px", OFFSET],
    ["inline-size: 6px", MARK],
    ["block-size: 10px", MARK],
    ["inset-inline-start: 3px", OFFSET],
    ["inset-block-start: 3px", OFFSET],
    ["inline-size: 8px", MARK],
    ["block-size: 8px", MARK],
    ["inline-size: 48px", MARK],
    ["block-size: 24px", MARK],
    ["transform: translateX(24px)", MOVE],
    ["transform: translateX(-24px)", MOVE],
  ],
  "packages/core/src/components/icon-grid.css": [
    ["grid-template-columns: repeat(auto-fill, minmax(100px, 1fr))", MEASURE],
    ["inline-size: 48px", MARK],
    ["block-size: 48px", MARK],
  ],
  "packages/core/src/components/meter.css": [
    ["block-size: 8px", MARK],
  ],
  "packages/core/src/components/modal.css": [
    ["-webkit-backdrop-filter: blur(2px)", DRAW],
    ["backdrop-filter: blur(2px)", DRAW],
  ],
  "packages/core/src/components/player.css": [
    ["max-block-size: 360px", MEASURE],
    ["inline-size: 56px", MARK],
    ["block-size: 56px", MARK],
    ["min-inline-size: 32px", MARK],
    ["inline-size: 32px", MARK],
    ["block-size: 32px", MARK],
    ["inline-size: 16px", MARK],
    ["block-size: 16px", MARK],
    ["min-inline-size: 40px", MARK],
    ["block-size: 24px", MARK],
    ["block-size: 4px", MARK],
    ["inline-size: 12px", MARK],
    ["block-size: 12px", MARK],
    ["inline-size: 72px", MARK],
  ],
  "packages/core/src/components/progress.css": [
    ["block-size: 8px", MARK],
    ["background-image: repeating-linear-gradient( 45deg, var(--luz-brand-primary) 0 8px, transparent 8px 16px )", DRAW],
    ["background-image: repeating-linear-gradient(45deg, Highlight 0 8px, Canvas 8px 16px)", DRAW],
  ],
  "packages/core/src/components/tag.css": [
    ["min-block-size: 24px", MARK],
    ["inline-size: 6px", MARK],
    ["block-size: 6px", MARK],
    ["min-inline-size: 20px", MARK],
    ["min-block-size: 20px", MARK],
  ],
  "packages/core/src/components/theme-mode.css": [
    ["min-block-size: 28px", MARK],
    ["min-block-size: 26px", MARK],
  ],
  "packages/core/src/components/toast.css": [
    ["inline-size: min(320px, 100%)", MEASURE],
  ],
  "packages/core/src/components/tooltip.css": [
    ["inset-block-end: calc(100% + 6px)", OFFSET],
    ["block-size: 6px", MARK],
  ],
  "packages/core/src/elements/forms.css": [
    ["min-block-size: 80px", FIELD],
    ["block-size: 8px", MARK],
  ],
  "packages/core/src/elements/inline.css": [
    ["box-shadow: 0 2px 0 var(--luz-outline)", DRAW],
  ],
  "packages/core/src/elements/interactive.css": [
    ["max-inline-size: min(90vw, 600px)", MEASURE],
  ],
};
