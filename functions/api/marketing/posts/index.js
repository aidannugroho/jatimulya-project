import { json, nowIso, requireInternal } from "../../../lib/marketing.js";
import { requireAdmin } from "../../../lib/admin.js";

const MEDIA_KEY = /^marketing\/\d{4}\/w\d+-[a-z0-9-]+\.(mp4|png|jpg|jpeg|webp)$/i;

export async function onRequestGet(context) {
  const { env, request } = context;
  const guard = await requireAdmin(env, request);
  if (guard.response) return guard.response;

  const url = new URL(request.url);
  const week = Number(url.searchParams.get("week") || 0);
  const status = url.searchParams.get("status") || "";
  const clauses = [];
  const params = [];
  if (week > 0) {
    clauses.push("week = ?");
    params.push(week);
  }
  if (status) {
    clauses.push("status = ?");
    params.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const result = await env.JR_LEADS_DB.prepare(
    `SELECT * FROM ig_posts ${where} ORDER BY week ASC, CASE day WHEN 'Senin' THEN 1 WHEN 'Rabu' THEN 2 WHEN 'Kamis' THEN 3 WHEN 'Jumat' THEN 4 WHEN 'Sabtu' THEN 5 ELSE 6 END ASC`
  ).bind(...params).all();
  return json({ ok: true, posts: result.results || [] });
}

async function applyTrends(env, week) {
  const approved = await env.JR_LEADS_DB.prepare(
    "SELECT * FROM trend_topics WHERE week = ? AND status = 'approved'"
  ).bind(week).all();
  const topics = approved.results || [];
  const bySlot = {};
  for (const topic of topics) {
    if (!bySlot[topic.slot]) bySlot[topic.slot] = topic;
  }
  const hook = bySlot.trend_1;
  const format = bySlot.trend_2;
  if (!hook || !format) {
    return json({ ok: false, error: "Setujui 1 tren hook dan 1 tren format untuk minggu ini." }, 409);
  }
  if (hook.angle !== "hook" || format.angle !== "format") {
    return json({ ok: false, error: "Slot tren tidak sesuai: trend_1 = hook, trend_2 = format." }, 409);
  }
  const captions = {
    rabu: `Tren pekan ini: ${hook.topic}. Ini versi Jatimulya Residence. Ikuti untuk ide hunian berikutnya.`,
    jumat: `Format tren ${format.topic} dipakai untuk cari rumah. Simpan kalau kamu sedang cari hunian.`,
  };
  for (const [day, caption] of Object.entries(captions)) {
    await env.JR_LEADS_DB.prepare(
      "UPDATE ig_posts SET caption = ? WHERE week = ? AND slot_id = ? AND status <> 'published'"
    ).bind(caption, week, `w${week}-${day}`).run();
  }
  const posts = await env.JR_LEADS_DB.prepare(
    "SELECT slot_id, caption, status FROM ig_posts WHERE week = ? AND kind = 'trend'"
  ).bind(week).all();
  return json({ ok: true, applied: { hook: hook.id, format: format.id }, posts: posts.results || [] });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const guard = await requireInternal(env, request);
  if (guard.response) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Body JSON tidak valid" }, 400);
  }
  const id = String(body.id || "").trim();
  const action = String(body.action || "").trim();

  if (action === "apply_trends") {
    const week = Number(body.week || 0);
    if (week <= 0) return json({ ok: false, error: "week tidak valid" }, 400);
    return applyTrends(env, week);
  }

  if (action === "attach_media") {
    const key = String(body.media_key || "").trim();
    if (!id || !MEDIA_KEY.test(key)) {
      return json({ ok: false, error: "slot_id/media_key tidak valid" }, 400);
    }
    const existing = await env.JR_LEADS_DB.prepare("SELECT slot_id FROM ig_posts WHERE slot_id = ?").bind(id).first();
    if (!existing) return json({ ok: false, error: "Postingan tidak ditemukan" }, 404);
    await env.JR_LEADS_DB.prepare("UPDATE ig_posts SET media_key = ?, last_error = NULL WHERE slot_id = ?").bind(key, id).run();
    const updated = await env.JR_LEADS_DB.prepare("SELECT * FROM ig_posts WHERE slot_id = ?").bind(id).first();
    return json({ ok: true, post: updated, updated_at: nowIso() });
  }

  if (!id || !["approve", "reject", "reschedule"].includes(action)) {
    return json({ ok: false, error: "id/action tidak valid" }, 400);
  }
  const existing = await env.JR_LEADS_DB.prepare("SELECT * FROM ig_posts WHERE slot_id = ?").bind(id).first();
  if (!existing) return json({ ok: false, error: "Postingan tidak ditemukan" }, 404);
  if (existing.status === "published") return json({ ok: false, error: "Postingan sudah publish" }, 409);

  if (action === "approve") {
    if (!existing.media_key) {
      return json({ ok: false, error: "Media belum di-render dan diunggah" }, 409);
    }
    if (existing.caption.includes("{trend_topic}")) {
      return json({ ok: false, error: "Topik tren belum diterapkan" }, 409);
    }
    await env.JR_LEADS_DB.prepare("UPDATE ig_posts SET status = 'approved', last_error = NULL WHERE slot_id = ?").bind(id).run();
  } else if (action === "reject") {
    await env.JR_LEADS_DB.prepare("UPDATE ig_posts SET status = 'draft' WHERE slot_id = ?").bind(id).run();
  } else {
    const scheduled = String(body.scheduled_at || "").trim();
    if (!scheduled || Number.isNaN(Date.parse(scheduled))) {
      return json({ ok: false, error: "scheduled_at harus ISO date" }, 400);
    }
    await env.JR_LEADS_DB.prepare("UPDATE ig_posts SET scheduled_at = ? WHERE slot_id = ?").bind(new Date(scheduled).toISOString(), id).run();
  }

  const updated = await env.JR_LEADS_DB.prepare("SELECT * FROM ig_posts WHERE slot_id = ?").bind(id).first();
  return json({ ok: true, post: updated, updated_at: nowIso() });
}
