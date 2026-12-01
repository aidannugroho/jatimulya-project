import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const TRENDS_RSS = "https://trends.google.com/trending/rss?geo=ID";
const RELEVANT = [
  "rumah", "hunian", "kpr", "properti", "cluster", "perumahan", "semarang",
  "jawa tengah", "bank", "cicilan", "dp", "arsitektur", "interior", "todo",
];

const seeds = JSON.parse(readFileSync(join(here, "seeds.json"), "utf8")).items || [];

function decodeXml(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function weekNumber() {
  if (process.env.MARKETING_WEEK) return Number(process.env.MARKETING_WEEK);
  const now = new Date();
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const start = Date.UTC(2026, 11, 7);
  const computed = Math.floor((monday.getTime() - start) / (7 * 24 * 60 * 60 * 1000)) + 1;
  if (computed < 1) {
    console.warn("Belum memasuki minggu 1 kalender; memakai minggu 1 untuk dry-run.");
    return 1;
  }
  return computed;
}

function scoreTopic(topic, bonus = 0) {
  const lower = topic.toLowerCase();
  const hits = RELEVANT.filter((word) => lower.includes(word)).length;
  return Math.min(1, 0.35 + hits * 0.2 + bonus);
}

async function googleTrends() {
  try {
    const response = await fetch(TRENDS_RSS, {
      headers: { "user-agent": "JatimulyaTrendRadar/1.0" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xml = await response.text();
    const titles = [...xml.matchAll(/<title>([\s\S]*?)<\/title>/g)].slice(1).map((m) => decodeXml(m[1]));
    return titles
      .map((topic) => ({ topic, source: "google_trends", score: scoreTopic(topic) }))
      .filter((item) => item.topic && item.topic.length <= 120)
      .filter((item) => item.score >= 0.55);
  } catch (error) {
    console.warn(`Google Trends tidak tersedia: ${error.message}`);
    return [];
  }
}

async function main() {
  const week = weekNumber();
  if (!Number.isInteger(week) || week < 1 || week > 4) {
    throw new Error(`Minggu ${week} di luar kalender 4 minggu. Set MARKETING_WEEK=1..4.`);
  }
  const live = await googleTrends();
  const items = [...live, ...seeds]
    .filter((item, index, list) => list.findIndex((other) => other.topic === item.topic) === index)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((item, index) => {
      const slot = index % 2 === 0 ? "trend_1" : "trend_2";
      return {
        id: `w${week}-trend-${index + 1}`,
        week,
        slot,
        angle: slot === "trend_1" ? "hook" : "format",
        topic: item.topic,
        source: item.source,
        score: Number(item.score.toFixed(2)),
      };
    });

  const payload = { action: "ingest", week, items };
  const base = process.env.MARKETING_API_BASE;
  const secret = process.env.MARKETING_DISPATCH_SECRET;
  if (!base || !secret) {
    console.log(JSON.stringify({ dryRun: true, ...payload }, null, 2));
    return;
  }
  const response = await fetch(`${base.replace(/\/$/, "")}/api/marketing/trends`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "accept": "application/json",
      "x-marketing-secret": secret,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
  console.log(JSON.stringify({ ok: true, week, ingested: data.ingested, topics: items.map((i) => i.topic) }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
