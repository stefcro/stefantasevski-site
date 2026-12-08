// Email notifications via Resend (https://resend.com). Needs RESEND_API_KEY in Vercel.
// Without a verified domain, Resend only delivers to the email the account was created with.
const KEY = process.env.RESEND_API_KEY;
const TO = process.env.NOTIFY_EMAIL || "stefan.tasevski@gmail.com";
const FROM = process.env.NOTIFY_FROM || "AI Visibility Tool <onboarding@resend.dev>";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function notify({ subject, rows, replyTo }) {
  if (!KEY) return false;
  const html = `<table style="font:15px/1.5 -apple-system,Segoe UI,sans-serif;border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#777">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`)
    .join("")}</table>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [TO], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) console.warn("notify failed", r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) {
    console.warn("notify error", e && e.message);
    return false;
  }
}
