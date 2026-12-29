/**
 * LUZ site: the visit count (owner decision L-04, PRINCIPLES.md red line 12). Not part of any published package.
 *
 * Cloudflare Web Analytics, on the published site only and only after the visitor agrees:
 * - On luzds.com the question of apps/site/_partials/consent.html, a <template data-site-consent> after the skip
 *   link, takes its place in the page as catalog's <luz-cookie-consent>. A page with a banner of its own (Privacy and
 *   storage, which asks about visits too, and the examples of Cookie consent) keeps that one alone.
 * - The script is added once, when the stored answer grants "analytics": now, or when the visitor gives it. The
 *   answer is read from the site's own key, never from the event, so an example's answer (luz-consent-demo) or one
 *   that could not be stored counts for nothing.
 * - A withdrawn answer takes effect on the next page: a script that has run cannot be unloaded.
 * On any other host (a fork, a preview, the dev server) nothing is asked and nothing loads. Without JavaScript the
 * template stays inert.
 */
import { getConsent } from "/packages/catalog/dist/cookie-consent.js";

const HOST = "luzds.com";
// eslint-disable-next-line no-restricted-syntax -- RL-12 names this one script (L-04): it loads only after the visitor agrees
const BEACON = "https://static.cloudflareinsights.com/beacon.min.js";
// Public: it says which site a visit belongs to, and gives no access to the figures
const TOKEN = "6a9eb75eebac4a7d97f73a1abfb4344c";

function count() {
  if (!getConsent()?.granted.includes("analytics") || document.querySelector("script[data-cf-beacon]")) return;
  const script = document.createElement("script");
  script.type = "module";
  script.dataset.cfBeacon = JSON.stringify({ token: TOKEN });
  script.src = BEACON;
  document.head.append(script);
}

/** Ask the visitor, and count the visit if the answer is yes. */
export function initAnalytics() {
  if (location.hostname !== HOST) return;
  document.addEventListener("luz:consent", count);
  const question = document.querySelector("template[data-site-consent]");
  if (question && !document.querySelector("luz-cookie-consent")) question.replaceWith(question.content);
  count();
}
