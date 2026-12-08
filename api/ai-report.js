// Stores an email request for the full AI visibility report.
import { pipeline, rateLimited, storeEnabled } from "./_lib/store.js";
import { notify } from "./_lib/notify.js";

async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (await rateLimited(req, "report", 5, 600)) return res.status(429).json({ error: "Too many requests. Try again later." });
  const body = await readJson(req);
  const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
  const domain = String(body.domain || "").trim().toLowerCase().slice(0, 253);
  const score = Number.isFinite(+body.score) ? Math.max(0, Math.min(100, Math.round(+body.score))) : null;
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (!/^[a-z0-9.-]+\.[a-z]{2,63}$/.test(domain)) return res.status(400).json({ error: "Run a check first." });
  const lead = { email, domain, score, wantsHelp: Boolean(body.wantsHelp), country: req.headers["x-vercel-ip-country"] || null, ts: new Date().toISOString() };
  const [saved, mailed] = await Promise.all([
    pipeline([["LPUSH", "ai:leads", JSON.stringify(lead)], ["LTRIM", "ai:leads", "0", "9999"]]),
    notify({
      subject: `${lead.wantsHelp ? "🔥 Wants help: " : "New lead: "}${email} (${domain}, ${score ?? "?"}/100)`,
      rows: [["Email", email], ["Domain", domain], ["Score", `${score ?? "?"}/100`], ["Wants your help", lead.wantsHelp ? "Yes" : "No"], ["Country", lead.country || "unknown"], ["Time", lead.ts], ["Their result", `https://stefantasevski.com/ai-visibility-tool/?d=${encodeURIComponent(domain)}`]],
      replyTo: email,
    }),
  ]);
  if (!saved && !mailed) console.warn("ai-report: lead not stored", storeEnabled ? "(store error)" : "(no store configured)", domain);
  return res.status(200).json({ ok: true });
}
