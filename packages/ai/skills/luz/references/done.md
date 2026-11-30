# When the page is done

Read this after the check passes (step 7, and Magic), before you report. The check reads classes; this reads the page as a person meets it. Fix every point that fails, then report the ones you could not see.

## How to look

- **Run `shot --target <folder>`** with the script of this skill. It prints, for 390, 820 and 1440 px, the path of a picture of the first screen and what it measured: how far the page scrolls sideways, how many screens long it is, where the first primary action is and whether it is in the first screen, how many primary actions there are and how many "…" are left.
- **If you can see images**, open the three pictures and judge each point below on them. If you cannot, judge on the measures and the HTML.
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

## Score

Give each point 0 (missing), 1 (there, but weak) or 2 (right). Fix everything at 0 before you report, and say the score in the report.

| Point | 2 means |
| --- | --- |
| Hierarchy | The eye finds the result or the product first, the setup second |
| Layout | The width is used: no empty half of a wide screen, no sideways scroll on a phone |
| Main action | One primary action, named by its verb, where the eye ends up |
| Form | Short labels, groups, folded options, defaults that work |
| Phone | The task works at 390 px in under two screens |
| Answer | Every action answers visibly; empty and error states have words |
