# Pipeline pemasaran organik Jatimulya Residence

Pipeline ini hanya menghasilkan konten Instagram. Halaman publik website tidak diubah oleh alur ini.

## Alur

1. **Senin 07.00 WIB** — `marketing/trends/collect.mjs` mengambil kandidat tren dari Google Trends RSS dan fallback editorial `seeds.json`, lalu menyimpannya ke `trend_topics` melalui `/api/marketing/trends`.
2. **Admin** — buka `/admin/`, tab **Kalender Konten**, pilih 1 hook untuk Rabu dan 1 format untuk Jumat, lalu klik **Simpan 2 tren** dan **Terapkan ke caption**.
3. **Setiap hari 08.00 WIB** — GitHub Actions merender 20 slot Remotion dan mengunggah media ke R2 `jr-marketing-assets`, lalu menautkan `media_key` ke kalender.
4. **Setiap 30 menit** — `/api/marketing/dispatch` mempublikasikan hanya slot berstatus `approved` yang sudah lewat `scheduled_at` dan punya media.
5. **Setiap hari 10.00 WIB** — `/api/marketing/metrics` menyinkronkan reach, likes, comments, saves, dan shares dari Instagram Graph API.

Komposisi mingguan tetap 5 slot: Senin Reels brand, Rabu Reels tren hook, Kamis Reels brand, Jumat Reels tren format, Sabtu karusel brand. Maksimal 5 konten/minggu dan tanpa iklan berbayar.

## CTA

Caption Instagram tidak bisa diklik. CTA memakai “link di bio” atau DM. Link di bio harus diarahkan ke `https://wa.me/6278777502532` dengan pesan singkat, atau ke `https://jatimulya-project.pages.dev/pilih-rumah-anda/` bila ingin memakai halaman web. Jangan menaruh URL aktif di caption sebagai pengganti CTA.

## Secret

Simpan nilai berikut hanya di GitHub Secrets dan/atau Cloudflare Pages secrets. Jangan menuliskannya di repo, dokumentasi, atau chat.

| Secret | Dipakai oleh | Status |
| --- | --- | --- |
| `MARKETING_DISPATCH_SECRET` | Pages Functions + GitHub Actions | sudah dikonfigurasi |
| `MARKETING_API_BASE` | GitHub Actions | sudah dikonfigurasi |
| `CLOUDFLARE_API_TOKEN` | GitHub Actions, upload R2 | sudah dikonfigurasi |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions, upload R2 | sudah dikonfigurasi |
| `IG_ACCESS_TOKEN` | Instagram Graph API | menunggu akun Creator dan token |
| `IG_USER_ID` | Instagram Graph API | menunggu akun Creator |
| `FB_PAGE_ID` | Facebook Page / insight / inbox | menunggu keputusan crosspost |
| `META_APP_ID`, `META_APP_SECRET` | Instagram Login API | menunggu app Meta |
| `GEMINI_API_KEY` | Veo/Omni bila dipakai | opsional, menunggu keputusan billing |
| `ELEVENLABS_API_KEY` | voiceover berlisensi komersial | opsional |

## Catatan lisensi dan konten

- Voiceover ElevenLabs harus memakai paket Starter atau paket lain dengan lisensi komersial. Paket Free tidak dipakai.
- Musik latar hanya dari pustaka suara Instagram atau sumber royalty-free.
- Tidak ada testimoni buatan. Ulasan Grand Wisma Residence, bila dipakai, wajib diberi label proyek aslinya.

## Verifikasi lokal

```bash
node --check assets/js/jr-admin.js
node --check functions/lib/marketing.js
node marketing/remotion/render.mjs --list
node marketing/remotion/render.mjs --slot=w1-senin
node marketing/trends/collect.mjs
```
