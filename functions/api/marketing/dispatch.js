import { json, nowIso, igGraph, signedAssetUrl, assertDispatchSecret } from "../../lib/marketing.js";

const MAX_PER_DAY = 25;
const MAX_ATTEMPTS = 3;
const LOCK_TTL = 15 * 60;

function isImage(key) {
  return /\.(png|jpe?g|webp)$/i.test(String(key || ""));
}

function carouselKeys(mediaKey) {
  const base = String(mediaKey || "").replace(/\.(png|jpe?g|webp)$/i, "");
  return Array.from({ length: 5 }, (_, i) => `${base}-${i + 1}.png`);
}

async function createContainer(env, fields) {
  const form = new URLSearchParams(fields);
  form.set("access_token", String(env.IG_ACCESS_TOKEN || ""));
  const created = await igGraph(env, `/${env.IG_USER_ID}/media`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  if (!created?.id) throw new Error("Container ID tidak diterima");
  return String(created.id);
}

async function createCarousel(env, post, caption) {
  const cacheKey = `publish:carousel:${post.slot_id}`;
  let children = [];
  try {
    children = JSON.parse((await env.JR_ADMIN_KV.get(cacheKey)) || "[]");
  } catch {
    children = [];
  }
  if (!Array.isArray(children) || children.length !== 5) {
    children = [];
    for (const key of carouselKeys(post.media_key)) {
      const imageUrl = await signedAssetUrl(env, key);
      children.push(await createContainer(env, { media_type: "IMAGE", image_url: imageUrl }));
    }
    await env.JR_ADMIN_KV.put(cacheKey, JSON.stringify(children), { expirationTtl: 60 * 60 * 6 });
  }
  return createContainer(env, {
    media_type: "CAROUSEL",
    children: JSON.stringify(children),
    caption,
  });
}

async function publishCount(env) {
  const key = `publish:count:${new Date().toISOString().slice(0, 10)}`;
  const raw = await env.JR_ADMIN_KV.get(key);
  return raw ? Number(raw) || 0 : 0;
}

async function bumpPublishCount(env) {
  const key = `publish:count:${new Date().toISOString().slice(0, 10)}`;
  const value = (await publishCount(env)) + 1;
  await env.JR_ADMIN_KV.put(key, String(value), { expirationTtl: 60 * 60 * 36 });
  return value;
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const denied = assertDispatchSecret(env, request);
  if (denied) return denied;

  const now = nowIso();
  const due = await env.JR_LEADS_DB.prepare(
    "SELECT * FROM ig_posts WHERE status = 'approved' AND scheduled_at <= ? ORDER BY scheduled_at ASC LIMIT 20"
  ).bind(now).all();
  const posts = due.results || [];
  const result = { processed: 0, published: 0, skipped: 0, failed: 0, errors: [] };
  let count = await publishCount(env);

  for (const post of posts) {
    if (count >= MAX_PER_DAY) {
      result.skipped += 1;
      continue;
    }
    if (Number(post.attempts || 0) >= MAX_ATTEMPTS) {
      await env.JR_LEADS_DB.prepare(
        "UPDATE ig_posts SET status = 'failed', last_error = 'Melebihi 3 percobaan' WHERE slot_id = ?"
      ).bind(post.slot_id).run();
      result.failed += 1;
      continue;
    }
    const lockKey = `publish:lock:${post.slot_id}`;
    const existingLock = await env.JR_ADMIN_KV.get(lockKey);
    if (existingLock) {
      result.skipped += 1;
      continue;
    }
    await env.JR_ADMIN_KV.put(lockKey, now, { expirationTtl: LOCK_TTL });
    result.processed += 1;

    try {
      if (!post.ig_container_id) {
        if (!post.media_key) throw new Error("media_key kosong");
        const caption = String(post.caption || "").slice(0, 2200);
        let containerId;
        if (post.format === "carousel") {
          containerId = await createCarousel(env, post, caption);
        } else {
          const mediaUrl = await signedAssetUrl(env, post.media_key);
          containerId = await createContainer(env, isImage(post.media_key)
            ? { media_type: "IMAGE", image_url: mediaUrl, caption }
            : { media_type: "REELS", video_url: mediaUrl, caption });
        }
        await env.JR_LEADS_DB.prepare(
          "UPDATE ig_posts SET ig_container_id = ?, attempts = attempts + 1, last_error = NULL WHERE slot_id = ?"
        ).bind(containerId, post.slot_id).run();
        result.skipped += 1;
        continue;
      }

      const status = await igGraph(env, `/${post.ig_container_id}?fields=status_code`);
      const code = String(status?.status_code || "");
      if (code === "FINISHED") {
        const form = new URLSearchParams({
          creation_id: String(post.ig_container_id),
          access_token: String(env.IG_ACCESS_TOKEN || ""),
        });
        const published = await igGraph(env, `/${env.IG_USER_ID}/media_publish`, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: form.toString(),
        });
        const mediaId = published?.id ? String(published.id) : "";
        await env.JR_LEADS_DB.prepare(
          "UPDATE ig_posts SET status = 'published', ig_media_id = ?, published_at = ?, last_error = NULL WHERE slot_id = ?"
        ).bind(mediaId, now, post.slot_id).run();
        count = await bumpPublishCount(env);
        result.published += 1;
      } else if (code === "ERROR") {
        const errorStatus = await igGraph(env, `/${post.ig_container_id}?fields=status,error_message`).catch(() => ({}));
        await env.JR_LEADS_DB.prepare(
          "UPDATE ig_posts SET status = 'failed', last_error = ?, attempts = attempts + 1 WHERE slot_id = ?"
        ).bind(String(errorStatus.error_message || "Container ERROR"), post.slot_id).run();
        result.failed += 1;
      } else {
        result.skipped += 1;
      }
    } catch (error) {
      const message = String(error?.message || error).slice(0, 500);
      await env.JR_LEADS_DB.prepare(
        "UPDATE ig_posts SET last_error = ?, attempts = attempts + 1, status = CASE WHEN attempts + 1 >= ? THEN 'failed' ELSE status END WHERE slot_id = ?"
      ).bind(message, MAX_ATTEMPTS, post.slot_id).run();
      result.failed += 1;
      result.errors.push({ slot_id: post.slot_id, error: message });
    } finally {
      await env.JR_ADMIN_KV.delete(lockKey);
    }
  }

  return json({ ok: true, ...result, checkedAt: now });
}
