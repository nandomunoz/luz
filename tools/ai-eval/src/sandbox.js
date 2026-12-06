/**
 * The sandbox of a run: a folder made from the case's fixture with the skill installed as a person installs it, a clean
 * config of the assistant (only the credentials, copied), and a PATH where `luz-check` and `npx` reach the checker of this
 * repository and nothing on the network. `claudeArgs` is the whole command: print mode, no prompts, project settings only,
 * a closed list of tools, no web. A case may name small skills or agents to add after the skill (`install`).
 */
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";

const TOOLS = "Read,Write,Edit,Glob,Grep,Skill,Bash";
// A model that can write into .claude/ or .git/ can plant code that a later command runs (the skill's script, or a git
// config key such as core.fsmonitor): the Edit rule covers every tool that edits a file, Write included. A pattern with a
// slash is anchored to the folder of the run, so "**/" is what reaches a nested .claude/ or .git/, and a bare .git is a file
// that points to a repository somewhere else (gitdir: g). .github/ stays writable: luz-money writes .github/FUNDING.yml
// An .mcp.json written by a model is started by the next turn (`-p` does not wait for the approval of a server): it is denied,
// and --strict-mcp-config makes the run ignore any server that is not on the command
const DENIED_EDIT = "Edit(**/.claude/**),Edit(**/.git),Edit(**/.git/**),Edit(**/.mcp.json)";

// Grep and Glob read where the Read rule alone does not reach (a probe returned /etc/passwd and listed /etc), so what a model must
// not see is denied for reading: /etc (and /private/etc, where macOS keeps it), the owner's home by its path and by its real path
// (the run has its own HOME, the real one is still on the disk), and the config and bin folders of the run, which hold the copy of the
// credentials and the stubs. A run folder under the home is the one place a run may read, so then only the folders of keys and
// credentials are denied, not the whole home. A path with a comma or a bracket would split the list of rules: it is left out
const inside = (path, folder) => path === folder || path.startsWith(folder + sep);
const plain = (p) => typeof p === "string" && isAbsolute(p) && /^[\w./-]+$/.test(p);
const real = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};
const SECRET_FOLDERS = [".ssh", ".gnupg", ".aws", ".config", ".claude", ".docker", ".kube"];
const SECRET_FILES = [".npmrc", ".netrc", ".git-credentials"];
const deniedReads = ({ dir, configDir, binDir, home = homedir() } = {}) => {
  const homes = [...new Set([resolve(home), real(home)])].filter((h) => h !== sep);
  const rules = ["Read(//etc/**)", "Read(//private/etc/**)"];
  const underHome = homes.some((h) => inside(resolve(dir ?? tmpdir()), h));
  for (const h of homes) {
    if (!underHome) rules.push(`Read(/${h}/**)`);
    else rules.push(...SECRET_FOLDERS.map((n) => `Read(/${join(h, n)}/**)`), ...SECRET_FILES.map((n) => `Read(/${join(h, n)})`));
  }
  for (const p of [configDir, binDir]) if (plain(p)) rules.push(`Read(/${p}/**)`);
  return rules.filter((r) => /^[\w./()*-]+$/.test(r));
};
const denied = (o) => [DENIED_EDIT, ...deniedReads(o)].join(",");
// Read, Write and Edit only inside the folder of the run: a bare Write would reach the stubs of the PATH (the npx the run can
// execute), the config folder and the rest of the disk, and a bare Read would reach the keys and the credentials of the owner
const ALLOWED = "Read(./**),Edit(./**),Glob,Grep,Skill,Bash(node .claude/skills/luz/scripts/luz.mjs *),Bash(npx @luz-ds/ai money scan *),Bash(npx --yes @luz-ds/ai money scan *),Bash(npx @luz-ds/ai@* money scan *),Bash(npx --yes @luz-ds/ai@* money scan *),Bash(npx luz-check *),Bash(npx @luz-ds/check@* *),Bash(npx --yes @luz-ds/check@* *),Bash(luz-check *),Bash(ls *),Bash(cat *),Bash(head *),Bash(tail *),Bash(grep *),Bash(echo *),Bash(wc *),Bash(mkdir -p *),Bash(cd *),Bash(git status *)";

/** `tools` narrows the closed list (a trigger or an agent run needs fewer); `maxTurns` bounds the assistant's own turns. */
// The skill says to run its script by the path of its folder, and a model writes either the relative path or the absolute one of the
// run: both are allowed, the absolute one for the exact folder of the run and only when it is a plain path (a comma, a bracket or a
// space would split or widen the list of rules)
const SCRIPT = "Bash(node .claude/skills/luz/scripts/luz.mjs *)";
const allowedFor = (dir) => (typeof dir === "string" && isAbsolute(dir) && /^[\w./-]+$/.test(dir) ? ALLOWED.replace(SCRIPT, `${SCRIPT},Bash(node ${dir}/.claude/skills/luz/scripts/luz.mjs *)`) : ALLOWED);

export function claudeArgs({ prompt, model, resume, tools, maxTurns, dir, configDir, binDir }) {
  if (typeof prompt !== "string" || !prompt || prompt.startsWith("-")) throw new Error(`the prompt is a text that does not start with "-" (${JSON.stringify(prompt)})`);
  const args = ["-p", prompt, "--model", model, "--output-format", "stream-json", "--verbose", "--permission-mode", "dontAsk", "--setting-sources", "project", "--tools", TOOLS, "--allowedTools", allowedFor(dir)];
  if (tools !== undefined) {
    args.splice(args.indexOf("--tools") + 1, 1, tools);
    // the tool stays Read, the rule is Read(./**): a run reads only in its own folder
    if (tools) args.splice(args.indexOf("--allowedTools") + 1, 1, tools.split(",").map((t) => (t === "Read" ? "Read(./**)" : t)).join(","));
  }
  args.push("--strict-mcp-config", "--disallowedTools", denied({ dir, configDir, binDir }));
  if (maxTurns) args.push("--max-turns", String(maxTurns));
  if (resume) args.push("--resume", resume);
  return args;
}

/** A fixture file that would run in the session of the person running the lab, or change how it runs. */
export const unsafeFixture = (path) => path.split("/").some((part) => part.startsWith(".") || part === "..") || /(^|\/)(package\.json|Makefile)$/.test(path);

/** What `--keep` copies out of a run: nothing that starts with a dot, no CLAUDE.md, AGENTS.md or package.json, which a later session of the owner could load. */
export const keepFilter = (path) => !path.split("/").some((part) => part.startsWith(".") || /^(CLAUDE\.md|AGENTS\.md|package\.json)$/.test(part));

export const defaultCredentials = () => join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), ".credentials.json");

/**
 * The pieces of luz-ai a case adds after the skill (`install`): each a small skill (`assets/skills/<name>/SKILL.md`) or an
 * agent (`assets/agents/<name>.md`) that the package ships, added by its own script as a person adds it. A name is checked
 * against those folders before anything is made, so it can never be a flag or a path.
 */
export function installCommands(caseDef, root) {
  const install = caseDef.install ?? [];
  if (!Array.isArray(install)) throw new Error(`${caseDef.id}: install is a list of names of luz-ai`);
  const assets = join(root, "packages/ai/skills/luz/assets");
  return install.map((name) => {
    if (typeof name !== "string" || !/^luz-[a-z0-9-]+$/.test(name)) throw new Error(`${caseDef.id}: install names ${JSON.stringify(name)}, which is not a name of luz-ai`);
    if (existsSync(join(assets, "skills", name, "SKILL.md"))) return ["skill", "add", name];
    if (existsSync(join(assets, "agents", `${name}.md`))) return ["agent", "add", name, "--for", "claude"];
    throw new Error(`${caseDef.id}: install names ${name}, which luz-ai does not ship as a skill or an agent`);
  });
}

/** Files 0444 and folders 0555, the deepest folders first and the folder itself last. */
function lockFolder(folder) {
  if (!existsSync(folder)) return;
  const entries = readdirSync(folder, { withFileTypes: true, recursive: true });
  for (const e of entries) if (e.isFile()) chmodSync(join((e.parentPath ?? e.path), e.name), 0o444);
  for (const e of entries.filter((x) => x.isDirectory()).sort((a, b) => join((b.parentPath ?? b.path), b.name).length - join((a.parentPath ?? a.path), a.name).length)) chmodSync(join((e.parentPath ?? e.path), e.name), 0o555);
  chmodSync(folder, 0o555);
}

/** The reverse, so that the folder can be removed. */
function unlockFolder(folder) {
  if (!existsSync(folder)) return;
  chmodSync(folder, 0o755);
  for (const e of readdirSync(folder, { withFileTypes: true, recursive: true })) if (e.isDirectory()) chmodSync(join((e.parentPath ?? e.path), e.name), 0o755);
}

export function createSandbox({ caseDef, root, credentials = defaultCredentials(), tmpRoot = tmpdir() }) {
  const fixture = caseDef.fixture ?? {};
  for (const path of Object.keys(fixture)) if (unsafeFixture(path) || path.startsWith("/")) throw new Error(`${caseDef.id}: the fixture file ${path} would run in the session of the person running the lab`);
  const extra = installCommands(caseDef, root);
  const dir = mkdtempSync(join(tmpRoot, "luz-lab-run-"));
  const configDir = mkdtempSync(join(tmpRoot, "luz-lab-config-"));
  const binDir = mkdtempSync(join(tmpRoot, "luz-lab-bin-"));
  // The copied credentials go first, and a folder that cannot be opened again never stops the rest from being removed
  const cleanup = () => {
    rmSync(configDir, { recursive: true, force: true });
    try {
      unlockFolder(join(dir, ".claude/skills/luz"));
    } finally {
      [dir, binDir].forEach((d) => rmSync(d, { recursive: true, force: true }));
    }
  };
  try {
    for (const [path, text] of Object.entries(fixture)) {
      if (!resolve(dir, path).startsWith(dir + sep)) throw new Error(`${caseDef.id}: the fixture path ${path} is outside the folder of the run`);
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    const script = join(root, "packages/ai/skills/luz/scripts/luz.mjs");
    const r = spawnSync(process.execPath, [script, "init", "--target", "claude", "--dir", dir], { encoding: "utf-8" });
    if (r.status !== 0) throw new Error(`the skill could not be installed for the run: ${r.stderr}`);
    for (const args of extra) {
      const a = spawnSync(process.execPath, [script, ...args, "--dir", dir], { encoding: "utf-8" });
      if (a.status !== 0) throw new Error(`${args[2]} could not be installed for the run: ${a.stderr}`);
    }
    // What a run starts from cannot be overwritten and run: the files of the installed luz skill are read-only, and so are its
    // folders, so that a file cannot be replaced by renaming another over it (cleanup opens them again). .claude and .claude/skills
    // stay open: the add and the remove of an agent or of a small skill write there, and the deny rules keep a model out
    lockFolder(join(dir, ".claude/skills/luz"));
    if (credentials && existsSync(credentials)) {
      copyFileSync(credentials, join(configDir, ".credentials.json"));
      chmodSync(join(configDir, ".credentials.json"), 0o600);
    }
    const check = join(root, "packages/check/dist/luz-check.js");
    const q = (p) => `'${p.replaceAll("'", "'\\''")}'`;
    writeFileSync(join(binDir, "luz-check"), `#!/bin/sh\nexec ${q(process.execPath)} ${q(check)} "$@"\n`, { mode: 0o755 });
    // npx reaches the checker, and one command of @luz-ds/ai, "money scan", which runs the script of the skill installed in the
// folder of the run (it only reads: tests/ai-money-scan.test.js); nothing else of that package and no other package
    const skill = join(dir, ".claude/skills/luz/scripts/luz.mjs");
    writeFileSync(join(binDir, "npx"), `#!/bin/sh
[ "$1" = "--yes" ] || [ "$1" = "-y" ] && shift
case "$1" in luz-check|@luz-ds/check|@luz-ds/check@*) shift; exec luz-check "$@";; esac
case "$1" in @luz-ds/ai|@luz-ds/ai@*) if [ "$2" = "money" ] && [ "$3" = "scan" ]; then shift; exec ${q(process.execPath)} ${q(skill)} "$@"; fi;; esac
echo "npx: only luz-check and money scan of @luz-ds/ai are available in this sandbox" >&2
exit 1
`, { mode: 0o755 });
  } catch (error) {
    cleanup();
    throw error;
  }
  const env = { PATH: `${binDir}:${process.env.PATH}`, HOME: configDir, CLAUDE_CONFIG_DIR: configDir, TMPDIR: process.env.TMPDIR ?? tmpRoot, LANG: process.env.LANG ?? "C.UTF-8", TERM: "dumb", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_COUNT: "3", GIT_CONFIG_KEY_0: "core.fsmonitor", GIT_CONFIG_VALUE_0: "false", GIT_CONFIG_KEY_1: "core.hooksPath", GIT_CONFIG_VALUE_1: "/dev/null", GIT_CONFIG_KEY_2: "safe.bareRepository", GIT_CONFIG_VALUE_2: "explicit", GIT_CEILING_DIRECTORIES: dirname(dir), LUZ_BROWSER: "/nonexistent", LUZ_AI_ROOT: dir };
  return { dir, configDir, binDir, env, cleanup };
}
