// AI Visibility Check: fetches a site's public files and scores how easy it is
// for AI search (ChatGPT, Claude, Perplexity, Google AI) to crawl and understand.
import dns from "node:dns/promises";
import net from "node:net";
import { pipeline, rateLimited } from "./_lib/store.js";
import { notify } from "./_lib/notify.js";

const UA = "Mozilla/5.0 (compatible; AIVisibilityCheck/1.0)";
const MAX_BYTES = 1_500_000;

// ---------- SSRF protection: only public hosts ----------
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const x = ip.toLowerCase();
  if (x.startsWith("::ffff:")) return isPrivateIp(x.slice(7));
  return x === "::" || x === "::1" || x.startsWith("fc") || x.startsWith("fd") || x.startsWith("fe8") ||
    x.startsWith("fe9") || x.startsWith("fea") || x.startsWith("feb") || x.startsWith("ff");
}

async function assertPublicHost(hostname) {
  if (net.isIP(hostname)) throw new Error("Enter a domain name, not an IP address.");
  if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(hostname)) throw new Error("That doesn't look like a valid domain.");
  if (/(^|\.)(localhost|local|internal|lan|home|corp)$/i.test(hostname)) throw new Error("That domain isn't public.");
  let addrs;
  try { addrs = await dns.lookup(hostname, { all: true }); } catch { throw new Error("We couldn't find that domain. Check the spelling."); }
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("That domain isn't public.");
}

// Fetch with manual redirects (each hop re-checked), timeout and size cap.
async function safeFetch(url, { hops = 4, timeout = 7000, ua = UA, accept } = {}) {
  let current = new URL(url);
  for (let i = 0; i <= hops; i++) {
    if (!/^https?:$/.test(current.protocol) || (current.port && !["80", "443"].includes(current.port))) throw new Error("Blocked URL");
    await assertPublicHost(current.hostname);
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "User-Agent": ua, Accept: accept || "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.8" },
      signal: AbortSignal.timeout(timeout),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      current = new URL(res.headers.get("location"), current);
      continue;
    }
    let text = "";
    if (res.body) {
      const reader = res.body.getReader();
      const chunks = []; let size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length; chunks.push(value);
        if (size > MAX_BYTES) { reader.cancel(); break; }
      }
      text = Buffer.concat(chunks).toString("utf8");
    }
    return { status: res.status, url: current.toString(), headers: res.headers, text };
  }
  throw new Error("Too many redirects");
}

const tryFetch = (url, opts) => safeFetch(url, opts).catch(() => null);

// ---------- robots.txt ----------
function parseRobots(txt) {
  const groups = []; let cur = null; let lastWasAgent = false;
  const sitemaps = [];
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === "user-agent") {
      if (!lastWasAgent || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase()); lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (key === "sitemap") sitemaps.push(val);
      else if (cur && (key === "allow" || key === "disallow")) cur.rules.push({ allow: key === "allow", path: val });
    }
  }
  return { groups, sitemaps };
}

// Is the homepage ("/") blocked for this bot? Longest matching rule wins.
function botBlocked(robots, bot) {
  const b = bot.toLowerCase();
  let group = robots.groups.filter((g) => g.agents.includes(b));
  if (!group.length) group = robots.groups.filter((g) => g.agents.includes("*"));
  const rules = group.flatMap((g) => g.rules).filter((r) => r.path && "/".startsWith(r.path.replace(/\*$/, "").replace(/\$$/, "")));
  if (!rules.length) return false;
  rules.sort((x, y) => y.path.length - x.path.length || (x.allow ? -1 : 1));
  return !rules[0].allow;
}

// ---------- HTML helpers ----------
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i")); return m ? decode(m[2] ?? m[3] ?? m[4] ?? "") : null; };
const metaTags = (html) => html.match(/<meta\b[^>]*>/gi) || [];
const findMeta = (html, key, val) => metaTags(html).find((t) => (attr(t, key) || "").toLowerCase() === val);

function visibleText(html) {
  const body = (html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i) || [, html])[1];
  return decode(body.replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function schemaTypes(html) {
  const types = new Set(); let blocks = 0, invalid = 0;
  const walk = (n) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (n && typeof n === "object") {
      const t = n["@type"]; (Array.isArray(t) ? t : t ? [t] : []).forEach((x) => types.add(String(x)));
      Object.values(n).forEach(walk);
    }
  };
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    blocks++;
    try { walk(JSON.parse(m[1].trim())); } catch { invalid++; }
  }
  if (/\bitemtype\s*=\s*["']https?:\/\/schema\.org\//i.test(html)) types.add("(microdata)");
  return { types: [...types], blocks, invalid };
}

// ---------- scoring ----------
const SEARCH_BOTS = [["OAI-SearchBot", "ChatGPT search"], ["PerplexityBot", "Perplexity"], ["Claude-SearchBot", "Claude search"], ["Googlebot", "Google Search & AI Overviews"], ["Bingbot", "Bing & ChatGPT search"]];
export const MAX_AUTO = 92; // the last 8 points need a manual review of real AI answers
const TRAINING_BOTS = [["GPTBot", "OpenAI training"], ["ClaudeBot", "Anthropic training"], ["Google-Extended", "Gemini"], ["Applebot-Extended", "Apple Intelligence"]];
const ENTITY_TYPES = ["Organization", "Corporation", "LocalBusiness", "Person", "WebSite", "Store", "OnlineStore", "ProfessionalService", "NewsMediaOrganization"];
const CONTENT_TYPES = ["FAQPage", "Article", "BlogPosting", "NewsArticle", "Product", "BreadcrumbList", "Service", "HowTo", "Review", "AggregateRating", "Offer", "ItemList", "VideoObject", "Recipe", "Event", "SoftwareApplication"];

const G = "https://developers.google.com/search/docs/";
const META = {
  crawlers: { cat: "access", goal: "Let AI search and classic search crawlers reach your pages.", resources: [["Google: robots.txt", G + "crawling-indexing/robots/intro"], ["OpenAI crawlers", "https://platform.openai.com/docs/bots"], ["Perplexity crawlers", "https://docs.perplexity.ai/guides/bots"]] },
  firewall: { cat: "access", goal: "Make sure your CDN or firewall doesn't block AI bots that robots.txt allows.", resources: [["Cloudflare: bot settings", "https://developers.cloudflare.com/bots/"], ["OpenAI crawlers", "https://platform.openai.com/docs/bots"]] },
  indexable: { cat: "access", goal: "Keep pages indexable and allow snippets, so Google can use them in AI Overviews and AI Mode.", resources: [["Google: robots meta tag", G + "crawling-indexing/robots-meta-tag"], ["Google: AI features and your site", G + "appearance/ai-features"]] },
  "html-content": { cat: "read", goal: "Serve your main content in the HTML, so crawlers that don't run JavaScript can read it.", resources: [["Google: JavaScript SEO basics", G + "crawling-indexing/javascript/javascript-seo-basics"]] },
  headings: { cat: "read", goal: "Structure pages with one clear H1 and descriptive H2s.", resources: [["Google: SEO starter guide", G + "fundamentals/seo-starter-guide"]] },
  meta: { cat: "read", goal: "Write a title and description that say what you do and for whom.", resources: [["Google: title links", G + "appearance/title-link"], ["Google: snippets", G + "appearance/snippet"]] },
  markdown: { cat: "read", goal: "Offer a clean Markdown version of pages to AI agents that ask for it.", resources: [["llms.txt proposal (Markdown pages)", "https://llmstxt.org/"]] },
  schema: { cat: "entity", goal: "Describe who you are and what each page is with schema.org JSON-LD.", resources: [["Google: structured data intro", G + "appearance/structured-data/intro-structured-data"], ["schema.org: Organization", "https://schema.org/Organization"]] },
  inner: { cat: "entity", goal: "Make inner pages as crawlable and well marked up as the homepage.", resources: [["Google: structured data intro", G + "appearance/structured-data/intro-structured-data"], ["Google: JavaScript SEO basics", G + "crawling-indexing/javascript/javascript-seo-basics"]] },
  canonical: { cat: "entity", goal: "Tell crawlers which URL is the preferred version of each page.", resources: [["Google: canonical URLs", G + "crawling-indexing/consolidate-duplicate-urls"]] },
  sitemap: { cat: "discover", goal: "List your pages in an XML sitemap that crawlers can find.", resources: [["Google: sitemaps", G + "crawling-indexing/sitemaps/overview"]] },
  llms: { cat: "discover", goal: "Give AI tools a short Markdown summary of your site and key pages.", resources: [["llmstxt.org", "https://llmstxt.org/"]] },
  signals: { cat: "discover", goal: "State in robots.txt how your content may be used for search, AI answers and AI training.", resources: [["Content Signals", "https://contentsignals.org/"]] },
};
export const CATEGORIES = { access: "Crawl access", read: "Readability", entity: "Entity & schema", discover: "Discovery" };

function check(id, label, max, points, detail, fix) {
  const p = Math.max(0, Math.min(max, Math.round(points * 10) / 10));
  const m = META[id] || {};
  return { id, label, max, points: p, status: p >= max ? "pass" : p > 0 ? "warn" : "fail", detail, fix: p >= max ? null : fix, cat: m.cat, goal: m.goal, resources: m.resources || [] };
}

async function analyse(input) {
  let raw = String(input || "").trim().toLowerCase();
  if (!raw) throw new Error("Enter a domain to check.");
  if (!/^https?:\/\//.test(raw)) raw = "https://" + raw;
  let start;
  try { start = new URL(raw); } catch { throw new Error("That doesn't look like a valid domain."); }
  const host = start.hostname.replace(/\.$/, "");
  await assertPublicHost(host);

  let home = await tryFetch(`https://${host}/`);
  if (!home || home.status >= 500) home = (await tryFetch(`http://${host}/`)) || home;
  if (!home) throw new Error("We couldn't reach that site. It may be down or blocking automated checks.");

  const finalUrl = new URL(home.url);
  const origin = finalUrl.origin;
  const BOT_UAS = [
    ["OAI-SearchBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)"],
    ["GPTBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.1; +https://openai.com/gptbot)"],
    ["PerplexityBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)"],
    ["ClaudeBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)"],
  ];
  const [robotsRes, llmsRes, ...botRes] = await Promise.all([
    tryFetch(`${origin}/robots.txt`, { timeout: 5000 }),
    tryFetch(`${origin}/llms.txt`, { timeout: 5000 }),
    ...BOT_UAS.map(([, ua]) => tryFetch(`${origin}/`, { timeout: 5000, ua, hops: 2 })),
  ]);
  const mdRes = await tryFetch(`${origin}/`, { timeout: 5000, accept: "text/markdown, text/html;q=0.5" });
  const robotsOk = robotsRes && robotsRes.status === 200 && !/^\s*</.test(robotsRes.text);
  const robots = parseRobots(robotsOk ? robotsRes.text : "");

  const sitemapUrl = robots.sitemaps[0] || `${origin}/sitemap.xml`;
  let smRes = await tryFetch(sitemapUrl, { timeout: 5000 });
  const sitemapOk = smRes && smRes.status === 200 && /<(urlset|sitemapindex)\b/i.test(smRes.text);
  // Sample one inner page from the sitemap (follow one level of sitemap index)
  let innerUrl = null, pageCount = null;
  if (sitemapOk) {
    const locs = (text) => [...text.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].map((m) => decode(m[1]));
    let urls = locs(smRes.text);
    if (/<sitemapindex\b/i.test(smRes.text) && urls.length) {
      const children = urls.filter((u) => !/image|video|news/i.test(u));
      const pick = (children.length ? children : urls).slice(0, 6);
      const got = await Promise.all(pick.map((u) => tryFetch(u, { timeout: 4500 })));
      const lists = got.map((c) => (c && c.status === 200 ? locs(c.text) : null));
      urls = lists.flat().filter(Boolean);
      pageCount = { count: urls.length, atLeast: children.length > pick.length || lists.some((l) => l === null) || got.some((c) => c && c.text.length >= MAX_BYTES - 1000) };
    } else {
      pageCount = { count: urls.length, atLeast: smRes.text.length >= MAX_BYTES - 1000 };
    }
    const sameHost = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") === finalUrl.hostname.replace(/^www\./, "") && x.pathname.length > 1; } catch { return false; } };
    innerUrl = urls.find(sameHost) || null;
  }
  const inner = innerUrl ? await tryFetch(innerUrl, { timeout: 6000 }) : null;

  const html = home.status < 400 ? home.text : "";
  const checks = [];
  const statusOk = home.status >= 200 && home.status < 300;

  // 1. AI and search crawlers in robots.txt (20)
  const blockedSearch = SEARCH_BOTS.filter(([b]) => robotsOk && botBlocked(robots, b));
  const blockedTrain = TRAINING_BOTS.filter(([b]) => robotsOk && botBlocked(robots, b));
  const robotsDown = robotsRes && robotsRes.status >= 500;
  let crawlPts = 19 - blockedSearch.length * 3 - blockedTrain.length * 1;
  if (robotsDown) crawlPts = 0;
  checks.push(check("crawlers", "AI and search crawlers allowed in robots.txt", 19, crawlPts,
    robotsDown ? `robots.txt returns an error (${robotsRes.status}), so crawlers may treat the whole site as blocked.`
      : !robotsOk ? "No robots.txt found, so all crawlers are allowed by default."
      : blockedSearch.length + blockedTrain.length === 0 ? "All 9 crawlers we check for can reach your homepage."
      : `Blocked: ${[...blockedSearch, ...blockedTrain].map(([b]) => b).join(", ")}.`,
    robotsDown ? "Make robots.txt return a 200 (or a 404). A 5xx error tells crawlers to stay away."
      : blockedSearch.length ? `Unblock ${blockedSearch.map(([b]) => b).join(", ")} in robots.txt. These crawlers feed search results and AI answers (ChatGPT search leans on Bing's index), so blocking them keeps you out.`
      : "Blocking training bots is a business choice, but each one you block is a model that learns less about your brand. Review whether that's intentional."));

  // 2. Firewall test: does the server refuse requests that identify as AI bots? (10)
  const refused = (r) => !r || [401, 403, 406, 429, 503].includes(r.status) || (r.status >= 400 && r.status !== 404) ||
    /<title>\s*(just a moment|attention required|access denied|captcha)/i.test(r.text || "");
  const fwBlocked = statusOk ? BOT_UAS.filter((_, i) => refused(botRes[i])).map(([b]) => b) : [];
  const fwPts = statusOk ? 10 - fwBlocked.length * 2.5 : 0;
  checks.push(check("firewall", "Firewall lets AI bots through", 10, fwPts,
    !statusOk ? "We couldn't load the homepage, so we couldn't run this test."
      : fwBlocked.length ? `Your server refused requests that identify as ${fwBlocked.join(", ")}, while a normal request worked.`
      : "Requests identifying as OAI-SearchBot, GPTBot, PerplexityBot and ClaudeBot all got through.",
    !statusOk ? "Fix homepage access first." : "Check your CDN or firewall bot settings (on Cloudflare: Security, then Bots, and the AI crawler setting). robots.txt doesn't matter if the firewall blocks bots first. Real bots are verified by IP, so confirm in your server logs."));

  // 3. Indexable homepage and snippet controls (10)
  const directives = (s) => s.toLowerCase().split(/[,\s]+/).filter(Boolean);
  const metaRobots = (findMeta(html, "name", "robots") && attr(findMeta(html, "name", "robots"), "content")) || "";
  const gbot = (findMeta(html, "name", "googlebot") && attr(findMeta(html, "name", "googlebot"), "content")) || "";
  const xRobots = home.headers.get("x-robots-tag") || "";
  const dirs = directives(`${metaRobots},${gbot},${xRobots}`);
  const noindex = dirs.includes("noindex") || dirs.includes("none");
  const nosnippet = dirs.includes("nosnippet") || dirs.includes("max-snippet:0");
  checks.push(check("indexable", "Homepage indexable, snippets allowed", 10, !statusOk || noindex ? 0 : nosnippet ? 4 : 10,
    !statusOk ? `The homepage returned HTTP ${home.status} to our check.` : noindex ? "The homepage has a noindex directive." : nosnippet ? "The page is indexable but has nosnippet or max-snippet:0." : `HTTP ${home.status}, indexable, snippets allowed.`,
    !statusOk ? "Make sure the homepage returns 200 to bots." : noindex ? "Remove the noindex directive from the homepage." : "nosnippet and max-snippet:0 stop Google from using your text in AI Overviews and AI Mode. Remove them unless you mean to opt out."));

  // 4. Content without JavaScript (12)
  const text = visibleText(html);
  const words = text ? text.split(" ").length : 0;
  checks.push(check("html-content", "Content readable without JavaScript", 12, words >= 300 ? 12 : words >= 150 ? 8 : words >= 60 ? 4 : 0,
    `${words} words of text in the raw HTML of the homepage.`,
    words >= 150 ? "Your homepage is light on text in the HTML. AI systems need enough copy to understand what you do and for whom." : "Most AI crawlers don't run JavaScript. Render the main content on the server (SSR or static HTML) so it's in the page source."));

  // 5. Structured data (12)
  const sd = schemaTypes(html);
  const hasEntity = sd.types.some((t) => ENTITY_TYPES.includes(t));
  const hasContent = sd.types.some((t) => CONTENT_TYPES.includes(t));
  const hasSameAs = /"sameAs"\s*:/.test(html);
  checks.push(check("schema", "Structured data (schema.org)", 12, (sd.types.length && !sd.invalid ? 3 : sd.types.length ? 1 : 0) + (hasEntity ? 3 : 0) + (hasSameAs ? 3 : 0) + (hasContent ? 3 : 0),
    sd.types.length ? `Found: ${sd.types.slice(0, 8).join(", ")}${hasSameAs ? ", with sameAs links" : ", no sameAs links"}${sd.invalid ? `. ${sd.invalid} JSON-LD block${sd.invalid > 1 ? "s" : ""} failed to parse` : ""}.` : "No structured data found on the homepage.",
    !sd.types.length ? "Add JSON-LD with Organization (name, logo, sameAs links) and WebSite. It tells AI systems who you are."
      : sd.invalid ? "Fix the JSON-LD that doesn't parse. Broken schema is ignored."
      : !hasEntity ? "Add an Organization (or LocalBusiness / Person) block with your name, logo and sameAs profile links."
      : !hasSameAs ? "Add sameAs links (LinkedIn, Wikipedia, Crunchbase, social profiles) to your Organization schema. They connect your site to your brand entity."
      : "Add schema that describes your content too: Article, Product, Service, FAQPage or BreadcrumbList."));

  // 6. Inner page sample (5)
  let innerPts = 0, innerDetail = "No sitemap, so we couldn't sample an inner page.";
  if (innerUrl && !inner) innerDetail = `We couldn't load ${innerUrl}.`;
  if (inner) {
    const ih = inner.status < 400 ? inner.text : "";
    const iDirs = directives(`${(findMeta(ih, "name", "robots") && attr(findMeta(ih, "name", "robots"), "content")) || ""},${inner.headers.get("x-robots-tag") || ""}`);
    const iOk = inner.status >= 200 && inner.status < 300 && !iDirs.includes("noindex") && !iDirs.includes("none");
    const iWords = (visibleText(ih).split(" ").filter(Boolean)).length;
    const iSchema = schemaTypes(ih).types.length > 0;
    innerPts = (iOk ? 2 : 0) + (iOk && iWords >= 250 ? 2 : 0) + (iOk && iSchema ? 1 : 0);
    innerDetail = `Sampled ${new URL(inner.url).pathname}: HTTP ${inner.status}${iOk ? "" : " or noindex"}, ${iWords} words, ${iSchema ? "has" : "no"} structured data.`;
  }
  checks.push(check("inner", "Inner page sample", 5, innerPts, innerDetail,
    "Your inner pages matter as much as the homepage. Make sure pages in your sitemap are indexable, have real text in the HTML and carry schema."));

  // 7. Sitemap (6)
  checks.push(check("sitemap", "XML sitemap", 5, sitemapOk ? (robots.sitemaps.length ? 5 : 3) : 0,
    sitemapOk ? (robots.sitemaps.length ? "Sitemap found and listed in robots.txt." : "Sitemap found at /sitemap.xml, but not listed in robots.txt.") : "No XML sitemap found.",
    sitemapOk ? "Add a Sitemap: line to robots.txt so every crawler finds it." : "Publish an XML sitemap and reference it in robots.txt."));

  // 8. Title and description (6)
  const title = decode(((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").replace(/\s+/g, " ").trim());
  const descTag = findMeta(html, "name", "description");
  const desc = descTag ? (attr(descTag, "content") || "").trim() : "";
  const titleOk = title.length >= 10 && title.length <= 65, descOk = desc.length >= 50 && desc.length <= 170;
  checks.push(check("meta", "Title and meta description", 5, (titleOk ? 3 : title ? 1 : 0) + (descOk ? 2 : desc ? 1 : 0),
    `Title: ${title ? `${title.length} characters` : "missing"}. Description: ${desc ? `${desc.length} characters` : "missing"}.`,
    "Keep the title around 10–65 characters and the description around 50–170, both saying clearly what you do and for whom."));

  // 9. Headings (4)
  const h1 = (html.match(/<h1\b/gi) || []).length, h2 = (html.match(/<h2\b/gi) || []).length;
  checks.push(check("headings", "Heading structure", 3, (h1 === 1 ? 2 : h1 > 1 ? 1 : 0) + (h2 >= 2 ? 1 : 0),
    `${h1} H1 and ${h2} H2 heading${h2 === 1 ? "" : "s"} on the homepage.`,
    "Use one H1 that names what you do, and H2s for each section. Clear headings make it easier for AI to pull answers from a page."));

  // 10. Canonical (4)
  const canonTag = (html.match(/<link\b[^>]*>/gi) || []).find((t) => /\brel\s*=\s*["']?canonical/i.test(t));
  const canon = canonTag ? attr(canonTag, "href") : null;
  let canonHostOk = false;
  try { canonHostOk = canon && new URL(canon, origin).hostname.replace(/^www\./, "") === finalUrl.hostname.replace(/^www\./, ""); } catch {}
  checks.push(check("canonical", "Canonical tag", 4, canonHostOk ? 4 : canon ? 1 : 0,
    canon ? `Canonical: ${canon}` : "No canonical tag on the homepage.",
    canon ? "The canonical points to a different domain. Check that's intended." : "Add a self-referencing canonical tag so crawlers know the preferred URL."));

  // 11. llms.txt (3)
  const llmsOk = llmsRes && llmsRes.status === 200 && !/^\s*</.test(llmsRes.text) && /^#\s+\S/m.test(llmsRes.text);
  checks.push(check("llms", "llms.txt file", 3, llmsOk ? 3 : 0,
    llmsOk ? "Found /llms.txt in Markdown format." : "No valid /llms.txt found (it should be Markdown starting with a # title).",
    "Add a short /llms.txt in Markdown: who you are, what you offer and links to your key pages. Support is still limited, but it's cheap to add."));

  // 12. Content Signals in robots.txt (2)
  const sigLine = robotsOk ? (robotsRes.text.match(/^\s*content-signal\s*:\s*(.+)$/im) || [])[1] : null;
  const sig = Object.fromEntries((sigLine || "").split(",").map((x) => x.trim().toLowerCase().split("=").map((y) => y.trim())).filter((a) => a.length === 2));
  const sigBlocksAnswers = sig["ai-input"] === "no" || sig.search === "no";
  checks.push(check("signals", "Content Signals in robots.txt", 2, sigLine ? (sigBlocksAnswers ? 1 : 2) : 0,
    sigLine ? `Found: Content-Signal: ${sigLine.trim()}.` : "No Content-Signal line in robots.txt.",
    sigBlocksAnswers ? "Your signals say no to search or AI input, which asks AI tools not to use your pages in answers. Set search=yes and ai-input=yes unless that's intended."
      : "Add a line like 'Content-Signal: search=yes, ai-input=yes, ai-train=no' under User-agent: * in robots.txt. It tells AI companies how they may use your content. Support is new, so treat it as a bonus."));

  // 13. Markdown for agents (2)
  const mdType = mdRes ? (mdRes.headers.get("content-type") || "") : "";
  const mdServed = mdRes && mdRes.status === 200 && /text\/(markdown|x-markdown)/i.test(mdType);
  const mdAlt = /<link\b[^>]*rel\s*=\s*["']?alternate[^>]*type\s*=\s*["']?text\/markdown/i.test(html) || /<link\b[^>]*type\s*=\s*["']?text\/markdown[^>]*rel\s*=\s*["']?alternate/i.test(html);
  checks.push(check("markdown", "Markdown version for AI agents", 2, mdServed ? 2 : mdAlt ? 1 : 0,
    mdServed ? "Your server returns Markdown when an agent asks for it." : mdAlt ? "Your page links to a Markdown version, but the server doesn't return Markdown on request." : "No Markdown version offered to AI agents.",
    "Serve a Markdown version of pages when a request sends 'Accept: text/markdown' (some CDNs, including Cloudflare, can do this for you), or link one with <link rel=\"alternate\" type=\"text/markdown\">. Early standard, so it carries little weight."));

  const bots = [...SEARCH_BOTS, ...TRAINING_BOTS].map(([b, name]) => ({ bot: b, name, search: SEARCH_BOTS.some(([s]) => s === b),
    blocked: robotsDown || (robotsOk && botBlocked(robots, b)) || fwBlocked.includes(b), via: fwBlocked.includes(b) ? "firewall" : (robotsOk && botBlocked(robots, b)) ? "robots.txt" : null }));
  const score = Math.round(checks.reduce((s, c) => s + c.points, 0));
  const fixes = checks.filter((c) => c.fix).sort((a, b) => (b.max - b.points) - (a.max - a.points)).map((c) => c.id);
  const categories = Object.entries(CATEGORIES).map(([id, label]) => {
    const cs = checks.filter((c) => c.cat === id);
    const pts = cs.reduce((a, c) => a + c.points, 0), max = cs.reduce((a, c) => a + c.max, 0);
    return { id, label, points: Math.round(pts * 10) / 10, max, pct: max ? Math.round((pts / max) * 100) : 0 };
  });
  const pagesChecked = inner ? 2 : 1;
  return { domain: finalUrl.hostname, url: finalUrl.toString(), score, maxAuto: MAX_AUTO, checks, fixes, bots, categories, pageCount, pagesChecked, checkedAt: new Date().toISOString() };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  if (await rateLimited(req, "check", 12, 60)) return res.status(429).json({ error: "Too many checks in a short time. Try again in a minute." });
  try {
    const result = await analyse(req.query.url);
    const country = req.headers["x-vercel-ip-country"] || "unknown";
    await Promise.all([notify({
      subject: `AI check: ${result.domain} scored ${result.score}/100 (max ${MAX_AUTO})`,
      rows: [["Domain", result.domain], ["Score", `${result.score}/100`], ["Country", country], ["Top fix", (result.checks.find((c) => c.id === result.fixes[0]) || {}).label || "none"], ["Pages in sitemap", result.pageCount ? `${result.pageCount.count}${result.pageCount.atLeast ? "+" : ""}` : "no sitemap"], ["Checks not passed", String(result.checks.filter((c) => c.status !== "pass").length)], ["Time", result.checkedAt], ["Re-run", `https://stefantasevski.com/ai-visibility-tool/?d=${encodeURIComponent(result.domain)}`]],
    }), pipeline([
      ["LPUSH", "ai:checks", JSON.stringify({ domain: result.domain, score: result.score, country: req.headers["x-vercel-ip-country"] || null, ts: result.checkedAt })],
      ["LTRIM", "ai:checks", "0", "9999"],
      ["ZINCRBY", "ai:domains", "1", result.domain],
    ])]);
    return res.status(200).json(result);
  } catch (e) {
    return res.status(400).json({ error: e && e.message && e.message.length < 140 ? e.message : "Something went wrong checking that site." });
  }
}
