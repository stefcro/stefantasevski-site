// Tiny Upstash Redis client over the REST API (no dependency).
// Works with the env vars the Vercel Marketplace Upstash integration adds
// (KV_REST_API_URL / KV_REST_API_TOKEN) or Upstash's own names.
import crypto from "node:crypto";

// Finds the REST URL/token whatever prefix the integration used (KV_, STORAGE_, custom...).
function findEnv(suffix, preferred) {
  for (const k of preferred) if (process.env[k]) return process.env[k];
  const k = Object.keys(process.env).find((n) => n.endsWith(suffix) && !n.includes("READ_ONLY"));
  return k ? process.env[k] : undefined;
}
const URL_ = findEnv("_REST_API_URL", ["KV_REST_API_URL", "STORAGE_REST_API_URL", "UPSTASH_REDIS_REST_URL"]) || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = findEnv("_REST_API_TOKEN", ["KV_REST_API_TOKEN", "STORAGE_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN"]) || process.env.UPSTASH_REDIS_REST_TOKEN;

export const storeEnabled = Boolean(URL_ && TOKEN);

// Runs several Redis commands in one request. Returns null if storage is off or fails.
export async function pipeline(commands) {
  if (!storeEnabled) return null;
  try {
    const r = await fetch(`${URL_}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// Visitor IP, hashed so raw IPs are never stored.
export function ipHash(req) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  return crypto.createHash("sha256").update(ip + (process.env.IP_SALT || "ai-visibility")).digest("hex").slice(0, 16);
}

// Fixed-window rate limit. Allows the request when storage is off.
export async function rateLimited(req, name, limit, windowSec) {
  if (!storeEnabled) return false;
  const key = `rl:${name}:${ipHash(req)}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  const res = await pipeline([["INCR", key], ["EXPIRE", key, String(windowSec * 2)]]);
  const n = res && res[0] && Number(res[0].result);
  return Number.isFinite(n) && n > limit;
}
