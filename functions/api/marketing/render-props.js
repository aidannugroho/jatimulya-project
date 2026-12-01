import { json, requireInternal } from "../../lib/marketing.js";

function replaceTopic(value, topic) {
  if (!topic) return value;
  return String(value || "").replaceAll("{trend_topic}", topic);
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const guard = await requireInternal(env, request);
  if (guard.response) return guard.response;

  const week = Number(new URL(request.url).searchParams.get("week") || 0);
  const params = week > 0 ? [week] : [];
  const where = week > 0 ? "WHERE week = ?" : "";
  const [posts, topics] = await Promise.all([
    env.JR_LEADS_DB.prepare(`SELECT * FROM ig_posts ${where} ORDER BY week, slot_id`).bind(...params).all(),
    env.JR_LEADS_DB.prepare(
      `SELECT week, slot, topic FROM trend_topics WHERE status = 'approved' ${week > 0 ? "AND week = ?" : ""}`
    ).bind(...params).all(),
  ]);

  const topicsByWeek = {};
  for (const topic of topics.results || []) {
    if (!topicsByWeek[topic.week]) topicsByWeek[topic.week] = {};
    topicsByWeek[topic.week][topic.slot] = topic.topic;
  }

  const slots = [];
  for (const post of posts.results || []) {
    let props = {};
    try {
      props = JSON.parse(post.props_json || "{}");
    } catch {
      props = {};
    }
    const topicBySlot = post.kind === "trend"
      ? topicsByWeek[post.week]?.[post.slot_id.endsWith("-rabu") ? "trend_1" : "trend_2"]
      : "";
    slots.push({
      slot_id: post.slot_id,
      week: post.week,
      composition: post.composition,
      format: post.format,
      media_key: post.media_key,
      status: post.status,
      props: {
        ...props,
        headline: replaceTopic(props.headline, topicBySlot),
        subline: replaceTopic(props.subline, topicBySlot),
        cta: replaceTopic(props.cta, topicBySlot),
      },
    });
  }

  return json({ ok: true, week: week || null, slots });
}
