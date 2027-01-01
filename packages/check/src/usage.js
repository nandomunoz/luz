/**
 * LUZ check: the text of `luz-check --help`. scripts/build-check.js writes it
 * to dist/help.txt, which the command reads when it is asked, as it does the
 * reviewer of `luz-check agent`: a run that checks files never loads it.
 */
export const USAGE = `Usage: luz-check [paths…] [--json] [--strict] [--config <file>] [--theme <file.css>] [--ext .astro,.vue]
       luz-check agent
       luz-check --version | --help

Reads the HTML and CSS you wrote and says which LUZ classes, elements, load
order and theme colours are wrong. It runs offline and writes nothing. A path
is a file, a folder (read recursively: .html, .htm and .css) or a glob such as
"src/**/*.html"; with no path it reads the current folder.

  --json           print the report as JSON
  --strict         fail on a warning as well
  --config <file>  read this configuration instead of luz-check.json
  --theme <file>   a theme stylesheet (repeatable)
  --ext <list>     also read these extensions as HTML, such as .astro,.vue
  agent            print the accessibility reviewer
  --version        print the version
  --help           show this text

Limits: 1 MiB a file, 128 MiB, 5 000 entries and 64 folders deep. It never
follows a link; what it did not read is listed as skipped. The report also says
how much CSS it read, and names the files of the current folder with CSS in
them (.css, .scss, .less, .vue, .astro, .svelte) that it did not.

Exit code 0 when nothing blocks, 1 when a finding blocks, 2 for a usage error or nothing to read.

It reads source files only. It does not check names, labels, alt text,
headings or the language of a page, and a run with no findings says nothing
about them.`;
