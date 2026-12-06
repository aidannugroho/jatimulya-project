import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const weeks = [
  { week: 1, monday: "2026-12-07" },
  { week: 2, monday: "2026-12-14" },
  { week: 3, monday: "2026-12-21" },
  { week: 4, monday: "2026-12-28" },
];

const templates = [
  {
    idSuffix: "senin", day: "Senin", kind: "brand", format: "reels",
    composition: "brand-reels-lot", offset: 0, hourUtc: 2,
    props: {
      headline: "Hunian di Tambun Selatan, Bekasi",
      subline: "Akses mudah, pilihan unit jelas. Lihat detailnya.",
      cta: "Link di bio / DM",
      palette: "sand",
    },
  },
  {
    idSuffix: "rabu", day: "Rabu", kind: "trend", format: "reels",
    composition: "trend-hook-reels", offset: 2, hourUtc: 8,
    props: {
      headline: "{trend_topic}",
      subline: "Tren pekan ini, versi Jatimulya Residence.",
      cta: "Ikuti untuk ide berikutnya",
      palette: "clay",
    },
  },
  {
    idSuffix: "kamis", day: "Kamis", kind: "brand", format: "reels",
    composition: "brand-reels-kpr", offset: 3, hourUtc: 2,
    props: {
      headline: "Simulasi KPR",
      subline: "Hitung cicilan sesuai budget bersama tim kami.",
      cta: "Klik link di bio / chat WA",
      palette: "green",
    },
  },
  {
    idSuffix: "jumat", day: "Jumat", kind: "trend", format: "reels",
    composition: "trend-format-reels", offset: 4, hourUtc: 8,
    props: {
      headline: "{trend_topic}",
      subline: "Format tren untuk cari rumah. Simpan untuk nanti.",
      cta: "Simpan & ikuti",
      palette: "night",
    },
  },
  {
    idSuffix: "sabtu", day: "Sabtu", kind: "brand", format: "carousel",
    composition: "brand-carousel-units", offset: 5, hourUtc: 3,
    props: {
      headline: "Sebelum pilih rumah",
      subline: "Cek lokasi, tipe unit, dan lingkungan.",
      cta: "Geser & klik link di bio",
      palette: "green",
      slides: [
        { headline: "3 hal sebelum pilih rumah", subline: "Geser untuk detail" },
        { headline: "1. Lokasi", subline: "Perhatikan akses dan sekitar." },
        { headline: "2. Tipe unit", subline: "Sesuaikan kebutuhan keluarga." },
        { headline: "3. Lingkungan", subline: "Nyaman untuk aktivitas harian." },
        { headline: "Siap lihat pilihannya?", subline: "Link di bio / DM" },
      ],
    },
  },
];

function isoDate(date) {
  return new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10);
}

function scheduledAt(monday, offset, hourUtc) {
  const date = new Date(`${monday}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

const slots = [];
for (const { week, monday } of weeks) {
  for (const template of templates) {
    slots.push({
      id: `w${week}-${template.idSuffix}`,
      week,
      day: template.day,
      date: isoDate(monday),
      kind: template.kind,
      format: template.format,
      composition: template.composition,
      scheduled_at: scheduledAt(monday, template.offset, template.hourUtc),
      media_key: `marketing/${new Date(`${monday}T00:00:00.000Z`).getUTCFullYear()}/w${week}-${template.idSuffix}.${template.format === "carousel" ? "png" : "mp4"}`,
      props: template.props,
    });
  }
}

const calendar = {
  version: 1,
  timezone: "Asia/Jakarta",
  note: "CTA langsung memakai wa.me melalui link di bio; caption Instagram tidak bisa diklik.",
  weeks,
  slots,
};

writeFileSync(join(here, "calendar.json"), `${JSON.stringify(calendar, null, 2)}\n`, "utf8");
console.log(`calendar.json ditulis: ${slots.length} slot`);
