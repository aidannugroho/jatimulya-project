CREATE TABLE IF NOT EXISTS ig_posts (
  slot_id TEXT PRIMARY KEY,
  week INTEGER NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  format TEXT NOT NULL,
  composition TEXT,
  props_json TEXT,
  scheduled_at TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  cta TEXT NOT NULL DEFAULT 'soft',
  status TEXT NOT NULL DEFAULT 'draft',
  media_key TEXT,
  ig_container_id TEXT,
  ig_media_id TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ig_posts_status ON ig_posts(status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_ig_posts_week ON ig_posts(week, day);

CREATE TABLE IF NOT EXISTS ig_metrics (
  post_id TEXT NOT NULL,
  metric_date TEXT NOT NULL,
  reach INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  comments INTEGER NOT NULL DEFAULT 0,
  saves INTEGER NOT NULL DEFAULT 0,
  shares INTEGER NOT NULL DEFAULT 0,
  profile_visits INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (post_id, metric_date)
);

CREATE TABLE IF NOT EXISTS trend_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week INTEGER NOT NULL,
  source TEXT NOT NULL,
  topic TEXT NOT NULL,
  raw_json TEXT,
  score REAL NOT NULL DEFAULT 0,
  captured_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trend_snapshots_week ON trend_snapshots(week, score DESC);

CREATE TABLE IF NOT EXISTS trend_topics (
  id TEXT PRIMARY KEY,
  week INTEGER NOT NULL,
  slot TEXT NOT NULL,
  angle TEXT NOT NULL,
  topic TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'trend_radar',
  score REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'candidate',
  approved_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trend_topics_week ON trend_topics(week, status);

-- 4 minggu pertama kalender organik: 2 tren + 3 brand per minggu.
-- Waktu disimpan dalam UTC; 09.00/15.00/10.00 WIB dikonversi ke Z.
INSERT OR IGNORE INTO ig_posts
  (slot_id, week, day, kind, format, composition, scheduled_at, caption, cta, status, created_at)
VALUES
  ('w1-senin', 1, 'Senin', 'brand', 'reels', 'brand-reels-lot', '2026-12-07T02:00:00.000Z', 'Cari hunian di Tambun Selatan, Bekasi dengan akses mudah? Intip pilihan unit di Jatimulya Residence. Detail via link di bio atau DM.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w1-rabu', 1, 'Rabu', 'trend', 'reels', 'trend-hook-reels', '2026-12-09T08:00:00.000Z', 'Tren pekan ini: {trend_topic}. Ini versi Jatimulya Residence. Ikuti untuk ide hunian berikutnya.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w1-kamis', 1, 'Kamis', 'brand', 'reels', 'brand-reels-kpr', '2026-12-10T02:00:00.000Z', 'KPR masih terasa membingungkan? Kami bantu hitung simulasi sesuai budget. Klik link di bio atau chat WA.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w1-jumat', 1, 'Jumat', 'trend', 'reels', 'trend-format-reels', '2026-12-11T08:00:00.000Z', 'Format tren {trend_topic} dipakai untuk cari rumah. Simpan kalau kamu sedang cari hunian.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w1-sabtu', 1, 'Sabtu', 'brand', 'carousel', 'brand-carousel-units', '2026-12-12T03:00:00.000Z', '3 hal sebelum pilih rumah: lokasi, tipe unit, dan lingkungan. Geser untuk detail. Link di bio.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),

  ('w2-senin', 2, 'Senin', 'brand', 'reels', 'brand-reels-lot', '2026-12-14T02:00:00.000Z', 'Cari hunian di Tambun Selatan, Bekasi dengan akses mudah? Intip pilihan unit di Jatimulya Residence. Detail via link di bio atau DM.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w2-rabu', 2, 'Rabu', 'trend', 'reels', 'trend-hook-reels', '2026-12-16T08:00:00.000Z', 'Tren pekan ini: {trend_topic}. Ini versi Jatimulya Residence. Ikuti untuk ide hunian berikutnya.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w2-kamis', 2, 'Kamis', 'brand', 'reels', 'brand-reels-kpr', '2026-12-17T02:00:00.000Z', 'KPR masih terasa membingungkan? Kami bantu hitung simulasi sesuai budget. Klik link di bio atau chat WA.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w2-jumat', 2, 'Jumat', 'trend', 'reels', 'trend-format-reels', '2026-12-18T08:00:00.000Z', 'Format tren {trend_topic} dipakai untuk cari rumah. Simpan kalau kamu sedang cari hunian.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w2-sabtu', 2, 'Sabtu', 'brand', 'carousel', 'brand-carousel-units', '2026-12-19T03:00:00.000Z', '3 hal sebelum pilih rumah: lokasi, tipe unit, dan lingkungan. Geser untuk detail. Link di bio.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),

  ('w3-senin', 3, 'Senin', 'brand', 'reels', 'brand-reels-lot', '2026-12-21T02:00:00.000Z', 'Cari hunian di Tambun Selatan, Bekasi dengan akses mudah? Intip pilihan unit di Jatimulya Residence. Detail via link di bio atau DM.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w3-rabu', 3, 'Rabu', 'trend', 'reels', 'trend-hook-reels', '2026-12-23T08:00:00.000Z', 'Tren pekan ini: {trend_topic}. Ini versi Jatimulya Residence. Ikuti untuk ide hunian berikutnya.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w3-kamis', 3, 'Kamis', 'brand', 'reels', 'brand-reels-kpr', '2026-12-24T02:00:00.000Z', 'KPR masih terasa membingungkan? Kami bantu hitung simulasi sesuai budget. Klik link di bio atau chat WA.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w3-jumat', 3, 'Jumat', 'trend', 'reels', 'trend-format-reels', '2026-12-25T08:00:00.000Z', 'Format tren {trend_topic} dipakai untuk cari rumah. Simpan kalau kamu sedang cari hunian.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w3-sabtu', 3, 'Sabtu', 'brand', 'carousel', 'brand-carousel-units', '2026-12-26T03:00:00.000Z', '3 hal sebelum pilih rumah: lokasi, tipe unit, dan lingkungan. Geser untuk detail. Link di bio.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),

  ('w4-senin', 4, 'Senin', 'brand', 'reels', 'brand-reels-lot', '2026-12-28T02:00:00.000Z', 'Cari hunian di Tambun Selatan, Bekasi dengan akses mudah? Intip pilihan unit di Jatimulya Residence. Detail via link di bio atau DM.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w4-rabu', 4, 'Rabu', 'trend', 'reels', 'trend-hook-reels', '2026-12-30T08:00:00.000Z', 'Tren pekan ini: {trend_topic}. Ini versi Jatimulya Residence. Ikuti untuk ide hunian berikutnya.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w4-kamis', 4, 'Kamis', 'brand', 'reels', 'brand-reels-kpr', '2026-12-31T02:00:00.000Z', 'KPR masih terasa membingungkan? Kami bantu hitung simulasi sesuai budget. Klik link di bio atau chat WA.', 'direct', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w4-jumat', 4, 'Jumat', 'trend', 'reels', 'trend-format-reels', '2027-01-01T08:00:00.000Z', 'Format tren {trend_topic} dipakai untuk cari rumah. Simpan kalau kamu sedang cari hunian.', 'soft', 'draft', '2026-12-01T00:00:00.000Z'),
  ('w4-sabtu', 4, 'Sabtu', 'brand', 'carousel', 'brand-carousel-units', '2027-01-02T03:00:00.000Z', '3 hal sebelum pilih rumah: lokasi, tipe unit, dan lingkungan. Geser untuk detail. Link di bio.', 'direct', 'draft', '2026-12-01T00:00:00.000Z');
