// Reports whether storage and email are configured (never returns secrets).
import { pipeline, storeEnabled } from "./_lib/store.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ping = storeEnabled ? await pipeline([["PING"]]) : null;
  res.status(200).json({
    store: storeEnabled ? (ping && ping[0] && ping[0].result === "PONG" ? "connected" : "configured, not responding") : "not configured",
    email: process.env.RESEND_API_KEY ? "configured" : "not configured",
  });
}
