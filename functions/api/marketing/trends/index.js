import { json, nowIso } from "../../../lib/marketing.js";
import { requireAdmin } from "../../../lib/admin.js";
import { assertDispatchSecret } from "../../../lib/marketing.js";

export async function onRequestGet(context) {
  const { env, request } = context;
  const guard = await requireAdmin(env, request);
  if (guard.response) return guard.response;
  const week = Number(new URL(request.url).searchParams.get("week") || 0);
  const params = week > 0 ? [week] : [];
  const where = week > 0 ? "WHERE week = ?" : "";
  const [snapshots, topics] = await Promise.all([
    env.JR_LEADS_DB.prepare(`SELECT * FROM trend_snapshots ${where} ORDER BY score DESC LIMIT 50`).bind(...params).all(),
    env.JR_LEADS_DB.prepare(`SELECT * FROM trend_topics ${where} ORDER BY created_at DESC`).bind(...params).all(),
  ]);
  return json({ ok: true, snapshots: snapshots.results || [], topics: topics.results || [] });
}

async function ingest(env, body) {
  const week = Number(body.week || 0);
  const items = Array.isArray(body.items) ? body.items : [];
  if (week <= 0 || !items.length) return json({ ok: false, error: "week/items tidak valid" }, 400);
  const created = nowIso();
  for (const item of items.slice(0, 30)) {
    const id = String(item.id || `${week}-${item.slot || "x"}-${Math.random().toString(16).slice(2, 8)}`);
    await env.JR_LEADS_DB.prepare(
      `INSERT OR REPLACE INTO trend_topics (id, week, slot, angle, topic, source, score, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'candidate', ?)`
    ).bind(
      id,
      week,
      String(item.slot || "trend_1"),
      String(item.angle || "hook"),
      String(item.topic || "").slice(0, 300),
      String(item.source || "trend_radar").slice(0, 80),
      Number(item.score || 0),
      created
    ).run();
    await env.JR_LEADS_DB.prepare(
      `INSERT INTO trend_snapshots (week, source, topic, raw_json, score, captured_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(week, String(item.source || "trend_radar"), String(item.topic || "").slice(0, 300), JSON.stringify(item).slice(0, 2000), Number(item.score || 0), created).run();
  }
  return json({ ok: true, ingested: Math.min(items.length, 30) });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || "");
  if (action === "ingest") {
    const denied = assertDispatchSecret(env, request);
    if (denied) return denied;
    return ingest(env, body);
  }
  const guard = await requireAdmin(env, request);
  if (guard.response) return guard.response;

  const week = Number(body.week || 0);
  if (week <= 0) return json({ ok: false, error: "week tidak valid" }, 400);

  if (action === "approve") {
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length !== 2) return json({ ok: false, error: "Pilih tepat 2 tren" }, 400);
    const slots = items.map((i) => String(i.slot || "")).sort();
    const angles = items.map((i) => String(i.angle || "")).sort();
    if (slots.join(",") !== "trend_1,trend_2" || angles.join(",") !== "format,hook") {
      return json({ ok: false, error: "Perlu trend_1 (hook) dan trend_2 (format)" }, 400);
    }
    const stamp = nowIso();
    for (const item of items) {
      const found = await env.JR_LEADS_DB.prepare("SELECT id FROM trend_topics WHERE id = ? AND week = ?").bind(String(item.id), week).first();
      if (!found) return json({ ok: false, error: `Topik ${item.id} tidak ditemukan` }, 404);
    }
    await env.JR_LEADS_DB.prepare("UPDATE trend_topics SET status = 'candidate', approved_at = NULL WHERE week = ?").bind(week).run();
    for (const item of items) {
      await env.JR_LEADS_DB.prepare("UPDATE trend_topics SET status = 'approved', approved_at = ? WHERE id = ? AND week = ?").bind(stamp, String(item.id), week).run();
    }
    return json({ ok: true, approved: items.map((i) => i.id), week });
  }

  if (action === "reject") {
    const id = String(body.id || "");
    if (!id) return json({ ok: false, error: "id tidak valid" }, 400);
    await env.JR_LEADS_DB.prepare("UPDATE trend_topics SET status = 'rejected' WHERE id = ? AND week = ?").bind(id, week).run();
    return json({ ok: true, rejected: id });
  }

  return json({ ok: false, error: "action tidak dikenal" }, 400);
}
