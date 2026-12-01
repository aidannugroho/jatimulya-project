import { json, nowIso, igGraph, requireInternal } from "../../lib/marketing.js";
import { requireAdmin } from "../../lib/admin.js";

function countFrom(data, names) {
  for (const name of names) {
    if (data && typeof data[name] === "number") return data[name];
  }
  return 0;
}

async function readMediaMetrics(env, mediaId) {
  try {
    const response = await igGraph(env, `/${mediaId}/insights?metric=reach,likes,comments,saved,shares`);
    const values = {};
    for (const item of response?.data || []) values[item.name] = Number(item.values?.[0]?.value || 0);
    if (Object.keys(values).length) {
      return {
        reach: countFrom(values, ["reach"]),
        likes: countFrom(values, ["likes"]),
        comments: countFrom(values, ["comments"]),
        saves: countFrom(values, ["saved", "saves"]),
        shares: countFrom(values, ["shares"]),
      };
    }
  } catch {
    // Fallback untuk tipe media yang tidak mendukung insights lengkap.
  }
  const basic = await igGraph(env, `/${mediaId}?fields=like_count,comments_count`);
  return {
    reach: 0,
    likes: Number(basic?.like_count || 0),
    comments: Number(basic?.comments_count || 0),
    saves: 0,
    shares: 0,
  };
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const guard = await requireAdmin(env, request);
  if (guard.response) return guard.response;
  const week = Number(new URL(request.url).searchParams.get("week") || 0);
  const params = week > 0 ? [week] : [];
  const where = week > 0 ? "WHERE p.week = ?" : "";
  const result = await env.JR_LEADS_DB.prepare(
    `SELECT p.slot_id, p.week, p.day, p.kind, m.metric_date, m.reach, m.likes, m.comments, m.saves, m.shares, m.profile_visits
     FROM ig_posts p LEFT JOIN ig_metrics m ON m.post_id = p.slot_id
     ${where}
     ORDER BY p.week ASC, m.metric_date DESC`
  ).bind(...params).all();
  return json({ ok: true, metrics: result.results || [] });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const guard = await requireInternal(env, request);
  if (guard.response) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const week = Number(body.week || 0);
  const params = week > 0 ? [week] : [];
  const where = week > 0 ? "AND week = ?" : "";
  const posts = await env.JR_LEADS_DB.prepare(
    `SELECT slot_id, ig_media_id FROM ig_posts WHERE status = 'published' AND ig_media_id IS NOT NULL AND ig_media_id <> '' ${where}`
  ).bind(...params).all();
  const rows = posts.results || [];
  const metricDate = nowIso().slice(0, 10);
  const result = { ok: true, synced: 0, skipped: 0, errors: [], metricDate };

  for (const post of rows.slice(0, 25)) {
    try {
      const metrics = await readMediaMetrics(env, post.ig_media_id);
      await env.JR_LEADS_DB.prepare(
        `INSERT INTO ig_metrics (post_id, metric_date, reach, likes, comments, saves, shares, profile_visits, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
         ON CONFLICT(post_id, metric_date) DO UPDATE SET
           reach = excluded.reach, likes = excluded.likes, comments = excluded.comments,
           saves = excluded.saves, shares = excluded.shares, updated_at = excluded.updated_at`
      ).bind(post.slot_id, metricDate, metrics.reach, metrics.likes, metrics.comments, metrics.saves, metrics.shares, nowIso()).run();
      result.synced += 1;
    } catch (error) {
      result.errors.push({ slot_id: post.slot_id, error: String(error?.message || error).slice(0, 300) });
    }
  }
  result.skipped = rows.length - result.synced;
  return json(result);
}
