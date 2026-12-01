import { json as adminJson, requireAdmin } from "./admin.js";

export const json = adminJson;

export function nowIso() {
  return new Date().toISOString();
}

function requireSecret(env, name) {
  const value = env[name];
  if (!value) throw new Error(`${name} belum dikonfigurasi`);
  return String(value);
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signAssetToken(key, secret, ttlSeconds = 86400) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = await hmac(secret, `${key}.${exp}`);
  return { exp, sig };
}

export async function verifyAssetToken(key, exp, sig, secret) {
  const expires = Number(exp);
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false;
  if (!/^[0-9a-f]{64}$/i.test(String(sig || ""))) return false;
  return safeEqual(String(sig).toLowerCase(), await hmac(secret, `${key}.${expires}`));
}

export async function signedAssetUrl(env, key) {
  const secret = requireSecret(env, "MARKETING_DISPATCH_SECRET");
  const { exp, sig } = await signAssetToken(key, secret);
  const host = String(env.ALLOWED_HOST || "jatimulya-project.pages.dev").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `https://${host}/api/marketing/asset/${encodeURIComponent(key)}?exp=${exp}&sig=${sig}`;
}

export async function igGraph(env, path, options = {}) {
  const token = requireSecret(env, "IG_ACCESS_TOKEN");
  const base = "https://graph.instagram.com";
  const url = path.startsWith("http") ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`;
  const separator = url.includes("?") ? "&" : "?";
  const finalUrl = options.noToken ? url : `${url}${separator}access_token=${encodeURIComponent(token)}`;
  const response = await fetch(finalUrl, {
    method: options.method || "GET",
    headers: Object.assign({ accept: "application/json" }, options.headers || {}),
    body: options.body,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = { raw: await response.text().catch(() => "") };
  }
  if (!response.ok || (data && data.error)) {
    const message = data?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Instagram API: ${message}`);
  }
  return data;
}

export function isDispatchRequest(env, request) {
  const expected = env.MARKETING_DISPATCH_SECRET;
  if (!expected) return false;
  const provided = request.headers.get("x-marketing-secret") || "";
  return safeEqual(provided, String(expected));
}

export function assertDispatchSecret(env, request) {
  if (!isDispatchRequest(env, request)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }
  return null;
}

export async function requireInternal(env, request) {
  const guard = await requireAdmin(env, request);
  if (!guard.response) return guard;
  if (isDispatchRequest(env, request)) return { session: null };
  return { response: json({ ok: false, error: "Sesi berakhir. Silakan login ulang." }, 401) };
}
