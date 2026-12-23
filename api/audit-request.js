// Lead form: audit / AI visibility review (tool page), free AI SEO roadmap and consulting requests (AI SEO pages).
import { pipeline, rateLimited } from "./_lib/store.js";
import { notify } from "./_lib/notify.js";

const TYPES = { audit: "Technical SEO audit", review: "AI visibility review (last 8 points)", both: "Both", roadmap: "Free AI SEO Roadmap", consulting: "AI SEO consulting" };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (await rateLimited(req, "audit", 5, 600)) return res.status(429).json({ error: "Too many requests. Try again later." });
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b && typeof b === "object" ? b : {};
  if (b.company_url) return res.status(200).json({ ok: true }); // honeypot: bots fill hidden fields
  const s = (v, n) => String(v ?? "").trim().slice(0, n);
  const name = s(b.name, 100), email = s(b.email, 200).toLowerCase(), website = s(b.website, 253).toLowerCase();
  const message = s(b.message, 2000), type = TYPES[b.type] ? b.type : "audit";
  const score = Number.isFinite(+b.score) && b.score !== "" && b.score !== null ? Math.max(0, Math.min(100, Math.round(+b.score))) : null;
  if (!name) return res.status(400).json({ error: "Enter your name." });
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (!/^(https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,63}(\/.*)?$/i.test(website)) return res.status(400).json({ error: "Enter your website, for example yoursite.com." });
  const lead = { name, email, website, type, message, score, country: req.headers["x-vercel-ip-country"] || null, ts: new Date().toISOString() };
  const [mailed, saved] = await Promise.all([
    notify({
      subject: `🔥 ${type === "roadmap" ? "Roadmap request" : type === "consulting" ? "Consulting enquiry" : "Audit request"}: ${website} (${TYPES[type]})`,
      rows: [["Name", name], ["Email", email], ["Website", website], ["Wants", TYPES[type]], ["Tool score", score === null ? "not checked" : `${score}/100`], ["Message", message || "none"], ["Country", lead.country || "unknown"], ["Time", lead.ts]],
      replyTo: email,
    }),
    pipeline([["LPUSH", "ai:audits", JSON.stringify(lead)], ["LTRIM", "ai:audits", "0", "9999"]]),
  ]);
  if (!mailed && !saved) {
    console.error("audit-request: not delivered", website);
    return res.status(502).json({ error: "Sorry, that didn't go through. Email me at stefan.tasevski@gmail.com instead." });
  }
  return res.status(200).json({ ok: true });
}
