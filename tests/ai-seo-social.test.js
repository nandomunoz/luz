/**
 * The metadata of sharing (owner, 2026-12-01): a page shared on Facebook, LinkedIn, WhatsApp, X and the other networks that
 * read Open Graph shows what its head says. `luz-agent-seogeo` reviews it network by network, and `luz-meta` writes it, from the
 * same table (references/head.md). Nothing here promises how a network will show the page: the cache and the crawler are theirs.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(root, "packages/ai/skills/luz/assets");
const read = (p) => readFileSync(join(ASSETS, p), "utf-8");
const head = read("skills/luz-meta/references/head.md");
const agent = read("agents/luz-agent-seogeo.md");
const meta = read("skills/luz-meta/SKILL.md");
const sharing = head.slice(head.indexOf("## Sharing"), head.indexOf("## JSON-LD"));

describe("references/head.md: what each network reads", () => {
  it("has a section between the table and the JSON-LD that names the networks and what they read", () => {
    expect(sharing).not.toBe("");
    for (const n of ["Facebook", "LinkedIn", "WhatsApp", "X (Twitter)", "Telegram", "Slack", "Discord", "iMessage", "Bluesky", "Mastodon", "Pinterest"]) expect(sharing, n).toContain(n);
    expect(sharing).toMatch(/Open Graph/);
    expect(sharing).toMatch(/twitter:card/);
  });

  it("gives the image with numbers: 1200 x 630, an absolute https URL, JPEG or PNG, a weight, its width, height and alt", () => {
    expect(sharing).toMatch(/1200 x 630/);
    expect(sharing).toMatch(/og:image:width/);
    expect(sharing).toMatch(/og:image:height/);
    expect(sharing).toMatch(/og:image:alt/);
    expect(sharing).toMatch(/JPEG or PNG/);
    expect(sharing).toMatch(/not SVG/);
    expect(sharing).toMatch(/absolute/);
  });

  it("says the tags are in the HTML the server sends, because the crawlers of the networks run no JavaScript", () => {
    expect(sharing).toMatch(/run no JavaScript/);
  });

  it("gives the lengths of the title and the description, and the per-page rule of og:url equal to the canonical", () => {
    expect(sharing).toMatch(/og:title/);
    expect(sharing).toMatch(/og:url[^\n]*canonical/);
  });

  it("never invents a handle, an app id or an image, leaves the Twitter handles and fb:app_id to the person, and says what a source cannot verify", () => {
    expect(sharing).toMatch(/twitter:site/);
    expect(sharing).toMatch(/fb:app_id/);
    expect(sharing).toMatch(/only if the person gives/i);
    expect(sharing).toMatch(/cache/);
    expect(sharing).toMatch(/Sharing Debugger/);
    expect(sharing).toMatch(/Post Inspector/);
  });

  it("has the article tags for a post, from data the page shows", () => {
    expect(sharing).toMatch(/article:published_time/);
    expect(sharing).toMatch(/og:type/);
  });

  it("lists the findings that only fail when the page is shared", () => {
    const findings = head.slice(head.indexOf("## Common findings"));
    expect(findings).toMatch(/og:image[^\n]*SVG|SVG[^\n]*og:image/);
    expect(findings).toMatch(/og:url[^\n]*canonical/);
    expect(findings).toMatch(/twitter:card/);
  });
});

describe("luz-agent-seogeo: social sharing", () => {
  it("reviews it as a point of its own, network by network, and names the networks", () => {
    const social = agent.slice(agent.indexOf("**Social sharing:**"), agent.indexOf("### GEO"));
    expect(social).not.toBe("");
    for (const n of ["Facebook", "LinkedIn", "WhatsApp", "X"]) expect(social, n).toContain(n);
    expect(social).toMatch(/og:image/);
    expect(social).toMatch(/twitter:card/);
    expect(social).toMatch(/1200 x 630/);
  });

  it("checks the image, og:url against the canonical, the locale, the lengths and the server's HTML, and says what it cannot see", () => {
    const social = agent.slice(agent.indexOf("**Social sharing:**"), agent.indexOf("### GEO"));
    expect(social).toMatch(/og:url/);
    expect(social).toMatch(/og:locale/);
    expect(social).toMatch(/HTML the server sends/);
    expect(social).toMatch(/cannot see how a network shows the page/);
  });

  it("points to luz-meta to write what it finds, and keeps its fences: it reads, it writes nothing", () => {
    expect(agent).toMatch(/luz-meta/);
    expect(agent).toMatch(/writes nothing/);
    expect(agent).toMatch(/tools: Read, Grep, Glob/);
  });

  it("the Metadata point no longer waves at Open Graph alone", () => {
    expect(agent).not.toMatch(/`lang` on `<html>`, Open Graph\.\n/);
  });
});

describe("luz-meta", () => {
  it("writes the sharing tags for the networks, from the same section, and asks the person for the image and the handles", () => {
    expect(meta).toMatch(/references\/head\.md/);
    expect(meta).toMatch(/Facebook, LinkedIn, WhatsApp, X/);
    expect(meta).toMatch(/Twitter handle/);
  });
});
