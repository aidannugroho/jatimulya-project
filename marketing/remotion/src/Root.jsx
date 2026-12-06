import React from "react";
import { Composition } from "remotion";
import { BrandReels } from "./components/BrandReels.jsx";
import { TrendReels } from "./components/TrendReels.jsx";
import { BrandCarousel } from "./components/BrandCarousel.jsx";

const reels = { durationInFrames: 150, fps: 30, width: 1080, height: 1920 };

export const RemotionRoot = () => (
  <>
    <Composition
      id="brand-reels-lot"
      component={BrandReels}
      {...reels}
      defaultProps={{
        headline: "Hunian di Tambun Selatan, Bekasi",
        subline: "Akses mudah, pilihan unit jelas.",
        cta: "Link di bio / DM",
        palette: "sand",
      }}
    />
    <Composition
      id="brand-reels-kpr"
      component={BrandReels}
      {...reels}
      defaultProps={{
        headline: "Simulasi KPR",
        subline: "Hitung cicilan sesuai budget bersama tim kami.",
        cta: "Klik link di bio / chat WA",
        palette: "green",
      }}
    />
    <Composition
      id="trend-hook-reels"
      component={TrendReels}
      {...reels}
      defaultProps={{
        headline: "Topik tren",
        subline: "Tren pekan ini, versi Jatimulya Residence.",
        cta: "Ikuti untuk ide berikutnya",
        palette: "clay",
        mode: "hook",
      }}
    />
    <Composition
      id="trend-format-reels"
      component={TrendReels}
      {...reels}
      defaultProps={{
        headline: "Topik tren",
        subline: "Format tren untuk cari rumah.",
        cta: "Simpan & ikuti",
        palette: "night",
        mode: "format",
      }}
    />
    <Composition
      id="brand-carousel-units"
      component={BrandCarousel}
      durationInFrames={150}
      fps={30}
      width={1080}
      height={1350}
      defaultProps={{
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
      }}
    />
  </>
);
