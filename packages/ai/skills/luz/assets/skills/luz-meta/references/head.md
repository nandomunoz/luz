# The head of a page

| Element | What to check | Notes |
| --- | --- | --- |
| `<html lang>` | Present and right for the page | A valid language tag (`en`, `es`, `ar`). For `ar`, `dir="rtl"`. |
| `<meta charset>` and `viewport` | `charset="utf-8"`, first in the head; `width=device-width, initial-scale=1` | Never `user-scalable=no` or `maximum-scale`. |
| `<title>` | One per page, unique, says what the page is | About 50 to 60 characters so it is not cut. The site's name at the end. Not a list of keywords. |
| `meta name="description"` | One per page, a sentence that matches the page | About 70 to 160 characters. A search engine may write its own. |
| `link rel="canonical"` | An absolute URL of the page itself, one per page | Needs the domain. Same on the duplicates of a page. |
| `link rel="alternate" hreflang` | One per language of the page, each pointing to the other, and to itself | Only for languages that exist. |
| Open Graph | `og:title`, `og:description`, `og:type`, `og:url`, `og:image` (absolute URL), `og:site_name`, `og:locale` | `og:image` only if a real image exists: ask, never invent one. Add its `alt` (`og:image:alt`). |
| Twitter card | `twitter:card` (`summary` or `summary_large_image`), plus title, description and image if different from Open Graph | The platforms fall back to Open Graph for what is missing. |
| `meta name="theme-color"` | Optional, from the site's own colour token or value | Do not pick a colour. |
| Icons | `link rel="icon"`, `apple-touch-icon` | Only files that exist. |
| `link rel="manifest"` | Only if a manifest exists | See files.md. |

## Sharing: what each network reads

When a link is pasted in a chat or a post, the network's crawler reads the head of the page and builds the card from it. Almost all of them read Open Graph; X also reads its own `twitter:*` tags and falls back to Open Graph.

| Network | Reads | Notes |
| --- | --- | --- |
| Facebook, Instagram (link previews), Messenger | Open Graph | `og:title`, `og:description`, `og:image`, `og:url`. `fb:app_id` only if the person gives one. |
| LinkedIn | Open Graph | Title and image make the card; keep the title short, it is cut early. |
| WhatsApp, Telegram, Signal, iMessage | Open Graph | A small image card: the image must be light (under 300 KB) or the preview may show without it. |
| X (Twitter) | `twitter:card`, then Open Graph | `twitter:card` is `summary_large_image` for a wide picture, `summary` for a square logo. Without `twitter:card` there may be no card. |
| Slack, Discord, Microsoft Teams | Open Graph | Discord also uses `theme-color` for the stripe of the embed. |
| Bluesky, Mastodon, Reddit, Pinterest | Open Graph | The same tags; Pinterest wants a tall or square image to look good. |

The tags to write, once for all of them:

- `og:type`: `website` for a home page, `article` for a post. For `article`, add `article:published_time` and `article:author` only from data the page shows.
- `og:title`: about 60 characters, the page's own title without the site's name if it repeats it. `og:description`: about 100 to 160 characters, the same sentence as the meta description or a shorter one.
- `og:url`: the page's canonical, exactly; two addresses for one page split its shares.
- `og:locale`: `es_ES`, `en_US` (language and region); `og:locale:alternate` for each other language that exists.
- `og:image`: the one picture for the page, an absolute https URL, 1200 x 630 pixels (1.91:1; at least 600 x 315), JPEG or PNG, not SVG and not WebP for the widest support, under 5 MB and lighter if you can. Add `og:image:width` and `og:image:height` so the first share is drawn without waiting, and `og:image:alt` (`twitter:image:alt` for X).
- `twitter:card`: `summary_large_image` with that picture, else `summary`. `twitter:site` and `twitter:creator` (the handle of the site and of the author) only if the person gives them: never invent a handle.

Three rules that decide whether it works at all:

1. **The tags are in the HTML the server sends.** The crawlers of the networks run no JavaScript: a tag a script adds is never read. A single-page app needs them in its static head, or a page of its own per route.
2. **An image that exists.** A page with no picture of its own uses the site's one image, if the person has one; if there is none, ask and leave `og:image` out, never point to a file that is not there.
3. **Every network keeps a cache.** A card is built the first time a link is shared and kept for days: a change to the tags shows only after the network reads the page again. The person checks it with the Sharing Debugger of Facebook, the Post Inspector of LinkedIn and the card validator of X, which a source file cannot do.

## JSON-LD

`<script type="application/ld+json">` with data that is visible on the page, in the language of the page.

| Type | When | Fields from |
| --- | --- | --- |
| `Organization` | The site belongs to an organisation | Name, URL, logo (a real file), `sameAs` links already in the page. |
| `WebSite` | Home page | Name, URL. No `SearchAction` unless the site has a search page that takes the query in the URL. |
| `Article` | A post or article | Headline, dates, author and image that the page shows. |
| `BreadcrumbList` | A page with a visible breadcrumb | The same links, in the same order. |

Never add a rating, a review, a price, an address, an opening hour or an event that the page does not show. Valid JSON, no comments. Do not put text from the page into the JSON without escaping it; write the object, do not build it by pasting.

## Common findings

- Same title or description on every page.
- A canonical that points to another page, or to `http` when the site is `https`.
- `og:image` as a relative path, an SVG, or a file that is not there.
- `og:url` that is not the canonical, or missing on a page that is shared.
- `twitter:card` missing, so X shows a bare link; or `og:image` with no `og:image:width` and `og:image:height`.
- The sharing tags added by a script, so no network reads them.
- `noindex` left over on a page that should be found: ask before you remove it.
- Two descriptions, or two canonicals, in one head.
