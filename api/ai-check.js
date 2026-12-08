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
async function safeFetch(url, { hops = 4, timeout = 7000 } = {}) {
  let current = new URL(url);
  for (let i = 0; i <= hops; i++) {
    if (!/^https?:$/.test(current.protocol) || (current.port && !["80", "443"].includes(current.port))) throw new Error("Blocked URL");
    await assertPublicHost(current.hostname);
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.8" },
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
const SEARCH_BOTS = [["OAI-SearchBot", "ChatGPT search"], ["PerplexityBot", "Perplexity"], ["Claude-SearchBot", "Claude search"]];
const TRAINING_BOTS = [["GPTBot", "OpenAI training"], ["ClaudeBot", "Anthropic training"], ["Google-Extended", "Gemini"], ["Applebot-Extended", "Apple Intelligence"]];
const ENTITY_TYPES = ["Organization", "Corporation", "LocalBusiness", "Person", "WebSite", "Store", "OnlineStore", "ProfessionalService", "NewsMediaOrganization"];
const CONTENT_TYPES = ["FAQPage", "Article", "BlogPosting", "NewsArticle", "Product", "BreadcrumbList", "Service", "HowTo", "Review", "AggregateRating", "Offer", "ItemList", "VideoObject", "Recipe", "Event", "SoftwareApplication"];

function check(id, label, max, points, detail, fix) {
  const p = Math.max(0, Math.min(max, Math.round(points * 10) / 10));
  return { id, label, max, points: p, status: p >= max ? "pass" : p > 0 ? "warn" : "fail", detail, fix: p >= max ? null : fix };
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
  const [robotsRes, llmsRes] = await Promise.all([
    tryFetch(`${origin}/robots.txt`, { timeout: 5000 }),
    tryFetch(`${origin}/llms.txt`, { timeout: 5000 }),
  ]);
  const robotsOk = robotsRes && robotsRes.status === 200 && !/^\s*</.test(robotsRes.text);
  const robots = parseRobots(robotsOk ? robotsRes.text : "");

  const sitemapUrl = robots.sitemaps[0] || `${origin}/sitemap.xml`;
  const smRes = await tryFetch(sitemapUrl, { timeout: 5000 });
  const sitemapOk = smRes && smRes.status === 200 && /<(urlset|sitemapindex)\b/i.test(smRes.text);

  const html = home.status < 400 ? home.text : "";
  const checks = [];

  // 1. AI crawler access (25)
  const blockedSearch = SEARCH_BOTS.filter(([b]) => robotsOk && botBlocked(robots, b));
  const blockedTrain = TRAINING_BOTS.filter(([b]) => robotsOk && botBlocked(robots, b));
  const robotsDown = robotsRes && robotsRes.status >= 500;
  let crawlPts = 25 - blockedSearch.length * 5 - blockedTrain.length * 2.5;
  if (robotsDown) crawlPts = 0;
  const bots = [...SEARCH_BOTS, ...TRAINING_BOTS].map(([b, name]) => ({ bot: b, name, search: SEARCH_BOTS.some(([s]) => s === b), blocked: robotsDown || (robotsOk && botBlocked(robots, b)) }));
  checks.push(check("crawlers", "AI crawlers allowed in robots.txt", 25, crawlPts,
    robotsDown ? `robots.txt returns an error (${robotsRes.status}), so crawlers may treat the whole site as blocked.`
      : !robotsOk ? "No robots.txt found, so all crawlers are allowed by default."
      : blockedSearch.length + blockedTrain.length === 0 ? "All the AI crawlers we check for can reach your homepage."
      : `Blocked: ${[...blockedSearch, ...blockedTrain].map(([b]) => b).join(", ")}.`,
    robotsDown ? "Make robots.txt return a 200 (or a 404). A 5xx error tells crawlers to stay away."
      : blockedSearch.length ? `Unblock ${blockedSearch.map(([b]) => b).join(", ")} in robots.txt. These bots fetch pages for AI answers, so blocking them keeps you out of those answers.`
      : "Blocking training bots is a business choice, but each one you block is a model that learns less about your brand. Review whether that's intentional."));

  // 2. Indexable homepage (10)
  const metaRobots = (findMeta(html, "name", "robots") && attr(findMeta(html, "name", "robots"), "content")) || "";
  const xRobots = home.headers.get("x-robots-tag") || "";
  const noindex = /noindex|none/i.test(metaRobots + " " + xRobots);
  const statusOk = home.status >= 200 && home.status < 300;
  checks.push(check("indexable", "Homepage loads and can be indexed", 10, statusOk && !noindex ? 10 : 0,
    !statusOk ? `The homepage returned HTTP ${home.status} to our check.` : noindex ? "The homepage has a noindex directive." : `HTTP ${home.status}, no noindex.`,
    !statusOk ? "Make sure the homepage returns 200 to bots. Some firewalls block crawlers, which also blocks AI search." : "Remove the noindex directive from the homepage."));

  // 3. Content without JavaScript (15)
  const text = visibleText(html);
  const words = text ? text.split(" ").length : 0;
  checks.push(check("html-content", "Content readable without JavaScript", 15, words >= 250 ? 15 : words >= 80 ? 8 : 0,
    `${words} words of text in the raw HTML.`,
    "Most AI crawlers don't run JavaScript. Render the main content on the server (SSR or static HTML) so it's in the page source."));

  // 4. Structured data (15)
  const sd = schemaTypes(html);
  const hasEntity = sd.types.some((t) => ENTITY_TYPES.includes(t));
  const hasContent = sd.types.some((t) => CONTENT_TYPES.includes(t));
  checks.push(check("schema", "Structured data (schema.org)", 15, (sd.types.length ? 5 : 0) + (hasEntity ? 5 : 0) + (hasContent ? 5 : 0),
    sd.types.length ? `Found: ${sd.types.slice(0, 8).join(", ")}${sd.invalid ? ` (${sd.invalid} JSON-LD block${sd.invalid > 1 ? "s" : ""} failed to parse)` : ""}.` : "No structured data found on the homepage.",
    !sd.types.length ? "Add JSON-LD with Organization (name, logo, sameAs links) and WebSite. It tells AI systems who you are."
      : !hasEntity ? "Add an Organization (or LocalBusiness / Person) block with your name, logo and sameAs profile links."
      : "Add schema that describes your content too: Article, Product, Service, FAQPage or BreadcrumbList."));

  // 5. llms.txt (5)
  const llmsOk = llmsRes && llmsRes.status === 200 && !/^\s*</.test(llmsRes.text) && llmsRes.text.trim().length > 20;
  checks.push(check("llms", "llms.txt file", 5, llmsOk ? 5 : 0,
    llmsOk ? "Found /llms.txt." : "No /llms.txt found.",
    "Add a short /llms.txt in Markdown: who you are, what you offer and links to your key pages. Support is still limited, but it's cheap to add."));

  // 6. Sitemap (10)
  checks.push(check("sitemap", "XML sitemap", 10, sitemapOk ? (robots.sitemaps.length ? 10 : 7) : 0,
    sitemapOk ? (robots.sitemaps.length ? "Sitemap found and listed in robots.txt." : "Sitemap found at /sitemap.xml, but not listed in robots.txt.") : "No XML sitemap found.",
    sitemapOk ? "Add a Sitemap: line to robots.txt so every crawler finds it." : "Publish an XML sitemap and reference it in robots.txt."));

  // 7. Title and description (10)
  const title = decode(((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").replace(/\s+/g, " ").trim());
  const descTag = findMeta(html, "name", "description");
  const desc = descTag ? (attr(descTag, "content") || "").trim() : "";
  const titleOk = title.length >= 10 && title.length <= 65, descOk = desc.length >= 50 && desc.length <= 170;
  checks.push(check("meta", "Title and meta description", 10, (titleOk ? 5 : title ? 2 : 0) + (descOk ? 5 : desc ? 2 : 0),
    `Title: ${title ? `${title.length} characters` : "missing"}. Description: ${desc ? `${desc.length} characters` : "missing"}.`,
    "Keep the title around 10–65 characters and the description around 50–170, both saying clearly what you do and for whom."));

  // 8. Headings (5)
  const h1 = (html.match(/<h1\b/gi) || []).length, h2 = (html.match(/<h2\b/gi) || []).length;
  checks.push(check("headings", "Heading structure", 5, (h1 === 1 ? 3 : h1 > 1 ? 1 : 0) + (h2 ? 2 : 0),
    `${h1} H1 and ${h2} H2 heading${h2 === 1 ? "" : "s"} on the homepage.`,
    "Use one H1 that names what you do, and H2s for each section. Clear headings make it easier for AI to pull answers from a page."));

  // 9. Canonical (5)
  const canonTag = (html.match(/<link\b[^>]*>/gi) || []).find((t) => /\brel\s*=\s*["']?canonical/i.test(t));
  const canon = canonTag ? attr(canonTag, "href") : null;
  let canonHostOk = false;
  try { canonHostOk = canon && new URL(canon, origin).hostname.replace(/^www\./, "") === finalUrl.hostname.replace(/^www\./, ""); } catch {}
  checks.push(check("canonical", "Canonical tag", 5, canonHostOk ? 5 : canon ? 2 : 0,
    canon ? `Canonical: ${canon}` : "No canonical tag on the homepage.",
    canon ? "The canonical points to a different domain. Check that's intended." : "Add a self-referencing canonical tag so crawlers know the preferred URL."));

  const score = Math.round(checks.reduce((s, c) => s + c.points, 0));
  const fixes = checks.filter((c) => c.fix).sort((a, b) => (b.max - b.points) - (a.max - a.points)).map((c) => c.id);
  return { domain: finalUrl.hostname, url: finalUrl.toString(), score, checks, fixes, bots, checkedAt: new Date().toISOString() };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  if (await rateLimited(req, "check", 12, 60)) return res.status(429).json({ error: "Too many checks in a short time. Try again in a minute." });
  try {
    const result = await analyse(req.query.url);
    const country = req.headers["x-vercel-ip-country"] || "unknown";
    await Promise.all([notify({
      subject: `AI check: ${result.domain} scored ${result.score}/100`,
      rows: [["Domain", result.domain], ["Score", `${result.score}/100`], ["Country", country], ["Top fix", (result.checks.find((c) => c.id === result.fixes[0]) || {}).label || "none"], ["Time", result.checkedAt], ["Re-run", `https://stefantasevski.com/ai-visibility-tool/?d=${encodeURIComponent(result.domain)}`]],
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
