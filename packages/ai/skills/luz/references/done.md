# When the page is done

Read this after the check passes (step 7, and Magic), before you report. The check reads classes; this reads the page as a person meets it. Fix every point that fails, then report the ones you could not see.

## How to look

Looking is not optional: the faults a person sees first (a gap, tabs that look like buttons, a result off the screen) pass every check.

- **Run `shot --target <folder>`** after every change of the layout, not only at the end. It prints, for 390, 820 and 1440 px, the path of a picture of the first screen and what it measured: how far the page scrolls sideways, how many screens long it is, where the first primary action is and whether it is in the first screen, how many primary actions there are and how many "…" are left. Add `--click <selector>` to see the answer to an action (a copy button, a tab).
- **Open every picture and say in one line what you see in it** before you change anything else ("390: the result is under three fields and a long lead; the button wraps"). The line goes in your message, so the person can follow.
- **If you cannot see images**, judge on the measures and the HTML, and say in the report that nobody looked at the pictures.
- **If `shot` found no browser or wrote no picture**, read the HTML against each point below, and say in the report that nobody looked at the page rendered, and at which widths the person should look.

## Criteria

The check warns about three of them in the HTML (`design/primary-many`, `design/sidebar-few`, `design/form-crowded`): a warning there is a point at 0.

1. At 1440 px, the main action and what it produces are both in the first screen, with no scroll.
2. At 390 px, nothing scrolls sideways except a table inside its wrapper, and the result is in the first screen or one link away.
3. One primary action per view; every other action is secondary, outline or ghost.
4. Every label has one to three words; explanations are help text.
5. More than seven controls in a form are grouped in `fieldset`s or folded in `details`, and the default values give a result.
6. Every view says something when it is empty, while it loads (if it loads) and when it fails, in words.
7. Every action shows a visible answer next to where the person acted.
8. No content of the starter page is left (`…`, a sample name, a sample row), and no navigation is left that leads nowhere.
9. No sidebar with fewer than four destinations.
10. The type follows the table of `references/design.md`: a display title three steps above the body, leads and body within their longest line.
11. One accent, one radius, one shadow, one width and one distance between sections.
12. Every state of the table of `references/design.md` that the page has is there: copy, result made, empty, no results, loading, errors, focus, less motion.

## Score

Give each point 0 (missing), 1 (there, but weak) or 2 (right). Fix everything at 0 and everything at 1 you can; you are done when every point is 2, or when each point left at 1 has its reason written in the report, one line each. Say the score in the report.

| Point | 2 means |
| --- | --- |
| Hierarchy | The eye finds the result or the product first, the setup second |
| Layout | The width is used: no empty half of a wide screen, no sideways scroll on a phone |
| Main action | One primary action, named by its verb, where the eye ends up |
| Form | Short labels, groups, folded options, defaults that work |
| Phone | The task works at 390 px in under two screens |
| Answer | Every action answers visibly; empty and error states have words |
| Type | The table of `references/design.md`: a strong display title, short leads, body at 16 px and 1.6 |
| Colour | One accent, the neutrals of LUZ, one radius and one shadow |
| States | Copy, empty, no results, loading, error, focus and less motion, each where the page has it |
