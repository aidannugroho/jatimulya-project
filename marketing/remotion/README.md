# Remotion — Jatimulya Residence

Video Reels dan slide karusel dibuat dari teks, bukan foto/testimoni buatan. Semua komposisi memakai brand palette Jatimulya.

## Preview lokal

```bash
cd marketing/remotion
npm install
npm run studio
```

Pilih salah satu composition: `brand-reels-lot`, `trend-hook-reels`, `brand-reels-kpr`, `trend-format-reels`, `brand-carousel-units`.

## Render produksi

Script `render.mjs` mengambil props terbaru dari endpoint internal `/api/marketing/render-props` bila `MARKETING_API_BASE` dan `MARKETING_DISPATCH_SECRET` tersedia. Jika tidak, ia memakai `marketing/content/calendar.json`.

```bash
npm run list
npm run render -- --slot=w1-senin
npm run render
```

Hasil ada di `marketing/remotion/out/manifest.json`. Untuk karusel, satu slot menghasilkan lima PNG (`w1-sabtu-1.png` … `w1-sabtu-5.png`).

## Audio

Pipeline opsional ada di `marketing/audio/`. video tanpa voiceover tetap valid; tambahkan voiceover hanya bila lisensi komersialnya jelas.
