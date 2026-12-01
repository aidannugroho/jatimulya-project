import { json, verifyAssetToken } from "../../../lib/marketing.js";

export async function onRequestGet(context) {
  const { env, params, request } = context;
  const key = decodeURIComponent(params.key || "");
  if (!key || key.includes("..")) return json({ ok: false, error: "Invalid key" }, 400);

  const url = new URL(request.url);
  const exp = url.searchParams.get("exp");
  const sig = url.searchParams.get("sig");
  let valid = false;
  try {
    valid = await verifyAssetToken(key, exp, sig, env.MARKETING_DISPATCH_SECRET);
  } catch {
    valid = false;
  }
  if (!valid) return json({ ok: false, error: "Forbidden" }, 403);

  if (!env.JR_MARKETING_ASSETS) return json({ ok: false, error: "Asset storage belum dikonfigurasi" }, 503);
  const object = await env.JR_MARKETING_ASSETS.get(key);
  if (!object) return json({ ok: false, error: "Not found" }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=3600");
  headers.set("x-robots-tag", "noindex, nofollow");
  headers.set("content-security-policy", "default-src 'none'; sandbox");
  return new Response(object.body, { headers });
}
